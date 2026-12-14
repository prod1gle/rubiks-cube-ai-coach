import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { library } from '../../api/library'
import { isSnapshot } from '../../api/cube'
import type { CubeSnapshot } from '../../api/cube'
import { scanKey } from './scanTransfer'
import type { CubeEntryTransfer, StickerObservation } from './scanTransfer'
import { StickerEditor, FaceOrientationGuide } from './StickerEditor'
import type { FaceOrientation } from './StickerEditor'
import { transformFaceGrid } from './faceGrid'
import type { FaceGridTransform } from './faceGrid'
import { FaceletNet } from '../cube/FaceletNet'
import { useCamera } from './useCamera'
import type { CameraSource } from './useCamera'
import { SavedColors } from './SavedColors'
import { isDraftColors } from './scanDraft'

interface Samples { samples: { lab: number[]; quality: number }[]; quality: number; version: string; capture_method?: 'detected'; stable_frames?: number }
export interface Classification { version: string; facelets: string; calibration: Record<string, number[]>; observations: StickerObservation[]; confidence_kind: string; minimum_confidence: number }
interface Draft { facelets: string; corrected: number[]; undo: { facelets: string; corrected: number[] }[] }
type CaptureMethod = 'aligned' | 'detected'
interface CapturedFace { observation: Samples; preview: string; method: CaptureMethod }
const faces = [...'URFDLB']
const colorNames: Record<string, string> = { U: 'white', R: 'red', F: 'green', D: 'yellow', L: 'orange', B: 'blue' }
const undoLimit = 128
const emptyManualFacelets = faces.map(face => `????${face}????`).join('')

function inRange(value: unknown, maximum: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maximum
}

function isSamples(value: unknown): value is Samples {
  if (value === null || typeof value !== 'object') return false
  const samples = value as Partial<Samples>
  return typeof samples.version === 'string' && inRange(samples.quality, 1) &&
    Array.isArray(samples.samples) && samples.samples.length === 9 && samples.samples.every(sample =>
      sample && inRange(sample.quality, 1) && Array.isArray(sample.lab) && sample.lab.length === 3 &&
      sample.lab.every(channel => inRange(channel, 255)))
}

async function analyzeBurst(frames: { image: string; at_ms: number }[], captureSignal: AbortSignal) {
  const timeout = new AbortController()
  const deadline = window.setTimeout(() => timeout.abort(), 10000)
  try {
    const signal = AbortSignal.any([captureSignal, timeout.signal])
    const result = await library<unknown>('/vision/sample-detected', { frames }, 'POST', signal)
    signal.throwIfAborted()
    return result
  } catch (error) {
    if (captureSignal.aborted) throw new Error('This capture was interrupted. Check that the camera is still on, then retry.', { cause: error })
    if (timeout.signal.aborted) throw new Error('The camera analysis timed out. Retry, or choose Aligned grid.', { cause: error })
    throw error
  } finally {
    window.clearTimeout(deadline)
  }
}

export function GuidedScan() {
  const { video, status: cameraStatus, error: cameraProblem, running, opening, start: startCamera, stop: stopCamera, capture: captureFrame, captureBurst, devices, deviceProblem, refreshing, refreshDevices } = useCamera()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'camera' | 'manual'>('camera')
  const [selectedDevice, setSelectedDevice] = useState(''), [scanSource, setScanSource] = useState<CameraSource>()
  const [captureMethod, setCaptureMethod] = useState<CaptureMethod>('aligned')
  const [guide, setGuide] = useState<{ orientations: Record<string, FaceOrientation> }>()
  const [face, setFace] = useState('U')
  const [captures, setCaptures] = useState<Record<string, CapturedFace>>({})
  const [proposal, setProposal] = useState<Classification>()
  const [drafts, setDrafts] = useState<Record<'camera' | 'manual', Draft>>({
    camera: { facelets: '', corrected: [], undo: [] },
    manual: { facelets: emptyManualFacelets, corrected: [], undo: [] },
  })
  const [reviewed, setReviewed] = useState(false), [valid, setValid] = useState<CubeSnapshot>()
  const [pending, setPending] = useState(''), [error, setError] = useState(''), [revision, setRevision] = useState(0)
  const task = useRef<AbortController | undefined>(undefined)
  const startButton = useRef<HTMLButtonElement>(null), captureButton = useRef<HTMLButtonElement>(null)
  const [rescanNotice, setRescanNotice] = useState('')
  const [inputNotice, setInputNotice] = useState('')
  const draft = drafts[mode], manual = mode === 'manual'
  const busy = pending !== ''
  const missing = [...draft.facelets].filter(color => color === '?').length
  const hasCaptures = Object.keys(captures).length > 0
  const cannotRestart = hasCaptures && !scanSource?.deviceId
  const cannotRescan = !running && cannotRestart
  const canReview = !!guide && draft.facelets.length === 54 && missing === 0

  useEffect(() => {
    const abort = new AbortController()
    void library<typeof guide>('/vision/guide', undefined, 'GET', abort.signal).then(value => { if (!abort.signal.aborted) setGuide(value) }).catch(e => { if (!abort.signal.aborted) setError(e.message) })
    return () => { abort.abort(); task.current?.abort() }
  }, [revision])
  const cancelRequest = () => { task.current?.abort(); setPending('') }
  const invalidate = () => { cancelRequest(); setValid(undefined); setReviewed(false) }
  const chooseMode = (next: 'camera' | 'manual') => {
    if (next === mode) return
    invalidate(); stopCamera(); setError(''); setInputNotice(''); setMode(next)
  }
  const newCameraScan = () => {
    invalidate(); stopCamera(); setCaptures({}); setScanSource(undefined); setProposal(undefined); setFace('U'); setError(''); setRescanNotice(''); setInputNotice('')
    setDrafts(values => ({ ...values, camera: { facelets: '', corrected: [], undo: [] } }))
  }
  const resumeColors = (facelets: string) => {
    if (!isDraftColors(facelets)) { setError('The saved colors could not be loaded. Your current entries are unchanged.'); return }
    newCameraScan()
    setMode('manual')
    setDrafts(values => ({ ...values, manual: { facelets, corrected: [], undo: [] } }))
  }
  const chooseDevice = (deviceId: string) => {
    cancelRequest(); stopCamera(); setSelectedDevice(deviceId); setError('')
  }
  const startScanCamera = () => {
    if (cannotRestart) return
    void startCamera(scanSource?.deviceId || selectedDevice || undefined)
  }
  const chooseCaptureMethod = (next: CaptureMethod) => {
    if (next === captureMethod) return
    cancelRequest(); setError(''); setCaptureMethod(next)
  }
  const prepareRescan = (next: string) => {
    if (cannotRescan || opening || busy) return
    setFace(next)
    setRescanNotice(`${next} face selected. Only a successful recapture replaces its colors and corrections; other face corrections are kept.`)
    if (running) captureButton.current?.focus()
    else startButton.current?.focus()
  }
  const run = async (progress: string, work: (signal: AbortSignal) => Promise<void>) => {
    task.current?.abort(); const abort = new AbortController(); task.current = abort; setPending(progress); setError('')
    try { await work(abort.signal) } catch (e) { if (!abort.signal.aborted) setError((e as Error).message) } finally { if (!abort.signal.aborted) setPending('') }
  }
  const edit = (index: number, color: string) => {
    if (index % 9 === 4 || draft.facelets[index] === color) return
    invalidate(); setInputNotice('')
    setDrafts(values => {
      const before = values[mode]
      return { ...values, [mode]: {
        facelets: before.facelets.slice(0, index) + color + before.facelets.slice(index + 1),
        corrected: [...new Set([...before.corrected, index])],
        undo: [...before.undo, { facelets: before.facelets, corrected: before.corrected }].slice(-undoLimit),
      } }
    })
  }
  const transformInput = (side: string, transform: FaceGridTransform) => {
    const faceIndex = faces.indexOf(side)
    if (busy || faceIndex < 0 || draft.facelets.length !== 54) return
    invalidate()
    setDrafts(values => {
      const before = values[mode]
      const chosen = Array.from({ length: 9 }, (_, index) => faceIndex * 9 + index).filter(index => index % 9 !== 4)
      return { ...values, [mode]: {
        facelets: transformFaceGrid(before.facelets, faceIndex, transform),
        corrected: [...new Set([...before.corrected, ...chosen])],
        undo: [...before.undo, { facelets: before.facelets, corrected: before.corrected }].slice(-undoLimit),
      } }
    })
    setInputNotice(`${side} input grid ${transform === 'mirror' ? 'mirrored left/right' : `rotated ${transform === 'clockwise' ? 'right' : 'left'} by 90 degrees`}. Your physical cube was not changed. Review the labels again; Undo restores the previous input.`)
  }
  const undo = () => {
    const previous = draft.undo.at(-1)
    if (!previous) return
    invalidate(); setInputNotice('The last input correction was undone. Review the labels again.')
    setDrafts(values => ({ ...values, [mode]: { ...previous, undo: values[mode].undo.slice(0, -1) } }))
  }
  const checkSource = (source: CameraSource) => {
    if (scanSource && (scanSource.deviceId ? source.deviceId !== scanSource.deviceId : source.streamId !== scanSource.streamId)) {
      throw new Error('This capture came from another camera. Start a new camera scan to keep color calibration consistent.')
    }
  }
  const capture = () => void run(captureMethod === 'detected' ? 'Hold still while three camera frames are checked…' : 'Sampling the aligned grid…', async signal => {
    let observation: unknown
    let preview: string
    let source: CameraSource
    let lifetime: AbortSignal
    if (captureMethod === 'detected') {
      const burst = await captureBurst(signal)
      signal.throwIfAborted()
      burst.signal.throwIfAborted()
      source = burst.source; lifetime = burst.signal
      checkSource(source)
      observation = await analyzeBurst(burst.frames, burst.signal)
      if (burst.signal.aborted) return
      preview = burst.frames[burst.frames.length - 1].image
    } else {
      const frame = captureFrame()
      preview = frame.image
      source = frame.source; lifetime = frame.signal
      checkSource(source)
      observation = await library<unknown>('/vision/sample', { image: frame.image }, 'POST', signal)
    }
    if (signal.aborted || lifetime.aborted) return
    checkSource(source)
    if (!isSamples(observation) || (captureMethod === 'detected' && (observation.capture_method !== 'detected' || observation.stable_frames !== 3))) {
      throw new Error('Camera sampling returned an incomplete result. Try this face again.')
    }
    setScanSource(current => current ?? source)
    setCaptures(values => ({ ...values, [face]: { observation, preview, method: captureMethod } }))
    // A replacement starts a new observation history. Explicit choices elsewhere
    // remain authoritative user edits when the six centers are recalibrated.
    setDrafts(values => ({ ...values, camera: {
      ...values.camera,
      corrected: values.camera.corrected.filter(index => faces[Math.floor(index / 9)] !== face),
      undo: [],
    } }))
    setRescanNotice(''); setInputNotice('')
    setProposal(undefined); setValid(undefined); setReviewed(false)
    const next = faces.find(candidate => candidate !== face && !captures[candidate])
    if (next) setFace(next)
  })
  const assemble = () => void run('Calibrating from the six center stickers…', async signal => {
    const observations = Object.fromEntries(Object.entries(captures).map(([side, capture]) => [side, capture.observation]))
    const result = await library<Classification>('/vision/assemble', { faces: observations }, 'POST', signal)
    if (signal.aborted) return
    setProposal(result)
    setDrafts(values => {
      const before = values.camera
      const facelets = [...result.facelets]
      for (const index of before.corrected) facelets[index] = before.facelets[index]
      return { ...values, camera: { facelets: facelets.join(''), corrected: before.corrected, undo: [] } }
    })
    setReviewed(false); setValid(undefined); setInputNotice(''); stopCamera()
  })
  const validate = () => {
    if (!canReview || !reviewed) return
    void run('Validating your cube…', async signal => {
      const result = await library<{ snapshot: CubeSnapshot; verified: boolean }>('/vision/validate', { facelets: draft.facelets }, 'POST', signal)
      if (signal.aborted) return
      if (!isSnapshot(result.snapshot) || result.verified !== true || result.snapshot.facelets !== draft.facelets) throw new Error('Cube validation returned a mismatched engine snapshot. Your entries are unchanged; retry validation.')
      setValid(result.snapshot)
    })
  }
  const adopt = () => {
    if (!valid || !reviewed || (!manual && !proposal)) return
    const transfer: CubeEntryTransfer = manual
      ? { source: 'manual-entry', snapshot: valid, reviewed: true }
      : { source: 'camera-scan', snapshot: valid, calibration: proposal!.calibration, observations: proposal!.observations, corrected: draft.corrected }
    try { sessionStorage.setItem(scanKey, JSON.stringify(transfer)); navigate('/cube-explorer?scan=latest') }
    catch { setError('Session transfer unavailable. Copy the validated facelets below, open Cube Explorer, and use State inspector, import & export → Validate and load. Your entries remain here.') }
  }
  const orientation = guide?.orientations[face]
  const captured = captures[face]
  return <>
    <div className="page-heading"><p className="eyebrow">OBSERVE. REVIEW. VALIDATE.</p><h1 id="page-title">Guided Scan</h1><p className="explorer-subtitle">Enter six faces by hand or use local camera assistance.</p></div>
    <Link className="text-button" to="/cube-explorer">← Cube Explorer</Link>
    <section className="panel library-panel"><h2>Choose how to enter your cube</h2><p>Use a standard white / red / green / yellow / orange / blue 3×3. Keep the pieces unchanged; rotate the whole cube to view each face.</p>
      <div className="hint-actions" role="group" aria-label="Cube entry method"><button aria-pressed={!manual} onClick={() => chooseMode('camera')}>Use camera</button><button className="primary-button" aria-pressed={manual} onClick={() => chooseMode('manual')}>Enter colors without a camera</button></div>
      <p className="analysis-help">Both methods require your review and a legal-state check. Drafts stay here when you switch methods. Use Save colors to continue later; unsaved entries and camera captures are not kept after leaving or reloading.</p>
    </section>
    <SavedColors facelets={manual || proposal ? draft.facelets : undefined} entryRevision={draft} busy={busy} onResume={resumeColors} />
    {manual ? <section className="panel library-panel"><h2>Enter your sticker colors</h2><p>Look straight at each face from outside the cube, with the adjacent centers in the directions shown. Fill its grid from top left to bottom right. The center stays fixed. Use the color names and face letters to identify each sticker.</p><p className="analysis-help">You confirm the physical colors. No camera observations, confidence scores or camera calibration are created.</p><p role="status">{missing} stickers still need a color.</p></section> : <>
      <section className="panel library-panel">
        <h2>Before you capture</h2>
        <p>Use diffuse lighting and keep hands away from stickers.</p>
        <p className="analysis-help">Camera frames go only to your local API for sampling. Audio is disabled. The preview is unmirrored.</p>
        <p role="status">{cameraStatus}</p>
        <label>Camera<select aria-label="Camera" value={selectedDevice} disabled={opening || busy || hasCaptures} onChange={event => chooseDevice(event.target.value)}>
          <option value="">Automatic camera</option>
          {selectedDevice && !devices.some(device => device.deviceId === selectedDevice) && <option value={selectedDevice}>Selected camera (currently unavailable)</option>}
          {devices.map(device => <option key={device.deviceId} value={device.deviceId}>{device.label}</option>)}
        </select></label>
        <button disabled={refreshing} onClick={() => void refreshDevices()}>{refreshing ? 'Refreshing cameras…' : 'Refresh cameras'}</button>
        {deviceProblem && <p role="status">{deviceProblem}</p>}
        {hasCaptures && <p className="analysis-help">{cannotRestart ? 'This browser did not identify the camera. Finish on the current stream, or start a new camera scan before reopening it.' : 'Captured colors stay linked to the same camera when you stop and restart. To change cameras, start a new camera scan.'}</p>}
        {hasCaptures && <button onClick={newCameraScan}>Start a new camera scan (clear captured faces)</button>}
        <div className="hint-actions">
          <button ref={startButton} className="primary-button" disabled={opening || busy || cannotRestart} onClick={startScanCamera}>{opening ? 'Requesting camera…' : 'Start camera'}</button>
          <button disabled={!running && !opening} onClick={() => { cancelRequest(); stopCamera() }}>Stop camera</button>
        </div>
        {cameraProblem && <p role="alert" className="engine-error">{cameraProblem} You can enter the colors without a camera.</p>}
        <div className="hint-actions" role="group" aria-label="Camera capture method">
          <button aria-pressed={captureMethod === 'aligned'} onClick={() => chooseCaptureMethod('aligned')}>Aligned grid</button>
          <button aria-pressed={captureMethod === 'detected'} onClick={() => chooseCaptureMethod('detected')}>Detected face (experimental)</button>
        </div>
      </section>
      <div className="scan-workspace">
        <section className="panel library-panel">
          <div className="scan-preview">
            <video ref={video} muted playsInline autoPlay aria-label="Unmirrored camera preview" />
            <div className="scan-grid" aria-hidden="true">{captureMethod === 'aligned' && Array.from({ length: 9 }, (_, i) => <span key={i} />)}</div>
          </div>
          <p className="analysis-help">{captureMethod === 'detected'
            ? 'Center one face inside the square. Keep the indicated top edge up and hold still for three frames. Detection can correct modest tilt. If it cannot find all nine stickers, try Aligned grid or enter colors by hand.'
            : 'Align the face’s outside edges to the square grid. Hold it flat to the camera. The nine sample centers must land inside stickers.'}</p>
        </section>
        <section className="panel library-panel">
          <h2>Capture {face} · {colorNames[face]} center</h2>
          {rescanNotice && <p role="status">{rescanNotice}</p>}
          {orientation && <FaceOrientationGuide face={face} orientation={orientation} colorNames={colorNames} />}
          <div className="scan-face-nav" role="group" aria-label="Choose scan face">
            {faces.map(candidate => <button disabled={busy} aria-pressed={candidate === face} key={candidate} onClick={() => { setFace(candidate); setRescanNotice('') }}>{candidate} {captures[candidate] ? '✓' : '○'}</button>)}
          </div>
          <button ref={captureButton} className="primary-button" disabled={!running || busy || !guide} onClick={capture}>{captured ? `Recapture ${face}` : `Capture ${face}`}</button>
          <p role="status">{Object.keys(captures).length} / 6 faces captured</p>
          {captured && <>
            <img className="scan-capture" src={captured.preview} alt={`Accepted camera preview for ${face}`} />
            <p className="analysis-help">{captured.method === 'detected' ? 'Detected face · Three consistent frames' : 'Aligned grid · One frame'}. Lowest sample quality: {(captured.observation.quality * 100).toFixed(0)}%. This is a sampling estimate.</p>
          </>}
          <button className="secondary-button" disabled={busy || Object.keys(captures).length !== 6} onClick={assemble}>Calibrate colors and review</button>
        </section>
      </div>
    </>}
    {!guide && <p role="status">The face orientation guide is unavailable. <button onClick={() => setRevision(value => value + 1)}>Retry guide</button> Start the local API if it is offline; your entries stay here.</p>}
    {busy && <p role="status">{pending} <button onClick={() => { cancelRequest(); setError('Request cancelled. Your entries are unchanged.') }}>Cancel request</button></p>}
    {error && <p className="engine-error" role="alert">{error}</p>}
    {(manual || proposal) && <section className="panel library-panel"><h2>{manual ? 'Check your entered colors' : 'Review every sticker'}</h2>
      <p>Compare every sticker with the physical cube. Correct any color or face orientation before validation. Centers are fixed; turn the whole cube to match the adjacent-center directions. Do not mirror the back face.</p>
      <p className="analysis-help">Use the input-grid controls only to fix labels entered sideways or mirrored. They rearrange entered colors, not your physical cube. Check the neighboring centers yourself; the app does not choose an orientation for you.</p>
      {inputNotice && <p role="status">{inputNotice}</p>}
      {!manual && proposal && <p className="analysis-help">{proposal.confidence_kind} Minimum observation confidence: {(proposal.minimum_confidence * 100).toFixed(0)}%. Camera notes refer to the original capture positions. Correcting or rearranging labels does not remeasure stickers or increase measured confidence.</p>}
      {!manual && <>
        <p id="scan-rescan-help" className="analysis-help">{opening ? 'Camera permission or preview startup is still pending. Wait for the camera, or choose Stop camera before selecting a face to rescan. You can still correct sticker colors here.' : cannotRescan ? 'This camera cannot be reopened safely because the browser did not identify it. Correct colors here, or start a new camera scan.' : 'Choose Rescan for a face to select it without changing your review. Start the camera, then recapture it. A successful capture replaces that face’s corrections; corrections on other faces are kept.'}</p>
        <p className="analysis-help">New captures and calibration start a new edit history. Earlier edits cannot be undone across that boundary; corrections on other faces are kept.</p>
      </>}
      <StickerEditor faces={faces} colorNames={colorNames} facelets={draft.facelets} onChange={edit} onTransform={transformInput} disabled={busy} observations={manual ? undefined : proposal?.observations} corrected={draft.corrected} orientations={guide?.orientations} onRescan={manual ? undefined : prepareRescan} rescanDisabled={cannotRescan || opening} rescanDescriptionId="scan-rescan-help" />
      <button disabled={busy || !draft.undo.length} onClick={undo}>Undo last sticker edit</button>
      <label className="timer-inspection"><input type="checkbox" disabled={busy || !canReview} checked={reviewed} onChange={event => { setReviewed(event.target.checked); setValid(undefined) }} />I checked all six face orientations and sticker {manual ? 'colors' : 'classifications'}.</label>
      <div className="hint-actions"><button className="primary-button" disabled={!reviewed || !canReview || busy} onClick={validate}>Validate physical cube state</button>{valid && <button className="primary-button" disabled={!reviewed || busy} onClick={adopt}>{manual ? 'Load entered state in Cube Explorer' : 'Load scanned state in Cube Explorer'}</button>}</div>
      {valid && <><p role="status">Legal cube state verified: color counts, pieces, orientations and parity. Validation proves reachability, not that every sticker matches your physical cube. {manual && 'Source: colors manually reviewed by you.'} <code>{valid.state_hash}</code></p><h3>Validated cube net</h3><FaceletNet snapshot={valid} /><label>Validated facelets for manual import<textarea aria-label="Validated cube facelets" readOnly value={valid.facelets} /></label></>}
      <details><summary>{manual ? 'Entered' : 'Reviewed'} URFDLB facelets</summary><textarea aria-label={manual ? 'Entered cube facelets' : 'Reviewed scan facelets'} readOnly value={draft.facelets} /></details>
    </section>}
  </>
}

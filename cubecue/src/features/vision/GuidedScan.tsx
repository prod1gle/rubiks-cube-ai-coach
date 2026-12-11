import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { library } from '../../api/library'
import { isSnapshot } from '../../api/cube'
import type { CubeSnapshot } from '../../api/cube'
import { scanKey } from './scanTransfer'
import type { CubeEntryTransfer, StickerObservation } from './scanTransfer'
import { StickerEditor } from './StickerEditor'
import type { FaceOrientation } from './StickerEditor'
import { useCamera } from './useCamera'

export interface Samples { samples: { lab: number[]; quality: number }[]; quality: number; version: string }
export interface Classification { version: string; facelets: string; calibration: Record<string, number[]>; observations: StickerObservation[]; confidence_kind: string; minimum_confidence: number }
interface Draft { facelets: string; corrected: number[]; undo: { facelets: string; corrected: number[] }[] }
const faces = [...'URFDLB']
const colorNames: Record<string, string> = { U: 'white', R: 'red', F: 'green', D: 'yellow', L: 'orange', B: 'blue' }
const undoLimit = 128
const emptyManualFacelets = faces.map(face => `????${face}????`).join('')

export function GuidedScan() {
  const { video, status: cameraStatus, error: cameraProblem, running, opening, start: startCamera, stop: stopCamera, capture: captureFrame } = useCamera()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'camera' | 'manual'>('camera')
  const [guide, setGuide] = useState<{ orientations: Record<string, FaceOrientation> }>()
  const [face, setFace] = useState('U'), [captures, setCaptures] = useState<Record<string, Samples>>({}), [photos, setPhotos] = useState<Record<string, string>>({})
  const [proposal, setProposal] = useState<Classification>()
  const [drafts, setDrafts] = useState<Record<'camera' | 'manual', Draft>>({
    camera: { facelets: '', corrected: [], undo: [] },
    manual: { facelets: emptyManualFacelets, corrected: [], undo: [] },
  })
  const [reviewed, setReviewed] = useState(false), [valid, setValid] = useState<CubeSnapshot>(), [busy, setBusy] = useState(false), [error, setError] = useState(''), [revision, setRevision] = useState(0)
  const task = useRef<AbortController | undefined>(undefined)
  const draft = drafts[mode], manual = mode === 'manual'
  const missing = [...draft.facelets].filter(color => color === '?').length
  const canReview = !!guide && draft.facelets.length === 54 && missing === 0

  useEffect(() => {
    const abort = new AbortController()
    void library<typeof guide>('/vision/guide', undefined, 'GET', abort.signal).then(value => { if (!abort.signal.aborted) setGuide(value) }).catch(e => { if (!abort.signal.aborted) setError(e.message) })
    return () => { abort.abort(); task.current?.abort() }
  }, [revision])
  const invalidate = () => { task.current?.abort(); setBusy(false); setValid(undefined); setReviewed(false) }
  const chooseMode = (next: 'camera' | 'manual') => {
    if (next === mode) return
    invalidate(); stopCamera(); setError(''); setMode(next)
  }
  const run = async (work: (signal: AbortSignal) => Promise<void>) => {
    task.current?.abort(); const abort = new AbortController(); task.current = abort; setBusy(true); setError('')
    try { await work(abort.signal) } catch (e) { if (!abort.signal.aborted) setError((e as Error).message) } finally { if (!abort.signal.aborted) setBusy(false) }
  }
  const edit = (index: number, color: string) => {
    if (index % 9 === 4 || draft.facelets[index] === color) return
    invalidate()
    setDrafts(values => {
      const before = values[mode]
      return { ...values, [mode]: {
        facelets: before.facelets.slice(0, index) + color + before.facelets.slice(index + 1),
        corrected: [...new Set([...before.corrected, index])],
        undo: [...before.undo, { facelets: before.facelets, corrected: before.corrected }].slice(-undoLimit),
      } }
    })
  }
  const undo = () => {
    const previous = draft.undo.at(-1)
    if (!previous) return
    invalidate()
    setDrafts(values => ({ ...values, [mode]: { ...previous, undo: values[mode].undo.slice(0, -1) } }))
  }
  const capture = () => void run(async signal => {
    const frame = captureFrame()
    const observation = await library<Samples>('/vision/sample', { image: frame.image }, 'POST', signal)
    if (signal.aborted) return
    setCaptures(values => ({ ...values, [face]: observation })); setPhotos(values => ({ ...values, [face]: frame.image })); setProposal(undefined); setValid(undefined); setReviewed(false)
    const next = faces.find(candidate => candidate !== face && !captures[candidate]); if (next) setFace(next)
  })
  const assemble = () => void run(async signal => {
    const result = await library<Classification>('/vision/assemble', { faces: captures }, 'POST', signal)
    if (signal.aborted) return
    setProposal(result); setDrafts(values => ({ ...values, camera: { facelets: result.facelets, corrected: [], undo: [] } })); setReviewed(false); setValid(undefined); stopCamera()
  })
  const validate = () => {
    if (!canReview || !reviewed) return
    void run(async signal => {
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
  return <>
    <div className="page-heading"><p className="eyebrow">OBSERVE. REVIEW. VALIDATE.</p><h1 id="page-title">Guided Scan</h1><p className="explorer-subtitle">Enter six faces by hand or use local camera assistance.</p></div>
    <Link className="text-button" to="/cube-explorer">← Cube Explorer</Link>
    <section className="panel library-panel"><h2>Choose how to enter your cube</h2><p>Use a standard white / red / green / yellow / orange / blue 3×3. Keep the pieces unchanged; rotate the whole cube to view each face.</p>
      <div className="hint-actions" role="group" aria-label="Cube entry method"><button aria-pressed={!manual} onClick={() => chooseMode('camera')}>Use camera</button><button className="primary-button" aria-pressed={manual} onClick={() => chooseMode('manual')}>Enter colors without a camera</button></div>
      <p className="analysis-help">Both methods require your review and a legal-state check. Entry drafts stay on this page when you switch methods; they are not saved after leaving or reloading.</p>
    </section>
    {manual ? <section className="panel library-panel"><h2>Enter your sticker colors</h2><p>Look straight at each face from outside the cube, with the adjacent centers in the directions shown. Fill its grid from top left to bottom right. The center stays fixed. Use the color names and face letters to identify each sticker.</p><p className="analysis-help">You confirm the physical colors. No camera observations, confidence scores or camera calibration are created.</p><p role="status">{missing} stickers still need a color.</p></section> : <>
      <section className="panel library-panel"><h2>Before you capture</h2><p>Use diffuse lighting and keep hands away from stickers.</p><p className="analysis-help">Camera frames go only to your local API for sampling. Audio is disabled. Preview is unmirrored. This workflow does not track turns or recognize unseen faces.</p><p role="status">{cameraStatus}</p><div className="hint-actions"><button className="primary-button" disabled={opening || busy} onClick={() => void startCamera()}>{opening ? 'Requesting camera…' : 'Start camera'}</button><button disabled={!running && !opening} onClick={stopCamera}>Stop camera</button></div>{cameraProblem && <p role="alert" className="engine-error">{cameraProblem} You can enter the colors without a camera.</p>}</section>
      <div className="scan-workspace"><section className="panel library-panel"><div className="scan-preview"><video ref={video} muted playsInline autoPlay aria-label="Unmirrored camera preview" /><div className="scan-grid" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <span key={i} />)}</div></div><p className="analysis-help">Align the face’s outside edges to the square grid. Hold it flat to the camera; the nine sample centers must land inside stickers. Ignore the screen’s outer margin.</p></section><section className="panel library-panel"><h2>Capture {face} · {colorNames[face]} center</h2>{orientation && <p className="scan-instruction">Looking straight at this face, use adjacent centers to orient it: <strong>{colorNames[orientation.top]} ({orientation.top}) center above the top edge</strong>, <strong>{colorNames[orientation.right]} ({orientation.right}) center beyond the right edge</strong>. Do not mirror the back face.</p>}<div className="scan-face-nav" role="group" aria-label="Choose scan face">{faces.map(candidate => <button disabled={busy} aria-pressed={candidate === face} key={candidate} onClick={() => setFace(candidate)}>{candidate} {captures[candidate] ? '✓' : '○'}</button>)}</div><button className="primary-button" disabled={!running || busy || !guide} onClick={capture}>{captures[face] ? `Recapture ${face}` : `Capture ${face}`}</button><p>{Object.keys(captures).length} / 6 faces captured</p>{photos[face] && <><img className="scan-capture" src={photos[face]} alt={`Actual captured ${face} face`} /><p className="analysis-help">Lowest sample quality: {(captures[face].quality * 100).toFixed(0)}%. This is a heuristic, not classification accuracy.</p></>}<button className="secondary-button" disabled={busy || Object.keys(captures).length !== 6} onClick={assemble}>Calibrate colors and review</button></section></div>
    </>}
    {!guide && <p role="status">The face orientation guide is unavailable. <button onClick={() => setRevision(value => value + 1)}>Retry guide</button> Start the local API if it is offline; your entries stay here.</p>}
    {busy && <p role="status">{manual ? 'Validating your entered cube…' : 'Processing local observation…'} <button onClick={() => { invalidate(); setError('Request cancelled. Your entries are unchanged.') }}>Cancel request</button></p>}
    {error && <p className="engine-error" role="alert">{error}</p>}
    {(manual || proposal) && <section className="panel library-panel"><h2>{manual ? 'Check your entered colors' : 'Review every sticker'}</h2>
      <p>Compare every sticker with the physical cube. Correct any color or face orientation before validation. Centers are fixed; turn the whole cube to match the adjacent-center directions. Do not mirror the back face.</p>
      {!manual && proposal && <p className="analysis-help">{proposal.confidence_kind} Minimum observation confidence: {(proposal.minimum_confidence * 100).toFixed(0)}%. Correcting a label does not increase measured confidence.</p>}
      <StickerEditor faces={faces} colorNames={colorNames} facelets={draft.facelets} onChange={edit} disabled={busy} observations={manual ? undefined : proposal?.observations} corrected={draft.corrected} orientations={guide?.orientations} />
      <button disabled={busy || !draft.undo.length} onClick={undo}>Undo last sticker edit</button>
      <label className="timer-inspection"><input type="checkbox" disabled={busy || !canReview} checked={reviewed} onChange={event => { setReviewed(event.target.checked); setValid(undefined) }} />I checked all six face orientations and sticker {manual ? 'colors' : 'classifications'}.</label>
      <div className="hint-actions"><button className="primary-button" disabled={!reviewed || !canReview || busy} onClick={validate}>Validate physical cube state</button>{valid && <button className="primary-button" disabled={!reviewed || busy} onClick={adopt}>{manual ? 'Load entered state in Cube Explorer' : 'Load scanned state in Cube Explorer'}</button>}</div>
      {valid && <><p role="status">Legal cube state verified: color counts, pieces, orientations and parity. Validation proves reachability, not that every sticker matches your physical cube. {manual && 'Source: colors entered and reviewed by you.'} <code>{valid.state_hash}</code></p><label>Validated facelets for manual import<textarea aria-label="Validated cube facelets" readOnly value={valid.facelets} /></label></>}
      <details><summary>{manual ? 'Entered' : 'Reviewed'} URFDLB facelets</summary><textarea aria-label={manual ? 'Entered cube facelets' : 'Reviewed scan facelets'} readOnly value={draft.facelets} /></details>
    </section>}
  </>
}

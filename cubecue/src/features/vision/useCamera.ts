import { useCallback, useEffect, useRef, useState } from 'react'

export function cameraSupport() {
  if (!window.isSecureContext) return 'Camera access needs HTTPS or localhost. Open http://127.0.0.1:5173 in a current browser.'
  if (!navigator.mediaDevices?.getUserMedia) return 'This browser does not provide webcam capture. Try current Chrome, Edge, Firefox or Safari on localhost.'
  return ''
}
export function cameraError(error: unknown) {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera permission denied. Allow camera access in this site’s browser settings, then retry.'
  if (name === 'NotFoundError') return 'No camera found. Connect a webcam and retry.'
  if (name === 'NotReadableError') return 'The camera is busy or unavailable. Close other camera apps and retry.'
  return error instanceof Error ? error.message : 'Camera capture failed. Check browser permissions and retry.'
}

type CameraFrame = { image: string; at_ms: number }

function frameImage(source: HTMLVideoElement): string {
  if (source.readyState < 2 || !source.videoWidth || !source.videoHeight) {
    throw new Error('Wait for a live, sharp camera preview before capturing.')
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 640
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas capture unavailable in this browser.')
  const side = Math.min(source.videoWidth, source.videoHeight)
  context.drawImage(source, (source.videoWidth - side) / 2, (source.videoHeight - side) / 2, side, side, 0, 0, 640, 640)
  return canvas.toDataURL('image/jpeg', .9)
}

/** The playback clock can advance without a new image, so use presented video frames. */
export async function collectFreshFrames(source: HTMLVideoElement, signal: AbortSignal): Promise<CameraFrame[]> {
  signal.throwIfAborted()
  if (typeof source.requestVideoFrameCallback !== 'function' || typeof source.cancelVideoFrameCallback !== 'function') {
    throw new Error('This browser cannot check a sequence of camera frames. Choose Aligned grid or enter the colors by hand.')
  }

  return new Promise((resolve, reject) => {
    const frames: CameraFrame[] = []
    let lastPresented = -1
    let callback: number | undefined
    const cleanup = () => {
      window.clearTimeout(timeout)
      if (callback !== undefined) source.cancelVideoFrameCallback(callback)
      signal.removeEventListener('abort', abort)
    }
    const fail = (error: unknown) => { cleanup(); reject(error) }
    const abort = () => fail(signal.reason)
    const timeout = window.setTimeout(() => fail(new Error('The camera did not supply three fresh frames. Hold still and retry, or choose Aligned grid.')), 2500)
    const onFrame: VideoFrameRequestCallback = (_now, { mediaTime, presentedFrames }) => {
      callback = undefined
      if (signal.aborted) { abort(); return }
      const at_ms = mediaTime * 1000
      const elapsed = at_ms - (frames.at(-1)?.at_ms ?? at_ms)
      if (Number.isFinite(at_ms) && at_ms >= 0 && presentedFrames > lastPresented && (frames.length === 0 || elapsed >= 120)) {
        if (elapsed > 1000) {
          fail(new Error('Camera frames arrived too far apart. Hold the cube still and retry, or choose Aligned grid.'))
          return
        }
        try { frames.push({ image: frameImage(source), at_ms }) } catch (error) { fail(error); return }
        lastPresented = presentedFrames
        if (frames.length === 3) { cleanup(); resolve(frames); return }
      }
      callback = source.requestVideoFrameCallback(onFrame)
    }
    signal.addEventListener('abort', abort, { once: true })
    callback = source.requestVideoFrameCallback(onFrame)
  })
}

/** The user starts capture explicitly. Streams and late grants close on exit. */
export function useCamera() {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<{ media: MediaStream; lifetime: AbortController } | undefined>(undefined)
  const generation = useRef(0)
  const [status, setStatus] = useState('Checking browser support…'), [error, setError] = useState(''), [running, setRunning] = useState(false), [opening, setOpening] = useState(false)
  const release = useCallback(() => {
    generation.current++
    const current = stream.current
    stream.current = undefined
    current?.lifetime.abort()
    current?.media.getTracks().forEach(track => track.stop())
    if (video.current) video.current.srcObject = null
  }, [])
  const stop = useCallback(() => { release(); setRunning(false); setOpening(false); setStatus('Camera stopped.') }, [release])
  useEffect(() => {
    let live = true
    const permissionGeneration = generation.current
    const unsupported = cameraSupport()
    const check = async () => {
      if (unsupported) return unsupported
      try { const permission = await navigator.permissions.query({ name: 'camera' as PermissionName }); return `Browser supports capture · camera permission: ${permission.state}.` } catch { return 'Browser supports capture. Permission will be requested when you start.' }
    }
    void check().then(v => { if (live && generation.current === permissionGeneration) setStatus(v) })
    const hidden = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', hidden)
    return () => { live = false; release(); document.removeEventListener('visibilitychange', hidden) }
  }, [release, stop])
  const start = async () => {
    stop(); const id = generation.current; setError('')
    const unsupported = cameraSupport()
    if (unsupported) { setError(unsupported); return }
    setOpening(true); setStatus('Waiting for camera permission…')
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: { ideal: 'environment' } }, audio: false })
      if (id !== generation.current) { next.getTracks().forEach(track => track.stop()); return }
      stream.current = { media: next, lifetime: new AbortController() }
      next.getVideoTracks().forEach(track => track.addEventListener('ended', () => { if (stream.current?.media === next) { stop(); setError('Camera disconnected. Reconnect and start again; recapture any affected face.') } }, { once: true }))
      if (!video.current) throw new Error('Camera preview unavailable. Retry capture.')
      video.current.srcObject = next; await video.current.play()
      if (id !== generation.current) return
      setRunning(true); setStatus('Camera active · unmirrored square crop · audio disabled.')
    } catch (e) { if (id === generation.current) { stop(); setError(cameraError(e)) } }
    finally { if (id === generation.current) setOpening(false) }
  }
  const capture = () => {
    const source = video.current
    if (!source || !running || !stream.current) throw new Error('Wait for a live, sharp camera preview before capturing.')
    const at_ms = performance.now()
    return { image: frameImage(source), at_ms }
  }
  const captureBurst = async (request: AbortSignal) => {
    const source = video.current
    const active = stream.current
    if (!source || !running || !active) throw new Error('Start the camera and wait for the live preview before capturing.')
    if (typeof AbortSignal.any !== 'function') throw new Error('This browser cannot check a sequence of camera frames. Choose Aligned grid or enter the colors by hand.')
    // Keep this signal alive through analysis so a stopped or disconnected camera cannot apply a late result.
    const signal = AbortSignal.any([request, active.lifetime.signal])
    try {
      const frames = await collectFreshFrames(source, signal)
      signal.throwIfAborted()
      return { frames, signal }
    } catch (error) {
      if (active.lifetime.signal.aborted) throw new Error('The camera stopped before this face was captured. Restart the camera and try again.', { cause: error })
      throw error
    }
  }
  return { video, status, error, running, opening, start, stop, capture, captureBurst }
}

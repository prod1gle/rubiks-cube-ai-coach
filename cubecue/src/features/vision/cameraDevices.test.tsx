import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { useCamera } from './useCamera'
import type { CameraSource } from './useCamera'

// Browser adapter fixtures establish lifecycle behavior, not hardware support.
function Camera({ onCapture }: { onCapture?: (frame: { source: CameraSource; signal: AbortSignal }) => void } = {}) {
  const { video, status, error, deviceProblem, devices, refreshing, refreshDevices, start, stop, running, capture } = useCamera()
  return <><video ref={video} /><p role="status">{status}</p><p role="alert">{error}</p><p>{deviceProblem}</p>
    <ul>{devices.map(device => <li key={device.deviceId}>{device.label}</li>)}</ul>
    <button disabled={refreshing} onClick={() => void refreshDevices()}>Refresh</button>
    <button onClick={() => void start()}>Automatic</button>
    <button onClick={() => void start('usb')}>USB</button>
    <button onClick={stop}>Stop</button><p>{running ? 'Running' : 'Stopped'}</p>
    <button disabled={!running} onClick={() => onCapture?.(capture())}>Capture</button>
  </>
}

function device(deviceId: string, label = '', kind: MediaDeviceKind = 'videoinput') {
  return { deviceId, label, kind, groupId: '', toJSON: () => ({}) } satisfies MediaDeviceInfo
}
function stream(deviceId?: string) {
  const track = Object.assign(new EventTarget(), { stop: vi.fn(), getSettings: () => ({ deviceId, width: 640, height: 480 }) })
  return { track, media: { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream }
}
function browser(enumerateDevices?: () => Promise<MediaDeviceInfo[]>) {
  const events = new EventTarget(), opened = stream('usb')
  const getUserMedia = vi.fn().mockResolvedValue(opened.media)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia, enumerateDevices, addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events) } })
  return { events, opened, getUserMedia }
}
beforeEach(() => {
  vi.stubGlobal('isSecureContext', true)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
})

it('enumerates only selectable video inputs without asking for camera permission', async () => {
  const enumerate = vi.fn().mockResolvedValue([device('audio', 'Microphone', 'audioinput'), device('usb'), device('usb', 'Duplicate'), device('front', 'Front camera'), device('')])
  const { getUserMedia } = browser(enumerate)
  render(<Camera />)
  expect(await screen.findByText('Camera 1')).toBeVisible()
  expect(screen.getByText('Front camera')).toBeVisible()
  expect(screen.queryByText('Microphone')).not.toBeInTheDocument()
  expect(screen.queryByText('Duplicate')).not.toBeInTheDocument()
  fireEvent.click(screen.getByText('Refresh'))
  await waitFor(() => expect(enumerate).toHaveBeenCalledTimes(2))
  expect(getUserMedia).not.toHaveBeenCalled()
})

it('opens an exact selected camera with audio disabled and reports actual dimensions', async () => {
  const enumerate = vi.fn().mockResolvedValue([])
  const { getUserMedia } = browser(enumerate)
  render(<Camera />)
  fireEvent.click(screen.getByText('USB'))
  expect(await screen.findByText('Running')).toBeVisible()
  expect(getUserMedia).toHaveBeenCalledWith({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, deviceId: { exact: 'usb' } }, audio: false })
  expect(screen.getByRole('status')).toHaveTextContent('640 × 480')
  await waitFor(() => expect(enumerate).toHaveBeenCalledTimes(2))
})

it('retains the default camera constraints used by tracking', async () => {
  const { getUserMedia } = browser()
  render(<Camera />)
  fireEvent.click(screen.getByText('Automatic'))
  expect(await screen.findByText('Running')).toBeVisible()
  expect(getUserMedia).toHaveBeenCalledWith({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: { ideal: 'environment' } }, audio: false })
})

it.each(['unsupported', 'failed'])('leaves automatic capture available when enumeration is %s', async mode => {
  const { getUserMedia } = browser(mode === 'failed' ? vi.fn().mockRejectedValue(new Error('No enumeration')) : undefined)
  render(<Camera />)
  expect(await screen.findByText(/Camera selection is unavailable|camera list could not be refreshed/)).toBeVisible()
  fireEvent.click(screen.getByText('Automatic'))
  expect(await screen.findByText('Running')).toBeVisible()
  expect(getUserMedia).toHaveBeenCalledOnce()
})

it('refreshes a changed device list without opening a camera and ignores older enumeration', async () => {
  let older!: (devices: MediaDeviceInfo[]) => void
  const enumerate = vi.fn().mockImplementationOnce(() => new Promise(resolve => { older = resolve })).mockResolvedValue([device('new', 'New camera')])
  const { events, getUserMedia } = browser(enumerate)
  const view = render(<Camera />)
  await waitFor(() => expect(enumerate).toHaveBeenCalledOnce())
  act(() => { events.dispatchEvent(new Event('devicechange')) })
  expect(await screen.findByText('New camera')).toBeVisible()
  await act(async () => { older([device('old', 'Old camera')]) })
  expect(screen.queryByText('Old camera')).not.toBeInTheDocument()
  expect(getUserMedia).not.toHaveBeenCalled()
  view.unmount()
  events.dispatchEvent(new Event('devicechange'))
  expect(enumerate).toHaveBeenCalledTimes(2)
})

it('ignores a pending enumeration after unmount', async () => {
  let finish!: (devices: MediaDeviceInfo[]) => void
  const { events, getUserMedia } = browser(() => new Promise(resolve => { finish = resolve }))
  const view = render(<Camera />)
  await waitFor(() => expect(finish).toBeDefined())
  view.unmount()
  await act(async () => { finish([device('late', 'Late camera')]) })
  events.dispatchEvent(new Event('devicechange'))
  expect(getUserMedia).not.toHaveBeenCalled()
})

it('clears refresh progress when enumeration becomes unavailable during an older request', async () => {
  let finish!: (devices: MediaDeviceInfo[]) => void
  const { events } = browser(() => new Promise(resolve => { finish = resolve }))
  render(<Camera />)
  await waitFor(() => expect(finish).toBeDefined())
  navigator.mediaDevices.enumerateDevices = undefined as unknown as typeof navigator.mediaDevices.enumerateDevices
  act(() => { events.dispatchEvent(new Event('devicechange')) })
  expect(await screen.findByText(/Camera selection is unavailable/)).toBeVisible()
  expect(screen.getByText('Refresh')).toBeEnabled()
  await act(async () => { finish([]) })
  // A new supported refresh can still populate the list after the stale request.
  navigator.mediaDevices.enumerateDevices = vi.fn().mockResolvedValue([device('usb', 'Recovered camera')])
  fireEvent.click(screen.getByText('Refresh'))
  expect(await screen.findByText('Recovered camera')).toBeVisible()
})

it.each(['actual', 'requested', 'unknown'])('returns %s source identity from the captured stream and invalidates it on stop', async mode => {
  const { getUserMedia } = browser()
  getUserMedia.mockResolvedValue(stream(mode === 'actual' ? 'usb' : undefined).media)
  let frame: { source: CameraSource; signal: AbortSignal } | undefined
  const { container } = render(<Camera onCapture={value => { frame = value }} />)
  const video = container.querySelector('video')!
  Object.defineProperties(video, { readyState: { value: 2 }, videoWidth: { value: 640 }, videoHeight: { value: 480 } })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ drawImage: vi.fn() }) as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('controlled-test-image')
  fireEvent.click(screen.getByText(mode === 'requested' ? 'USB' : 'Automatic'))
  await screen.findByText('Running')
  fireEvent.click(screen.getByText('Capture'))
  expect(frame?.source.deviceId).toBe(mode === 'unknown' ? undefined : 'usb')
  expect(typeof frame?.source.streamId).toBe('number')
  expect(frame?.signal.aborted).toBe(false)
  fireEvent.click(screen.getByText('Stop'))
  expect(frame?.signal.aborted).toBe(true)
})

it('rejects a camera that conflicts with the requested exact source', async () => {
  const { getUserMedia } = browser()
  const wrong = stream('front')
  getUserMedia.mockResolvedValue(wrong.media)
  render(<Camera />)
  fireEvent.click(screen.getByText('USB'))
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('selected camera was not opened'))
  expect(wrong.track.stop).toHaveBeenCalledOnce()
  expect(screen.getByText('Stopped')).toBeVisible()
  expect(getUserMedia).toHaveBeenCalledOnce()
})

it('does not silently substitute another device for an unavailable selection', async () => {
  const { getUserMedia } = browser()
  getUserMedia.mockRejectedValue(new DOMException('', 'OverconstrainedError'))
  render(<Camera />)
  fireEvent.click(screen.getByText('USB'))
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('selected camera is unavailable'))
  expect(getUserMedia).toHaveBeenCalledOnce()
  expect(screen.getByText('Stopped')).toBeVisible()
})

it('stops disconnected streams and allows explicit same-camera reopening', async () => {
  const { opened, getUserMedia } = browser()
  render(<Camera />)
  fireEvent.click(screen.getByText('USB'))
  expect(await screen.findByText('Running')).toBeVisible()
  act(() => { opened.track.dispatchEvent(new Event('ended')) })
  expect(screen.getByRole('alert')).toHaveTextContent('Camera disconnected')
  expect(opened.track.stop).toHaveBeenCalledOnce()
  expect(screen.getByText('Stopped')).toBeVisible()
  fireEvent.click(screen.getByText('USB'))
  expect(await screen.findByText('Running')).toBeVisible()
  expect(getUserMedia).toHaveBeenCalledTimes(2)
})

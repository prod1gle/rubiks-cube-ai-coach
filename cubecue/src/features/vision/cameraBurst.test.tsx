import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { collectFreshFrames, useCamera } from './useCamera'

// Controlled presentation timestamps exercise selection and disposal, not camera accuracy.
function videoFrames(video = document.createElement('video')) {
  const callbacks = new Map<number, VideoFrameRequestCallback>()
  let next = 0
  const cancel = vi.fn((id: number) => callbacks.delete(id))
  const draw = vi.fn()
  const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockImplementation(() => `data:image/jpeg;base64,fixture-${draw.mock.calls.length}`)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ drawImage: draw }) as never)
  Object.defineProperties(video, {
    readyState: { value: 2, configurable: true },
    videoWidth: { value: 1280, configurable: true },
    videoHeight: { value: 720, configurable: true },
    requestVideoFrameCallback: { value: (callback: VideoFrameRequestCallback) => { callbacks.set(++next, callback); return next } },
    cancelVideoFrameCallback: { value: cancel },
  })
  function present(mediaTime: number, presentedFrames: number) {
    const callback = callbacks.get(next)
    if (!callback) throw new Error('No presentation callback is pending.')
    callbacks.delete(next)
    callback(0, { mediaTime, presentedFrames } as VideoFrameCallbackMetadata)
  }
  return { video, callbacks, present, cancel, draw, encode }
}

it('uses distinct presented video frames with sufficient media-time separation', async () => {
  const { video, present, callbacks, draw, encode } = videoFrames()
  const result = collectFreshFrames(video, new AbortController().signal)
  present(1, 30)
  present(1.125, 30) // Time advanced but the presentation counter did not.
  present(1, 31) // Counter advanced but the media timestamp did not.
  present(1.0625, 32) // Too close to the accepted frame.
  present(1.125, 33)
  present(1.25, 37)
  expect(await result).toEqual([
    { image: 'data:image/jpeg;base64,fixture-1', at_ms: 1000 },
    { image: 'data:image/jpeg;base64,fixture-2', at_ms: 1125 },
    { image: 'data:image/jpeg;base64,fixture-3', at_ms: 1250 },
  ])
  expect(draw).toHaveBeenCalledTimes(3)
  expect(encode).toHaveBeenCalledTimes(3)
  expect(callbacks.size).toBe(0)
})

it('rejects a gap in camera frames instead of sending a discontinuous burst', async () => {
  const { video, present, callbacks, encode } = videoFrames()
  const rejected = expect(collectFreshFrames(video, new AbortController().signal)).rejects.toThrow('too far apart')
  present(1, 1)
  present(2.125, 2)
  await rejected
  expect(encode).toHaveBeenCalledTimes(1)
  expect(callbacks.size).toBe(0)
})

it('times out and cancels the outstanding presentation callback when frames stop arriving', async () => {
  vi.useFakeTimers()
  const { video, present, callbacks, cancel } = videoFrames()
  const rejected = expect(collectFreshFrames(video, new AbortController().signal)).rejects.toThrow('three fresh frames')
  present(1, 1)
  await vi.advanceTimersByTimeAsync(2500)
  await rejected
  expect(cancel).toHaveBeenCalledOnce()
  expect(callbacks.size).toBe(0)
})

it('honors caller cancellation and explains the fallback on unsupported browsers', async () => {
  const abort = new AbortController()
  const { video, callbacks, cancel } = videoFrames()
  const rejected = expect(collectFreshFrames(video, abort.signal)).rejects.toHaveProperty('name', 'AbortError')
  abort.abort()
  await rejected
  expect(cancel).toHaveBeenCalledOnce()
  expect(callbacks.size).toBe(0)
  const unsupported = document.createElement('video')
  Object.defineProperty(unsupported, 'requestVideoFrameCallback', { value: undefined })
  await expect(collectFreshFrames(unsupported, new AbortController().signal)).rejects.toThrow('Choose Aligned grid')
})

it('invalidates a completed burst when its camera disconnects during analysis', async () => {
  let analysisSignal: AbortSignal | undefined
  function CameraWithBurst() {
    const { video, start, running, captureBurst } = useCamera()
    return <><video ref={video} /><button onClick={() => void start()}>Start</button><button disabled={!running} onClick={() => {
      void captureBurst(new AbortController().signal).then(result => { analysisSignal = result.signal })
    }}>Capture burst</button></>
  }
  vi.stubGlobal('isSecureContext', true)
  const track = Object.assign(new EventTarget(), { stop: vi.fn() })
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] }
  const previous = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue(stream) } })
  try {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    const { container } = render(<CameraWithBurst />)
    const { present } = videoFrames(container.querySelector('video')!)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    const burst = screen.getByRole('button', { name: 'Capture burst' })
    await waitFor(() => expect(burst).toBeEnabled())
    fireEvent.click(burst)
    present(1, 1)
    present(1.125, 2)
    present(1.25, 3)
    await waitFor(() => expect(analysisSignal?.aborted).toBe(false))
    act(() => { track.dispatchEvent(new Event('ended')) })
    expect(analysisSignal?.aborted).toBe(true)
    expect(track.stop).toHaveBeenCalledOnce()
    expect(burst).toBeDisabled()
  } finally {
    if (previous) Object.defineProperty(navigator, 'mediaDevices', previous)
    else Reflect.deleteProperty(navigator, 'mediaDevices')
  }
})

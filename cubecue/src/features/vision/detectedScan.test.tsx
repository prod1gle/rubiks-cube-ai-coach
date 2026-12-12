import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { GuidedScan } from './GuidedScan'

const camera = vi.hoisted(() => ({ captureBurst: vi.fn(), capture: vi.fn(), stop: vi.fn() }))
vi.mock('./useCamera', () => ({ useCamera: () => ({
  video: { current: null }, status: 'Controlled camera test', error: '', running: true, opening: false, devices: [], deviceProblem: '', refreshing: false, refreshDevices: vi.fn(),
  start: vi.fn(), stop: camera.stop, capture: camera.capture, captureBurst: camera.captureBurst,
}) }))

const frames = [1000, 1125, 1250].map(at_ms => ({ image: `data:image/jpeg;base64,fixture-${at_ms}`, at_ms }))
const aligned = { samples: Array.from({ length: 9 }, () => ({ lab: [100, 100, 100], quality: .9 })), quality: .9, version: 'synthetic-test' }
const detected = { ...aligned, capture_method: 'detected', stable_frames: 3 }
const guide = { orientations: { U: { top: 'B', right: 'R' }, R: { top: 'U', right: 'B' } } }
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

beforeEach(() => {
  camera.captureBurst.mockImplementation((signal: AbortSignal) => Promise.resolve({ frames, signal, source: { deviceId: 'fixture-camera', streamId: 1 } }))
  camera.capture.mockReturnValue({ image: 'data:image/jpeg;base64,aligned-fixture', at_ms: 10, source: { deviceId: 'fixture-camera', streamId: 1 }, signal: new AbortController().signal })
})

function mount(detect: (options: RequestInit) => Response | Promise<Response> = () => reply(detected)) {
  const fetch = vi.fn(async (path: string, options: RequestInit) => {
    if (path === '/api/vision/guide') return reply(guide)
    if (path === '/api/vision/sample') return reply(aligned)
    if (path === '/api/vision/sample-detected') return detect(options)
    throw new Error(`Unexpected request ${path}`)
  })
  vi.stubGlobal('fetch', fetch)
  const view = render(<MemoryRouter><GuidedScan /></MemoryRouter>)
  return { ...view, fetch }
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
async function captureU() {
  const capture = screen.getByRole('button', { name: /^(Re)?capture U$/i })
  await waitFor(() => expect(capture).toBeEnabled())
  fireEvent.click(capture)
}

it('sends three frames via the detected route and labels the saved face even after switching methods', async () => {
  const { fetch } = mount()
  click('Detected face (experimental)')
  expect(screen.getByRole('button', { name: 'Detected face (experimental)' })).toHaveAttribute('aria-pressed', 'true')
  await captureU()
  expect(await screen.findByText('1 / 6 faces captured')).toBeVisible()
  const sent = fetch.mock.calls.find(([path]) => path === '/api/vision/sample-detected')!
  expect(sent[1].method).toBe('POST')
  expect(JSON.parse(sent[1].body as string)).toEqual({ frames })
  expect(camera.capture).not.toHaveBeenCalled()
  click('Aligned grid')
  click(/U ✓/)
  expect(screen.getByText(/Detected face · Three consistent frames/)).toBeVisible()
  expect(screen.getByRole('img', { name: 'Accepted camera preview for U' })).toHaveAttribute('src', frames[2].image)
})

it('retains a previous capture on abstention and uses the aligned route only by user choice', async () => {
  const { fetch } = mount(() => reply({ detail: { message: 'Keep all nine stickers visible.' } }, 422))
  await captureU()
  expect(await screen.findByText('1 / 6 faces captured')).toBeVisible()
  click(/U ✓/)
  click('Detected face (experimental)')
  await captureU()
  expect(await screen.findByRole('alert')).toHaveTextContent('Keep all nine stickers visible')
  expect(screen.getByText('1 / 6 faces captured')).toBeVisible()
  expect(screen.getByText(/Aligned grid · One frame/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Detected face (experimental)' })).toHaveAttribute('aria-pressed', 'true')
  expect(fetch.mock.calls.filter(([path]) => path === '/api/vision/sample')).toHaveLength(1)
  click('Aligned grid')
  await captureU()
  await waitFor(() => expect(fetch.mock.calls.filter(([path]) => path === '/api/vision/sample')).toHaveLength(2))
})

it('rejects a malformed success response without marking the face captured', async () => {
  mount(() => reply(aligned))
  click('Detected face (experimental)')
  await captureU()
  expect(await screen.findByRole('alert')).toHaveTextContent('incomplete result')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
})

it.each(['Aligned grid', 'Stop camera', 'Cancel request', 'Enter colors without a camera'])('aborts in-flight analysis on %s and ignores late replies', async action => {
  let receive!: (response: Response) => void
  let sent!: AbortSignal
  mount(options => {
    sent = options.signal!
    return new Promise(resolve => { receive = resolve })
  })
  click('Detected face (experimental)')
  await captureU()
  await waitFor(() => expect(sent).toBeDefined())
  click(action)
  expect(sent.aborted).toBe(true)
  await act(async () => { receive(reply(detected)) })
  if (action === 'Enter colors without a camera') click('Use camera')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
})

it('aborts a delayed analysis at the deadline and offers a retry', async () => {
  let sent!: AbortSignal
  mount(options => {
    sent = options.signal!
    return new Promise((_resolve, reject) => sent.addEventListener('abort', () => reject(sent.reason), { once: true }))
  })
  click('Detected face (experimental)')
  const capture = screen.getByRole('button', { name: 'Capture U' })
  await waitFor(() => expect(capture).toBeEnabled())
  vi.useFakeTimers()
  await act(async () => { fireEvent.click(capture) })
  expect(sent.aborted).toBe(false)
  await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
  expect(sent.aborted).toBe(true)
  expect(screen.getByRole('alert')).toHaveTextContent('analysis timed out')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
  expect(capture).toBeEnabled()
})

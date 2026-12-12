import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { GuidedScan } from './GuidedScan'
import type { CameraSource } from './useCamera'

// Controlled source identities test calibration isolation, not physical cameras.
const camera = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn(), refresh: vi.fn(), capture: vi.fn(), captureBurst: vi.fn(), running: true }))
vi.mock('./useCamera', () => ({ useCamera: () => ({
  video: { current: null }, status: 'Controlled camera', error: '', running: camera.running, opening: false,
  devices: [{ deviceId: 'usb', label: 'USB camera' }, { deviceId: 'front', label: 'Front camera' }], deviceProblem: '', refreshing: false,
  start: camera.start, stop: camera.stop, refreshDevices: camera.refresh, capture: camera.capture, captureBurst: camera.captureBurst,
}) }))

const samples = { samples: Array.from({ length: 9 }, () => ({ lab: [100, 100, 100], quality: .9 })), quality: .9, version: 'synthetic-source-test' }
const detected = { ...samples, capture_method: 'detected', stable_frames: 3 }
const reply = (body: unknown) => new Response(JSON.stringify(body))
const guide = { orientations: { U: { top: 'B', right: 'R' }, R: { top: 'U', right: 'B' } } }
let lifetime: AbortController
let source: CameraSource
beforeEach(() => {
  lifetime = new AbortController()
  source = { deviceId: 'usb', streamId: 1 }
  camera.running = true
  camera.capture.mockImplementation(() => ({ image: 'synthetic-source-frame', at_ms: 100, source, signal: lifetime.signal }))
  camera.captureBurst.mockImplementation((signal: AbortSignal) => Promise.resolve({
    frames: [100, 225, 350].map(at_ms => ({ image: 'synthetic-source-frame', at_ms })),
    source, signal: AbortSignal.any([signal, lifetime.signal]),
  }))
})
function mount(sample: (options: RequestInit) => Promise<Response> = () => Promise.resolve(reply(samples))) {
  const fetch = vi.fn((path: string, options: RequestInit) => {
    if (path === '/api/vision/guide') return Promise.resolve(reply(guide))
    if (path === '/api/vision/sample') return sample(options)
    if (path === '/api/vision/sample-detected') return Promise.resolve(reply(detected))
    throw new Error(`Unexpected request ${path}`)
  })
  vi.stubGlobal('fetch', fetch)
  const view = render(<MemoryRouter><GuidedScan /></MemoryRouter>)
  return { ...view, fetch }
}
function click(name: string | RegExp) { fireEvent.click(screen.getByRole('button', { name })) }
async function capture(face: string) {
  const button = screen.getByRole('button', { name: new RegExp(`^(Re)?capture ${face}$`, 'i') })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
}

it('requires explicit Start after camera choice or refresh without requesting permission', async () => {
  mount()
  fireEvent.change(screen.getByRole('combobox', { name: 'Camera' }), { target: { value: 'usb' } })
  click('Refresh cameras')
  expect(camera.start).not.toHaveBeenCalled()
  expect(camera.refresh).toHaveBeenCalledOnce()
  click('Start camera')
  expect(camera.start).toHaveBeenCalledWith('usb')
})

it('pins an automatically opened actual device and preserves faces across exact same-device restart', async () => {
  mount()
  await capture('U')
  expect(await screen.findByText('1 / 6 faces captured')).toBeVisible()
  expect(screen.getByRole('combobox', { name: 'Camera' })).toBeDisabled()
  click('Stop camera')
  click('Start camera')
  expect(camera.start).toHaveBeenCalledWith('usb')
  source = { deviceId: 'usb', streamId: 2 }
  lifetime = new AbortController()
  await capture('R')
  expect(await screen.findByText('2 / 6 faces captured')).toBeVisible()
})

it.each(['aligned', 'detected'])('rejects another camera before analysis in %s mode without losing accepted faces', async method => {
  const { fetch } = mount()
  if (method === 'detected') click('Detected face (experimental)')
  await capture('U')
  await screen.findByText('1 / 6 faces captured')
  source = { deviceId: 'front', streamId: 2 }
  await capture('R')
  expect(await screen.findByRole('alert')).toHaveTextContent('another camera')
  expect(screen.getByText('1 / 6 faces captured')).toBeVisible()
  expect(fetch.mock.calls.filter(([path]) => path.includes('/sample'))).toHaveLength(1)
})

it('allows an unknown source only on its original stream and blocks reopening until reset', async () => {
  source = { streamId: 1 }
  mount()
  await capture('U')
  await screen.findByText('1 / 6 faces captured')
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeDisabled()
  expect(screen.getByText(/browser did not identify the camera/)).toBeVisible()
  await capture('R')
  expect(await screen.findByText('2 / 6 faces captured')).toBeVisible()
  source = { streamId: 2 }
  await capture('F')
  expect(await screen.findByRole('alert')).toHaveTextContent('another camera')
  click('Start a new camera scan (clear captured faces)')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeEnabled()
  expect(screen.getByRole('combobox', { name: 'Camera' })).toBeEnabled()
})

it('resets only camera captures and preserves a manual draft and its undo', async () => {
  mount()
  click('Enter colors without a camera')
  const sticker = screen.getByRole('combobox', { name: 'U sticker 1' })
  fireEvent.change(sticker, { target: { value: 'R' } })
  expect(sticker).toHaveValue('R')
  click('Use camera')
  await capture('U')
  await screen.findByText('1 / 6 faces captured')
  click('Start a new camera scan (clear captured faces)')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
  fireEvent.change(screen.getByRole('combobox', { name: 'Camera' }), { target: { value: 'front' } })
  click('Start camera')
  expect(camera.start).toHaveBeenCalledWith('front')
  click('Enter colors without a camera')
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveValue('R')
  click('Undo last sticker edit')
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveValue('?')
})

it('cancels a pending aligned recapture on new-scan reset and ignores its late response', async () => {
  let finish!: (response: Response) => void
  let sent!: AbortSignal
  let count = 0
  mount(options => {
    if (++count === 1) return Promise.resolve(reply(samples))
    sent = options.signal!
    return new Promise(resolve => { finish = resolve })
  })
  await capture('U')
  await screen.findByText('1 / 6 faces captured')
  await capture('R')
  await waitFor(() => expect(sent).toBeDefined())
  click('Start a new camera scan (clear captured faces)')
  expect(sent.aborted).toBe(true)
  await act(async () => { finish(reply(samples)) })
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
})

it('does not accept an aligned response after its source stream ended', async () => {
  let finish!: (response: Response) => void
  mount(() => new Promise(resolve => { finish = resolve }))
  await capture('U')
  await waitFor(() => expect(finish).toBeDefined())
  lifetime.abort()
  await act(async () => { finish(reply(samples)) })
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
})

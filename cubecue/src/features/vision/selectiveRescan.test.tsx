// Controlled camera/API responses test recovery and provenance, not physical accuracy.
import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import cube from '../../test/cube-fixtures.json'
import { GuidedScan } from './GuidedScan'
import { readScan } from './scanTransfer'

const camera = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn(), deviceId: 'fixture-camera' as string | undefined, pendingStart: false }))
vi.mock('./useCamera', () => ({ useCamera: () => {
  const [running, setRunning] = useState(true)
  const [opening, setOpening] = useState(false)
  return {
    video: { current: null }, status: 'Controlled recovery camera', error: '', running, opening,
    devices: [], deviceProblem: '', refreshing: false, refreshDevices: vi.fn(),
    start: (device?: string) => { camera.start(device); if (camera.pendingStart) setOpening(true); else setRunning(true) },
    stop: () => { camera.stop(); setRunning(false); setOpening(false) },
    capture: () => ({ image: 'SYNTHETIC-RECOVERY-FRAME', at_ms: 100, source: { deviceId: camera.deviceId, streamId: 1 }, signal: new AbortController().signal }),
  }
} }))

const faces = 'URFDLB'
const samples = { samples: Array.from({ length: 9 }, () => ({ lab: [100, 100, 100], quality: .9 })), quality: .9, version: 'synthetic-recovery-test' }
const orientations = Object.fromEntries([...faces].map(face => [face, { top: 'U', right: 'R' }]))
const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const edit = (name: string, color: string) => fireEvent.change(screen.getByRole('combobox', { name }), { target: { value: color } })
function altered(changes: Record<number, string>) {
  return [...cube.solved.facelets].map((color, index) => changes[index] ?? color).join('')
}
function classification(facelets: string, revision: number) {
  return {
    facelets, version: 'synthetic-recovery-test',
    calibration: Object.fromEntries([...faces].map((face, index) => [face, [50 + revision, 30 + index * 30, 100]])),
    observations: [...facelets].map((color, index) => ({ face: faces[Math.floor(index / 9)], index: index % 9, color, confidence: index === 9 ? .2 : .9, needs_review: index === 9 })),
    confidence_kind: 'Synthetic test heuristic, not physical evidence', minimum_confidence: .2,
  }
}
beforeEach(() => { camera.deviceId = 'fixture-camera'; camera.pendingStart = false; sessionStorage.clear() })

function mount(proposals = [cube.solved.facelets], recapture: (options: RequestInit) => Response | Promise<Response> = () => response(samples)) {
  let captures = 0, assemblies = 0
  const request = vi.fn(async (path: string, options: RequestInit) => {
    if (path === '/api/vision/guide') return response({ orientations })
    if (path === '/api/vision/sample') return ++captures <= 6 ? response(samples) : recapture(options)
    if (path === '/api/vision/assemble') return response(classification(proposals[Math.min(assemblies, proposals.length - 1)], ++assemblies))
    if (path === '/api/vision/validate') {
      // This fixture only certifies the exact known solved state, never arbitrary input.
      expect(JSON.parse(options.body as string)).toEqual({ facelets: cube.solved.facelets })
      return response({ verified: true, snapshot: cube.solved })
    }
    throw new Error(`Unexpected request ${path}`)
  })
  vi.stubGlobal('fetch', request)
  const view = render(<MemoryRouter><Routes><Route path="/" element={<GuidedScan />} /><Route path="/cube-explorer" element={<p>Explorer received state</p>} /></Routes></MemoryRouter>)
  return { ...view, request }
}
async function calibrate() {
  click('Calibrate colors and review')
  await screen.findByRole('heading', { name: 'Review every sticker' })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Calibrate colors and review' })).toBeEnabled())
}
async function scan() {
  for (const face of faces) {
    const button = screen.getByRole('button', { name: `Capture ${face}` })
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)
    await screen.findByText(`${faces.indexOf(face) + 1} / 6 faces captured`)
  }
  await calibrate()
}
async function validate() {
  fireEvent.click(screen.getByRole('checkbox', { name: /I checked all six/ }))
  click('Validate physical cube state')
  await screen.findByRole('button', { name: 'Load scanned state in Cube Explorer' })
}
async function rescan(face = 'U') {
  click(`Rescan ${face} face`)
  click('Start camera')
  click(`Recapture ${face}`)
}

it('keeps explicit edit-then-restore choices through repeated calibration and resets camera undo honestly', async () => {
  const { request } = mount([cube.solved.facelets, altered({ 9: 'F' })])
  await scan()
  edit('R sticker 1', 'F'); edit('R sticker 1', 'R')
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeEnabled()
  await calibrate()
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toHaveValue('R')
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
  expect(screen.getByText(/New captures and calibration start a new edit history/)).toBeVisible()
  await calibrate()
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toHaveValue('R')
  await validate()
  expect(request.mock.calls.filter(([path]) => path === '/api/vision/validate')).toHaveLength(1)
})

it('replaces only the rescanned face corrections, retains other choices and transfers current evidence after exact validation', async () => {
  const replacement = { ...samples, samples: samples.samples.map((sample, index) => ({ ...sample, lab: [150, 110 + index, 100] })), version: 'synthetic-replacement-face' }
  const { request } = mount([altered({ 0: 'R', 9: 'F' }), altered({ 9: 'F' })], () => response(replacement))
  await scan()
  edit('U sticker 1', 'U'); edit('R sticker 1', 'R')
  await validate()
  const startCalls = camera.start.mock.calls.length
  click('Rescan U face')
  expect(camera.start).toHaveBeenCalledTimes(startCalls)
  expect(screen.getByRole('button', { name: 'Start camera' })).toHaveFocus()
  expect(screen.getByRole('heading', { name: 'Capture U · white center' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Load scanned state in Cube Explorer' })).toBeEnabled()
  expect(screen.getByText(/^U face selected\./)).toBeVisible()
  click('R ✓')
  expect(screen.queryByText(/^U face selected\./)).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Capture R · red center' })).toBeVisible()
  click('Rescan U face')
  click('Start camera'); click('Recapture U')
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Review every sticker' })).not.toBeInTheDocument())
  expect(screen.queryByRole('button', { name: 'Load scanned state in Cube Explorer' })).not.toBeInTheDocument()
  expect(screen.getByText('6 / 6 faces captured')).toBeVisible()
  await calibrate()
  const assemblies = request.mock.calls.filter(([path]) => path === '/api/vision/assemble')
  expect(assemblies).toHaveLength(2)
  expect(JSON.parse(assemblies[1][1].body as string)).toEqual({ faces: Object.fromEntries([...faces].map(face => [face, face === 'U' ? replacement : samples])) })
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveValue('U')
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toHaveValue('R')
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).not.toBeChecked()
  expect(screen.getByRole('button', { name: 'Validate physical cube state' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
  edit('F sticker 1', 'R'); click('Undo last sticker edit')
  expect(screen.getByRole('combobox', { name: 'F sticker 1' })).toHaveValue('F')
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toHaveValue('R')
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
  await validate()
  click('Load scanned state in Cube Explorer')
  await screen.findByText('Explorer received state')
  const transfer = readScan()!
  expect(transfer.snapshot.facelets).toBe(cube.solved.facelets)
  expect(transfer.corrected).toEqual([9])
  expect(transfer.calibration).toEqual(classification(altered({ 9: 'F' }), 2).calibration)
  expect(transfer.observations[9]).toMatchObject({ color: 'F', confidence: .2, needs_review: true })
  const validations = request.mock.calls.filter(([path]) => path === '/api/vision/validate')
  expect(validations).toHaveLength(2)
  expect(JSON.parse(validations[1][1].body as string)).toEqual({ facelets: cube.solved.facelets })
})

it('preserves the complete validated review and correction undo after a failed recapture', async () => {
  mount([cube.solved.facelets], () => response({ detail: { message: 'Keep all stickers visible.' } }, 422))
  await scan()
  edit('R sticker 1', 'F'); edit('R sticker 1', 'R')
  await validate(); await rescan()
  expect(await screen.findByRole('alert')).toHaveTextContent('Keep all stickers visible')
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).toBeChecked()
  expect(screen.getByRole('button', { name: 'Load scanned state in Cube Explorer' })).toBeEnabled()
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toHaveValue('R')
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeEnabled()
  expect(screen.getByText('6 / 6 faces captured')).toBeVisible()
})

it('preserves validation when cancelling recapture and ignores a late successful reply', async () => {
  let finish!: (value: Response) => void
  let signal!: AbortSignal
  mount([cube.solved.facelets], options => { signal = options.signal!; return new Promise(resolve => { finish = resolve }) })
  await scan()
  edit('R sticker 1', 'F'); edit('R sticker 1', 'R')
  await validate(); await rescan()
  await waitFor(() => expect(signal).toBeDefined())
  click('Cancel request')
  expect(signal.aborted).toBe(true)
  await act(async () => { finish(response(samples)) })
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).toBeChecked()
  expect(screen.getByRole('button', { name: 'Load scanned state in Cube Explorer' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeEnabled()
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toHaveValue('R')
  expect(screen.getByText('6 / 6 faces captured')).toBeVisible()
})

it('keeps the manual draft and undo separate from successful camera history boundaries', async () => {
  mount()
  click('Enter colors without a camera')
  edit('U sticker 1', 'R')
  expect(screen.queryByRole('button', { name: 'Rescan U face' })).not.toBeInTheDocument()
  click('Use camera'); click('Start camera')
  await scan(); await rescan()
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Review every sticker' })).not.toBeInTheDocument())
  await calibrate()
  click('Enter colors without a camera')
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveValue('R')
  click('Undo last sticker edit')
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveValue('?')
})

it('explains why an unidentified stopped camera cannot rescan and leaves manual correction available', async () => {
  camera.deviceId = undefined
  mount()
  await scan()
  expect(screen.getByRole('button', { name: 'Rescan U face' })).toBeDisabled()
  expect(screen.getByText(/This camera cannot be reopened safely/)).toBeVisible()
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toBeEnabled()
  expect(camera.start).not.toHaveBeenCalled()
})

it('keeps rescan navigation unavailable during pending camera startup while allowing sticker correction', async () => {
  mount()
  await scan()
  camera.pendingStart = true
  click('Start camera')
  expect(screen.getByRole('button', { name: 'Rescan U face' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Requesting camera…' })).toBeDisabled()
  expect(screen.getByText(/Camera permission or preview startup is still pending/)).toBeVisible()
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toBeEnabled()
  edit('R sticker 1', 'F')
  expect(screen.getByRole('combobox', { name: 'R sticker 1' })).toHaveValue('F')
  click('Stop camera')
  expect(screen.getByRole('button', { name: 'Rescan U face' })).toBeEnabled()
})

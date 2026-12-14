// Controlled camera/API responses exercise colors-only resume, not camera accuracy.
import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import fixtures from '../../test/cube-fixtures.json'
import { GuidedScan } from './GuidedScan'
import { savedColorsKey } from './scanDraft'
import { readCubeEntry, readScan } from './scanTransfer'

const camera = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn(), lifetime: undefined as AbortController | undefined }))
vi.mock('./useCamera', () => ({ useCamera: () => {
  const [running, setRunning] = useState(false)
  return {
    video: { current: null }, status: 'Controlled resume camera', error: '', running, opening: false,
    devices: [], deviceProblem: '', refreshing: false, refreshDevices: vi.fn(),
    start: () => { camera.start(); camera.lifetime = new AbortController(); setRunning(true) },
    stop: () => { camera.stop(); camera.lifetime?.abort(); setRunning(false) },
    capture: () => ({ image: 'SYNTHETIC-RESUME-FRAME', at_ms: 100, source: { deviceId: 'PRIVATE-CAMERA-MARKER', streamId: 1 }, signal: camera.lifetime!.signal }),
  }
} }))

const faces = 'URFDLB'
const partial = [...faces].map(face => `????${face}????`).join('')
const savedPartial = `R${partial.slice(1)}`
const solved = fixtures.solved.facelets
const samples = { samples: Array.from({ length: 9 }, () => ({ lab: [100, 100, 100], quality: .9 })), quality: .9, version: 'synthetic-resume-test' }
const guide = { orientations: {
  U: { top: 'B', right: 'R' }, R: { top: 'U', right: 'B' }, F: { top: 'U', right: 'R' },
  D: { top: 'F', right: 'R' }, L: { top: 'U', right: 'F' }, B: { top: 'U', right: 'L' },
} }
const classification = {
  facelets: solved, version: 'synthetic-resume-test',
  calibration: Object.fromEntries([...faces].map((face, index) => [face, [50, 30 + index * 30, 100]])),
  observations: [...solved].map((color, index) => ({ face: faces[Math.floor(index / 9)], index: index % 9, color, confidence: index === 0 ? .2 : .9, needs_review: index === 0 })),
  confidence_kind: 'Synthetic confidence for workflow testing only', minimum_confidence: .2,
}
type Reply = (options: RequestInit) => Response | Promise<Response>
const response = (value: unknown) => new Response(JSON.stringify(value))
const store = (facelets: string) => localStorage.setItem(savedColorsKey, JSON.stringify({ schema_version: 1, facelets }))
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } })
const savedClick = (colors: ReturnType<typeof within>, name: string) => fireEvent.click(colors.getByRole('button', { name }))

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); camera.lifetime = new AbortController() })
function mount(replies: { sample?: Reply; assemble?: Reply; validate?: Reply } = {}) {
  const request = vi.fn(async (path: string, options: RequestInit) => {
    if (path === '/api/vision/guide') return response(guide)
    if (path === '/api/vision/sample') return replies.sample ? replies.sample(options) : response(samples)
    if (path === '/api/vision/assemble') return replies.assemble ? replies.assemble(options) : response(classification)
    if (path === '/api/vision/validate') {
      expect(JSON.parse(options.body as string)).toEqual({ facelets: solved })
      return replies.validate ? replies.validate(options) : response({ verified: true, snapshot: fixtures.solved })
    }
    throw new Error(`Unexpected request ${path}`)
  })
  vi.stubGlobal('fetch', request)
  const view = render(<MemoryRouter><Routes><Route path="/" element={<GuidedScan />} /><Route path="/cube-explorer" element={<p>Explorer received resumed colors</p>} /></Routes></MemoryRouter>)
  return { ...view, request, colors: within(screen.getByRole('region', { name: 'Saved colors' })) }
}
async function capture(face: string, count: number) {
  const button = screen.getByRole('button', { name: `Capture ${face}` })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
  await screen.findByText(`${count} / 6 faces captured`)
}
async function scan() {
  click('Start camera')
  for (const [index, face] of [...faces].entries()) await capture(face, index + 1)
  click('Calibrate colors and review')
  await screen.findByRole('heading', { name: 'Review every sticker' })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Calibrate colors and review' })).toBeEnabled())
}
function resume(colors: ReturnType<typeof within>) {
  savedClick(colors, 'Resume saved colors')
  savedClick(colors, 'Replace current entries with saved colors')
}
async function validate() {
  const review = screen.getByRole('checkbox', { name: /I checked all six/ })
  await waitFor(() => expect(review).toBeEnabled())
  fireEvent.click(review)
  click('Validate physical cube state')
  await screen.findByRole('heading', { name: 'Validated cube net' })
}

it('explicitly saves partial manual colors and resumes after remount without permission or automatic validation', async () => {
  const first = mount()
  click('Enter colors without a camera')
  edit('U sticker 1', 'R')
  expect(localStorage.getItem(savedColorsKey)).toBeNull()
  savedClick(first.colors, 'Save colors')
  expect(JSON.parse(localStorage.getItem(savedColorsKey)!)).toEqual({ schema_version: 1, facelets: savedPartial })
  first.unmount()
  const second = mount()
  expect(screen.queryByRole('heading', { name: 'Enter your sticker colors' })).not.toBeInTheDocument()
  expect(camera.start).not.toHaveBeenCalled()
  savedClick(second.colors, 'Resume saved colors')
  expect(screen.queryByRole('heading', { name: 'Enter your sticker colors' })).not.toBeInTheDocument()
  savedClick(second.colors, 'Replace current entries with saved colors')
  expect(screen.getByRole('heading', { name: 'Enter your sticker colors' })).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Saved colors' })).toHaveFocus()
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('R')
  expect(screen.getByText('47 stickers still need a color.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Validate physical cube state' })).toBeDisabled()
  expect(second.request.mock.calls.some(([path]) => path !== '/api/vision/guide')).toBe(false)
  expect(readScan()).toBeUndefined()
})

it('saves camera review as colors only, clears old evidence and requires exact fresh manual validation before transfer', async () => {
  const { colors, request } = mount()
  await scan()
  edit('U sticker 1', 'R'); edit('U sticker 1', 'U')
  await validate()
  expect(screen.getByRole('button', { name: 'Load scanned state in Cube Explorer' })).toBeEnabled()
  savedClick(colors, 'Save colors')
  const raw = localStorage.getItem(savedColorsKey)!
  expect(JSON.parse(raw)).toEqual({ schema_version: 1, facelets: solved })
  for (const marker of ['SYNTHETIC-RESUME-FRAME', 'PRIVATE-CAMERA-MARKER', 'confidence', 'calibration', 'snapshot']) expect(raw).not.toContain(marker)
  resume(colors)
  expect(screen.getByRole('heading', { name: 'Enter your sticker colors' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Validated cube net' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Load entered state in Cube Explorer' })).not.toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).not.toBeChecked()
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
  expect(screen.queryByText(/Minimum observation confidence/)).not.toBeInTheDocument()
  click('Use camera')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Calibrate colors and review' })).toBeDisabled()
  expect(screen.queryByRole('heading', { name: 'Review every sticker' })).not.toBeInTheDocument()
  expect(screen.queryByRole('img', { name: /Accepted camera preview/ })).not.toBeInTheDocument()
  click('Enter colors without a camera')
  await validate()
  click('Load entered state in Cube Explorer')
  await screen.findByText('Explorer received resumed colors')
  expect(readCubeEntry()).toEqual({ source: 'manual-entry', snapshot: fixtures.solved, reviewed: true })
  expect(readScan()).toBeUndefined()
  expect(request.mock.calls.filter(([path]) => path === '/api/vision/validate')).toHaveLength(2)
})

it('invalidates replacement confirmation after a partial raw capture even though no color draft exists', async () => {
  store(savedPartial)
  const { colors } = mount()
  savedClick(colors, 'Resume saved colors')
  expect(colors.getByRole('button', { name: 'Replace current entries with saved colors' })).toBeEnabled()
  click('Start camera')
  await capture('U', 1)
  expect(colors.getByRole('button', { name: 'Save colors' })).toBeDisabled()
  expect(colors.getByRole('alert')).toHaveTextContent('current entry changed')
  expect(colors.getByRole('button', { name: 'Replace current entries with saved colors' })).toBeDisabled()
  savedClick(colors, 'Replace current entries with saved colors')
  expect(screen.getByText('1 / 6 faces captured')).toBeVisible()
  resume(colors)
  expect(camera.lifetime!.signal.aborted).toBe(true)
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('R')
  click('Use camera')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
})

it('requires fresh confirmation when edit history changes without changing displayed colors', async () => {
  store(solved)
  const { colors } = mount()
  resume(colors)
  savedClick(colors, 'Resume saved colors')
  fireEvent.click(screen.getByText('Correct U grid orientation'))
  click('Rotate U input right') // Uniform U labels are unchanged, but intent/undo changed.
  expect(screen.getByLabelText('Entered cube facelets')).toHaveValue(solved)
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeEnabled()
  expect(colors.getByRole('button', { name: 'Replace current entries with saved colors' })).toBeDisabled()
  expect(colors.getByRole('alert')).toHaveTextContent('current entry changed')
  resume(colors)
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
  expect(screen.queryByText(/U input grid rotated/)).not.toBeInTheDocument()
})

it('preserves the live entry on corrupt resume and quota failure, and deletes only on explicit request', () => {
  localStorage.setItem(savedColorsKey, '{')
  const { colors } = mount()
  click('Enter colors without a camera')
  edit('U sticker 1', 'R')
  savedClick(colors, 'Resume saved colors')
  expect(colors.getByRole('alert')).toHaveTextContent('malformed')
  expect(localStorage.getItem(savedColorsKey)).toBe('{')
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('R')
  savedClick(colors, 'Delete saved colors')
  expect(localStorage.getItem(savedColorsKey)).toBeNull()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError') })
  savedClick(colors, 'Save colors')
  expect(colors.getByRole('alert')).toHaveTextContent('could not be saved')
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('R')
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeEnabled()
})

it.each(['capture', 'calibration'])('clears camera data and ignores a late %s response after cancel and manual resume', async phase => {
  store(savedPartial)
  let finish!: (value: Response) => void
  let signal!: AbortSignal
  const delayed: Reply = options => { signal = options.signal!; return new Promise(resolve => { finish = resolve }) }
  const { colors } = mount(phase === 'capture' ? { sample: delayed } : { assemble: delayed })
  click('Start camera')
  if (phase === 'capture') {
    const captureU = screen.getByRole('button', { name: 'Capture U' })
    await waitFor(() => expect(captureU).toBeEnabled())
    fireEvent.click(captureU)
  } else {
    for (const [index, face] of [...faces].entries()) await capture(face, index + 1)
    click('Calibrate colors and review')
  }
  await waitFor(() => expect(signal).toBeDefined())
  expect(colors.getByRole('button', { name: 'Resume saved colors' })).toBeDisabled()
  click('Cancel request')
  expect(signal.aborted).toBe(true)
  resume(colors)
  expect(camera.lifetime!.signal.aborted).toBe(true)
  await act(async () => { finish(response(phase === 'capture' ? samples : classification)) })
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('R')
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
  click('Use camera')
  expect(screen.getByText('0 / 6 faces captured')).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Review every sticker' })).not.toBeInTheDocument()
  expect(screen.queryByRole('img', { name: /Accepted camera preview/ })).not.toBeInTheDocument()
})

it('does not let an old validation certify newly resumed incomplete colors', async () => {
  store(solved)
  let finish!: (value: Response) => void
  let signal!: AbortSignal
  const { colors } = mount({ validate: options => { signal = options.signal!; return new Promise(resolve => { finish = resolve }) } })
  resume(colors)
  const review = screen.getByRole('checkbox', { name: /I checked all six/ })
  await waitFor(() => expect(review).toBeEnabled())
  fireEvent.click(review); click('Validate physical cube state')
  await waitFor(() => expect(signal).toBeDefined())
  click('Cancel request')
  store(savedPartial)
  resume(colors)
  await act(async () => { finish(response({ verified: true, snapshot: fixtures.solved })) })
  expect(signal.aborted).toBe(true)
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('R')
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).not.toBeChecked()
  expect(screen.queryByRole('heading', { name: 'Validated cube net' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Load entered state in Cube Explorer' })).not.toBeInTheDocument()
})

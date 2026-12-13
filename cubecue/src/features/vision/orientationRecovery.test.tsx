// Camera/API fixtures exercise input recovery, never physical recognition accuracy.
import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import fixtures from '../../test/cube-fixtures.json'
import { GuidedScan } from './GuidedScan'
import { StickerEditor } from './StickerEditor'
import { readCubeEntry, readScan } from './scanTransfer'

const camera = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn() }))
vi.mock('./useCamera', () => ({ useCamera: () => {
  const [running, setRunning] = useState(true)
  return {
    video: { current: null }, status: 'Controlled orientation test', error: '', running, opening: false,
    devices: [], deviceProblem: '', refreshing: false, refreshDevices: vi.fn(),
    start: () => { camera.start(); setRunning(true) }, stop: () => { camera.stop(); setRunning(false) },
    capture: () => ({ image: 'SYNTHETIC-ORIENTATION-FRAME', at_ms: 100, source: { deviceId: 'fixture-camera', streamId: 1 }, signal: new AbortController().signal }),
  }
} }))

const faces = 'URFDLB'
const guide = { orientations: {
  U: { top: 'B', right: 'R' }, R: { top: 'U', right: 'B' }, F: { top: 'U', right: 'R' },
  D: { top: 'F', right: 'R' }, L: { top: 'U', right: 'F' }, B: { top: 'U', right: 'L' },
} }
// Independent counterclockwise layout of the fixture's UUL/UUF/UUF face.
const sideways = 'LFFUUUUUU' + fixtures.moved.facelets.slice(9)
const samples = { samples: Array.from({ length: 9 }, () => ({ lab: [100, 100, 100], quality: .9 })), quality: .9, version: 'synthetic-orientation-test' }
const calibration = Object.fromEntries([...faces].map((face, index) => [face, [50, index * 35, 100]]))
const observations = [...sideways].map((color, index) => ({ face: faces[Math.floor(index / 9)], index: index % 9, color, confidence: index === 0 ? .2 : .9, needs_review: index === 0 }))
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const change = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } })
beforeEach(() => sessionStorage.clear())

function mount(validate?: (options: RequestInit) => Response | Promise<Response>) {
  const request = vi.fn(async (path: string, options: RequestInit) => {
    if (path === '/api/vision/guide') return reply(guide)
    if (path === '/api/vision/sample') return reply(samples)
    if (path === '/api/vision/assemble') return reply({ facelets: sideways, calibration, observations, confidence_kind: 'Synthetic original evidence', minimum_confidence: .2, version: 'synthetic-test' })
    if (path === '/api/vision/validate') {
      if (validate) return validate(options)
      expect(JSON.parse(options.body as string)).toEqual({ facelets: fixtures.moved.facelets })
      return reply({ verified: true, snapshot: fixtures.moved })
    }
    throw new Error(`Unexpected request ${path}`)
  })
  vi.stubGlobal('fetch', request)
  const view = render(<MemoryRouter><Routes><Route path="/" element={<GuidedScan />} /><Route path="/cube-explorer" element={<p>Explorer received corrected input</p>} /></Routes></MemoryRouter>)
  return { ...view, request }
}
async function scan() {
  for (const [index, face] of [...faces].entries()) {
    const button = screen.getByRole('button', { name: `Capture ${face}` })
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)
    await screen.findByText(`${index + 1} / 6 faces captured`)
  }
  await calibrate()
}
async function calibrate() {
  click('Calibrate colors and review')
  await screen.findByRole('heading', { name: 'Review every sticker' })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Calibrate colors and review' })).toBeEnabled())
}
async function reviewAndValidate() {
  const review = screen.getByRole('checkbox', { name: /I checked all six/ })
  await waitFor(() => expect(review).toBeEnabled())
  fireEvent.click(review)
  click('Validate physical cube state')
}
function openGridTools(face = 'U') {
  const summary = screen.getByText(`Correct ${face} grid orientation`)
  if (!summary.closest('details')!.open) fireEvent.click(summary)
}
function fillManual(facelets: string) {
  const controls = new Map(screen.getAllByRole('combobox').map(control => [control.getAttribute('aria-label'), control]))
  for (let index = 0; index < 54; index++) {
    if (index % 9 !== 4) fireEvent.change(controls.get(`${faces[Math.floor(index / 9)]} sticker ${index % 9 + 1}`)!, { target: { value: facelets[index] } })
  }
}

it('repairs an asymmetric sideways face, retains choices through calibration and transfers unchanged original evidence', async () => {
  const { request } = mount()
  await scan()
  expect(screen.queryByRole('heading', { name: 'Validated cube net' })).not.toBeInTheDocument()
  click('Review flagged U stickers')
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveFocus()
  expect(screen.getByText('Correct U grid orientation').closest('details')).not.toHaveAttribute('open')
  expect(screen.getByRole('button', { name: 'Rotate U input right' })).not.toBeVisible()
  openGridTools()
  click('Rotate U input right')
  expect(screen.getByRole('textbox', { name: 'Reviewed scan facelets' })).toHaveValue(fixtures.moved.facelets)
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).not.toBeChecked()
  expect(screen.getByRole('button', { name: 'Validate physical cube state' })).toBeDisabled()
  expect(screen.getByText(/U input grid rotated right by 90 degrees/)).toBeVisible()
  expect(screen.getByText(/Camera notes refer to the original capture positions/)).toBeVisible()
  expect(within(screen.getByRole('group', { name: 'U · white center' })).getByText(/Original capture: 1 \/ 9/)).toBeVisible()
  await calibrate()
  expect(screen.getByRole('textbox', { name: 'Reviewed scan facelets' })).toHaveValue(fixtures.moved.facelets)
  await reviewAndValidate()
  const load = await screen.findByRole('button', { name: 'Load scanned state in Cube Explorer' })
  expect(screen.getByRole('heading', { name: 'Validated cube net' })).toBeVisible()
  expect(screen.getByLabelText('Cube facelet net returned by the backend')).toBeVisible()
  fireEvent.click(load)
  await screen.findByText('Explorer received corrected input')
  const transfer = readScan()!
  expect(transfer.corrected).toEqual([0, 1, 2, 3, 5, 6, 7, 8])
  expect(transfer.observations).toEqual(observations)
  expect(transfer.calibration).toEqual(calibration)
  expect(transfer.snapshot).toEqual(fixtures.moved)
  expect(request.mock.calls.filter(([path]) => path === '/api/vision/validate')).toHaveLength(1)
})

it('undoes an entire grid correction and clears orientation intent on accepted recapture', async () => {
  mount()
  await scan()
  openGridTools()
  click('Rotate U input right')
  click('Undo last sticker edit')
  expect(screen.getByRole('textbox', { name: 'Reviewed scan facelets' })).toHaveValue(sideways)
  click('Rotate U input right')
  click('Rescan U face'); click('Start camera'); click('Recapture U')
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Review every sticker' })).not.toBeInTheDocument())
  await calibrate()
  expect(screen.getByRole('textbox', { name: 'Reviewed scan facelets' })).toHaveValue(sideways)
  expect(screen.getByRole('button', { name: 'Undo last sticker edit' })).toBeDisabled()
})

it('corrects partial manual input without inventing unknown colors and supports batch undo/mirror', async () => {
  mount()
  click('Enter colors without a camera')
  await screen.findByRole('figure', { name: 'U face holding guide' })
  change('U sticker 1', 'R'); change('U sticker 2', 'F')
  openGridTools()
  click('Rotate U input right')
  expect(screen.getByRole('combobox', { name: 'U sticker 3' })).toHaveValue('R')
  expect(screen.getByRole('combobox', { name: 'U sticker 6' })).toHaveValue('F')
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveValue('?')
  expect(screen.getByRole('combobox', { name: 'U sticker 5' })).toHaveValue('U')
  expect(screen.getByText('46 stickers still need a color.')).toBeVisible()
  click('Undo last sticker edit')
  expect(screen.getByRole('combobox', { name: 'U sticker 1' })).toHaveValue('R')
  click('Mirror U input left/right')
  expect(screen.getByRole('combobox', { name: 'U sticker 3' })).toHaveValue('R')
  click('Rotate U input left')
  expect(screen.getByText('46 stickers still need a color.')).toBeVisible()
  expect(camera.start).not.toHaveBeenCalled()
  expect(screen.queryByText(/Original capture:/)).not.toBeInTheDocument()
})

it('keeps holding guides tied to canonical top/right axes with noncolor cues', async () => {
  mount()
  click('Enter colors without a camera')
  for (const [face, orientation] of Object.entries(guide.orientations)) {
    const figure = await screen.findByRole('figure', { name: `${face} face holding guide` })
    expect(within(figure).getByText(new RegExp(`Above:.*\\(${orientation.top}\\)`))).toBeVisible()
    expect(within(figure).getByText(new RegExp(`Right:.*\\(${orientation.right}\\)`))).toBeVisible()
    expect(within(figure).getByText(/Turn the whole cube.*do not twist a face/)).toBeVisible()
  }
})

it('cancels stale validation when manual input layout changes and requires exact fresh validation', async () => {
  let finish!: (value: Response) => void
  let sent!: AbortSignal
  let requests = 0
  mount(options => {
    sent = options.signal!
    expect(JSON.parse(options.body as string)).toEqual({ facelets: fixtures.moved.facelets })
    if (++requests === 1) return new Promise(resolve => { finish = resolve })
    return reply({ verified: true, snapshot: fixtures.moved })
  })
  click('Enter colors without a camera'); fillManual(fixtures.moved.facelets)
  openGridTools()
  await reviewAndValidate()
  await waitFor(() => expect(sent).toBeDefined())
  expect(screen.getByRole('button', { name: 'Rotate U input right' })).toBeDisabled()
  click('Cancel request'); click('Mirror U input left/right')
  expect(sent.aborted).toBe(true)
  await act(async () => { finish(reply({ verified: true, snapshot: fixtures.moved })) })
  expect(screen.queryByRole('button', { name: 'Load entered state in Cube Explorer' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Validated cube net' })).not.toBeInTheDocument()
  click('Undo last sticker edit')
  await reviewAndValidate()
  fireEvent.click(await screen.findByRole('button', { name: 'Load entered state in Cube Explorer' }))
  await screen.findByText('Explorer received corrected input')
  expect(readCubeEntry()?.source).toBe('manual-entry')
  expect(readScan()).toBeUndefined()
})

it('explains a flagged fixed center without offering an unfocusable sticker shortcut', () => {
  const centerFlag = observations.map((observation, index) => ({ ...observation, needs_review: index === 4 }))
  render(<StickerEditor faces={[...faces]} colorNames={{ U: 'white', R: 'red', F: 'green', D: 'yellow', L: 'orange', B: 'blue' }} facelets={sideways} onChange={vi.fn()} disabled={false} observations={centerFlag} />)
  expect(screen.getByText(/The center is fixed; recapture this face/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Review flagged U stickers' })).not.toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'U sticker 5' })).toBeDisabled()
})

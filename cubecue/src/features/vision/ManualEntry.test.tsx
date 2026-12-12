// Controlled wire fixtures exercise UI boundaries, not physical camera accuracy.
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { snapshots } from '../../test/cube-data'
import { GuidedScan } from './GuidedScan'
import { readCubeEntry, readScan, scanKey } from './scanTransfer'

const camera = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn(), error: '', running: false }))
vi.mock('./useCamera', () => ({ useCamera: () => ({ video: { current: null }, status: 'Camera not started', error: camera.error, running: camera.running, opening: false, devices: [], deviceProblem: '', refreshing: false, refreshDevices: vi.fn(), start: camera.start, stop: camera.stop, capture: () => ({ image: 'CONTROLLED TEST IMAGE', at_ms: 100, source: { deviceId: 'fixture-camera', streamId: 1 }, signal: new AbortController().signal }) }) }))
const guide = { orientations: { U: { top: 'B', right: 'R' }, R: { top: 'U', right: 'B' }, F: { top: 'U', right: 'R' }, D: { top: 'F', right: 'R' }, L: { top: 'U', right: 'F' }, B: { top: 'U', right: 'L' } } }
const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status })
beforeEach(() => { sessionStorage.clear(); camera.start.mockReset(); camera.stop.mockReset(); camera.error = ''; camera.running = false })
afterEach(() => sessionStorage.clear())

function mount(request = vi.fn<(path: string, options?: RequestInit) => Promise<Response>>((path: string) => Promise.resolve(response(path === '/api/vision/guide' ? guide : { verified: true, snapshot: snapshots.moved })))) {
  vi.stubGlobal('fetch', request)
  const view = render(<MemoryRouter initialEntries={['/scan']}><Routes><Route path="/scan" element={<GuidedScan />} /><Route path="/cube-explorer" element={<p>Explorer destination</p>} /></Routes></MemoryRouter>)
  return { ...view, request }
}
async function manualMode() {
  await userEvent.click(screen.getByRole('button', { name: 'Enter colors without a camera' }))
  await screen.findByRole('heading', { name: 'Enter your sticker colors' })
}
function fill(facelets = snapshots.moved.facelets) {
  for (let index = 0; index < facelets.length; index++) {
    if (index % 9 !== 4) fireEvent.change(screen.getByLabelText(`${'URFDLB'[Math.floor(index / 9)]} sticker ${index % 9 + 1}`), { target: { value: facelets[index] } })
  }
}
async function reviewAndValidate() {
  const review = screen.getByRole('checkbox', { name: /I checked all six/ })
  await waitFor(() => expect(review).toBeEnabled())
  await userEvent.click(review)
  await userEvent.click(screen.getByRole('button', { name: 'Validate physical cube state' }))
}

it('starts with 48 unknown stickers and fixed named centers without opening a camera', async () => {
  const { request } = mount()
  await manualMode()
  expect(screen.getByText('48 stickers still need a color.')).toBeVisible()
  for (const face of 'URFDLB') expect(screen.getByLabelText(`${face} sticker 5`)).toBeDisabled()
  expect(screen.getAllByRole('combobox').filter(select => (select as HTMLSelectElement).value === '?')).toHaveLength(48)
  expect(screen.getByRole('button', { name: 'Validate physical cube state' })).toBeDisabled()
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).toBeDisabled()
  expect(screen.getByLabelText('U sticker 1')).toHaveAccessibleName('U sticker 1')
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('?')
  expect(screen.getByLabelText('U sticker 1').closest('label')).toHaveStyle({ background: '#d8dee8' })
  expect(screen.getByLabelText('U sticker 5').closest('label')).toHaveStyle({ background: '#f0eee5' })
  expect(screen.getAllByText(/Look at this face with the/)).toHaveLength(6)
  expect(screen.queryByText(/Minimum observation confidence/)).not.toBeInTheDocument()
  expect(camera.start).not.toHaveBeenCalled()
  expect(request.mock.calls.every(([path]) => path === '/api/vision/guide')).toBe(true)
  fireEvent.change(screen.getByLabelText('U sticker 1'), { target: { value: 'F' } })
  expect(screen.getByLabelText('U sticker 1').closest('label')).toHaveStyle({ background: '#8fc47c' })
})
it('validates exactly the entered scramble and transfers manual provenance without camera evidence', async () => {
  const { request } = mount()
  await manualMode(); fill(); await reviewAndValidate()
  const load = await screen.findByRole('button', { name: 'Load entered state in Cube Explorer' })
  const sent = request.mock.calls.find(([path]) => path === '/api/vision/validate')!
  expect(JSON.parse((sent[1] as RequestInit).body as string)).toEqual({ facelets: snapshots.moved.facelets })
  expect(screen.getByLabelText('Validated cube facelets')).toHaveValue(snapshots.moved.facelets)
  await userEvent.click(load)
  expect(await screen.findByText('Explorer destination')).toBeVisible()
  expect(readCubeEntry()).toEqual({ source: 'manual-entry', snapshot: snapshots.moved, reviewed: true })
  expect(readScan()).toBeUndefined()
  expect(Object.keys(JSON.parse(sessionStorage.getItem(scanKey)!)).sort()).toEqual(['reviewed', 'snapshot', 'source'])
  expect(camera.start).not.toHaveBeenCalled()
})
it('retains an illegal draft for selective correction and undo, invalidating every prior review', async () => {
  let attempts = 0
  const { request } = mount(vi.fn((path: string) => Promise.resolve(response(path === '/api/vision/guide' ? guide : ++attempts === 1 ? { detail: { message: 'Edge flips must sum to zero. Review the suspect stickers.' } } : { verified: true, snapshot: snapshots.solved }, path === '/api/vision/validate' && attempts === 1 ? 422 : 200))))
  await manualMode()
  const invalid = [...snapshots.solved.facelets]; [invalid[5], invalid[10]] = [invalid[10], invalid[5]]
  fill(invalid.join('')); await reviewAndValidate()
  expect(await screen.findByRole('alert')).toHaveTextContent('Edge flips')
  expect(screen.getByLabelText('U sticker 6')).toHaveValue('R')
  expect(screen.getByLabelText('R sticker 2')).toHaveValue('U')
  fireEvent.change(screen.getByLabelText('U sticker 6'), { target: { value: 'U' } })
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).not.toBeChecked()
  await userEvent.click(screen.getByRole('button', { name: 'Undo last sticker edit' }))
  expect(screen.getByLabelText('U sticker 6')).toHaveValue('R')
  fireEvent.change(screen.getByLabelText('U sticker 6'), { target: { value: 'U' } })
  fireEvent.change(screen.getByLabelText('R sticker 2'), { target: { value: 'R' } })
  await reviewAndValidate()
  expect(await screen.findByRole('button', { name: 'Load entered state in Cube Explorer' })).toBeEnabled()
  await userEvent.click(screen.getByRole('button', { name: 'Undo last sticker edit' }))
  expect(screen.queryByRole('button', { name: 'Load entered state in Cube Explorer' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Validate physical cube state' })).toBeDisabled()
  expect(request.mock.calls.filter(([path]) => path === '/api/vision/validate')).toHaveLength(2)
})
it('rejects a valid-looking response for a different submitted cube', async () => {
  mount(vi.fn((path: string) => Promise.resolve(response(path === '/api/vision/guide' ? guide : { verified: true, snapshot: snapshots.solved }))))
  await manualMode(); fill(); await reviewAndValidate()
  expect(await screen.findByRole('alert')).toHaveTextContent('mismatched engine snapshot')
  expect(screen.queryByRole('button', { name: 'Load entered state in Cube Explorer' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('Entered cube facelets')).toHaveValue(snapshots.moved.facelets)
})
it('aborts validation on a mode switch and ignores a late result while retaining its manual draft', async () => {
  let finish!: (result: Response) => void
  const { request } = mount(vi.fn((path: string) => path === '/api/vision/guide' ? Promise.resolve(response(guide)) : new Promise<Response>(resolve => { finish = resolve })))
  await manualMode(); fill(); await reviewAndValidate()
  const pending = request.mock.calls.find(([path]) => path === '/api/vision/validate')!
  await userEvent.click(screen.getByRole('button', { name: 'Use camera' }))
  expect((pending[1] as RequestInit).signal?.aborted).toBe(true)
  finish(response({ verified: true, snapshot: snapshots.moved }))
  await manualMode()
  expect(screen.getByLabelText('Entered cube facelets')).toHaveValue(snapshots.moved.facelets)
  expect(screen.queryByRole('button', { name: 'Load entered state in Cube Explorer' })).not.toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).not.toBeChecked()
  expect(camera.stop).toHaveBeenCalledTimes(3)
})
it('cancels a pending validation and ignores its result after a further sticker edit', async () => {
  let finish!: (result: Response) => void
  const { request } = mount(vi.fn((path: string) => path === '/api/vision/guide' ? Promise.resolve(response(guide)) : new Promise<Response>(resolve => { finish = resolve })))
  await manualMode(); fill(); await reviewAndValidate()
  const pending = request.mock.calls.find(([path]) => path === '/api/vision/validate')!
  await userEvent.click(screen.getByRole('button', { name: 'Cancel request' }))
  expect((pending[1] as RequestInit).signal?.aborted).toBe(true)
  fireEvent.change(screen.getByLabelText('U sticker 1'), { target: { value: 'R' } })
  finish(response({ verified: true, snapshot: snapshots.moved }))
  await waitFor(() => expect(screen.getByLabelText('U sticker 1')).toHaveValue('R'))
  expect(screen.getByRole('checkbox', { name: /I checked all six/ })).not.toBeChecked()
  expect(screen.queryByRole('button', { name: 'Load entered state in Cube Explorer' })).not.toBeInTheDocument()
})
it('aborts camera sampling when choosing manual entry and never lends its confidence to manual colors', async () => {
  camera.running = true
  let finish!: (result: Response) => void
  const { request } = mount(vi.fn((path: string) => path === '/api/vision/guide' ? Promise.resolve(response(guide)) : new Promise<Response>(resolve => { finish = resolve })))
  const capture = await screen.findByRole('button', { name: 'Capture U' })
  await waitFor(() => expect(capture).toBeEnabled()); await userEvent.click(capture)
  const pending = request.mock.calls.find(([path]) => path === '/api/vision/sample')!
  await manualMode()
  expect((pending[1] as RequestInit).signal?.aborted).toBe(true)
  finish(response({ samples: [], quality: 1, version: 'CONTROLLED' }))
  expect(screen.getByText('48 stickers still need a color.')).toBeVisible()
  expect(screen.queryByText(/Minimum observation confidence/)).not.toBeInTheDocument()
  expect(camera.stop).toHaveBeenCalledTimes(1)
})
it('keeps validated facelets available when session transfer storage fails', async () => {
  mount(); await manualMode(); fill(); await reviewAndValidate()
  const load = await screen.findByRole('button', { name: 'Load entered state in Cube Explorer' })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded') })
  await userEvent.click(load)
  expect(await screen.findByRole('alert')).toHaveTextContent('Copy the validated facelets below')
  expect(screen.getByLabelText('Validated cube facelets')).toHaveValue(snapshots.moved.facelets)
  expect(screen.queryByText('Explorer destination')).not.toBeInTheDocument()
})
it('offers manual entry after camera denial and keeps controls available when the guide service fails', async () => {
  camera.error = 'Camera permission denied. Allow access in browser settings.'
  mount(vi.fn().mockRejectedValue(new Error('Local API offline')))
  expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
  await manualMode()
  fireEvent.change(screen.getByLabelText('U sticker 1'), { target: { value: 'F' } })
  expect(screen.getByLabelText('U sticker 1')).toHaveValue('F')
  expect(screen.getByRole('button', { name: 'Retry guide' })).toBeEnabled()
  expect(camera.start).not.toHaveBeenCalled()
})
it('aborts pending manual validation on exit without saving a late result', async () => {
  let finish!: (result: Response) => void
  const { unmount, request } = mount(vi.fn((path: string) => path === '/api/vision/guide' ? Promise.resolve(response(guide)) : new Promise<Response>(resolve => { finish = resolve })))
  await manualMode(); fill(); await reviewAndValidate()
  const pending = request.mock.calls.find(([path]) => path === '/api/vision/validate')!
  unmount()
  expect((pending[1] as RequestInit).signal?.aborted).toBe(true)
  finish(response({ verified: true, snapshot: snapshots.moved }))
  await Promise.resolve()
  expect(sessionStorage.getItem(scanKey)).toBeNull()
})

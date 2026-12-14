import { MemoryRouter } from 'react-router-dom'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { plans, snapshots, solutions, cfopSolutions } from '../../test/cube-data'
import { CubeController, type ActiveTurn } from './CubeController'
import { isPlan, solveBeginner, type CubeSolution } from '../../api/cube'
import { CubeExplorer } from './CubeExplorer'
import { scanKey } from '../vision/scanTransfer'

afterEach(() => sessionStorage.removeItem(scanKey))

// Hold animation completion explicitly: state must not change until this callback.
vi.mock('./CubeViewport', () => ({ default: ({ active, onFinish }: { active?: ActiveTurn; onFinish: (id: string) => void }) => <div data-testid="viewport"><button disabled={!active} onClick={() => { if (active) { onFinish(active.id); onFinish(active.id) } }}>Finish animation</button></div> }))
const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status })

it('revalidates manually entered facelets with the engine before adopting the transferred state', async () => {
  sessionStorage.setItem(scanKey, JSON.stringify({ source: 'manual-entry', snapshot: snapshots.moved, reviewed: true }))
  let finish!: (value: Response) => void
  const request = vi.fn().mockResolvedValueOnce(response(snapshots.solved)).mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve }))
  vi.stubGlobal('fetch', request)
  render(<MemoryRouter initialEntries={['/cube-explorer?scan=latest']}><CubeExplorer /></MemoryRouter>)
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  expect(request.mock.calls[1][0]).toBe('/api/cube/validate')
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({ facelets: snapshots.moved.facelets })
  expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.solved.facelets)
  finish(response(snapshots.moved))
  await waitFor(() => expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.moved.facelets))
  expect(screen.getByText(/Manually entered colors sent to the canonical engine/)).toBeVisible()
  expect(screen.getByText(/no camera confidence or calibration is available/)).toBeVisible()
})

it('retains the accepted engine state when a manual transfer fails revalidation', async () => {
  sessionStorage.setItem(scanKey, JSON.stringify({ source: 'manual-entry', snapshot: snapshots.moved, reviewed: true }))
  const request = vi.fn().mockResolvedValueOnce(response(snapshots.solved)).mockResolvedValueOnce(response({ detail: { message: 'Cube import was rejected.' } }, 422))
  vi.stubGlobal('fetch', request)
  render(<MemoryRouter initialEntries={['/cube-explorer?scan=latest']}><CubeExplorer /></MemoryRouter>)
  expect(await screen.findByRole('alert')).toHaveTextContent('Cube import was rejected')
  expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.solved.facelets)
  expect(request.mock.calls[1][0]).toBe('/api/cube/validate')
})
async function start(...results: Response[]) {
  const request = vi.fn().mockResolvedValueOnce(response(snapshots.solved))
  results.forEach(result => request.mockResolvedValueOnce(result))
  vi.stubGlobal('fetch', request)
  const user = userEvent.setup()
  render(<MemoryRouter><CubeExplorer /></MemoryRouter>)
  await screen.findByText('Solved · in any grip')
  return { request, user }
}
async function land() {
  const button = screen.getByText('Finish animation', { selector: 'button' })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
}

it('keeps the accepted snapshot until animation ends and commits duplicate callbacks only once', async () => {
  const { request, user } = await start(response(plans.r))
  await user.click(screen.getByRole('button', { name: 'Apply R' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Finish animation' })).toBeEnabled())
  expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.solved.facelets)
  expect(screen.getByTestId('move-count')).toHaveTextContent('0')
  await land()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  expect(screen.getByTestId('move-count')).toHaveTextContent('1HTM')
  expect(request.mock.calls[1][0]).toBe('/api/cube/plan')
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({ state: snapshots.solved.state, sequence: 'R' })
  expect(request).toHaveBeenCalledTimes(2)
})

it('queues rapid button inputs and plans the second from the first accepted state', async () => {
  const { request, user } = await start(response(plans.r), response(plans.uAfterR))
  await user.click(screen.getByRole('button', { name: 'Apply R' }))
  await user.click(screen.getByRole('button', { name: 'Apply U' }))
  expect(request).toHaveBeenCalledTimes(2)
  await land(); await land()
  expect(JSON.parse(request.mock.calls[2][1].body).state).toEqual(plans.r.steps[0].snapshot.state)
  expect(screen.getByTestId('move-count')).toHaveTextContent('2HTM')
})

it('supports double turns and backend-derived zero-HTM grip rotations', async () => {
  const { request, user } = await start(response(plans.doubleR))
  await user.click(screen.getByRole('button', { name: 'Apply R2' }))
  await land()
  expect(JSON.parse(request.mock.calls[1][1].body).sequence).toBe('R2')
  expect(screen.getByTestId('move-count')).toHaveTextContent('1HTM')
})

it('keyboard moves work, Shift inverts, and typing or held keys never turns the cube', async () => {
  const { request, user } = await start(response(plans.inverseR))
  await user.selectOptions(screen.getByLabelText('Keyboard layout'), 'face-letters')
  await user.type(screen.getByLabelText('Move sequence'), 'R U')
  expect(request).toHaveBeenCalledTimes(1)
  fireEvent.keyDown(window, { key: 'r', repeat: true })
  expect(request).toHaveBeenCalledTimes(1)
  fireEvent.keyDown(window, { key: 'R', shiftKey: true })
  await land()
  expect(JSON.parse(request.mock.calls[1][1].body).sequence).toBe("R'")
})

it('undo, redo, step playback and scrubbing use saved engine states without new HTTP applications', async () => {
  const { request, user } = await start(response(plans.algorithm))
  await user.type(screen.getByLabelText('Move sequence'), "R U R' U'")
  await user.click(screen.getByRole('button', { name: 'Run algorithm' }))
  for (let i = 0; i < 4; i++) await land()
  expect(screen.getByTestId('move-count')).toHaveTextContent('4HTM')
  await user.click(screen.getByRole('button', { name: 'Undo move' })); await land()
  expect(screen.getByTestId('move-count')).toHaveTextContent('3HTM')
  await user.click(screen.getByRole('button', { name: 'Redo move' })); await land()
  expect(screen.getByTestId('move-count')).toHaveTextContent('4HTM')
  fireEvent.change(screen.getByLabelText('Playback position'), { target: { value: '0' } })
  expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.solved.facelets)
  await user.click(screen.getByRole('button', { name: 'Step forward' })); await land()
  expect(screen.getByTestId('move-count')).toHaveTextContent('1HTM')
  expect(request).toHaveBeenCalledTimes(2)
})

it('pause lands the active turn, holds pending turns, and resumes the batch', async () => {
  const { user } = await start(response(plans.algorithm))
  await user.type(screen.getByLabelText('Move sequence'), "R U R' U'")
  await user.click(screen.getByRole('button', { name: 'Run algorithm' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Finish animation' })).toBeEnabled())
  await user.click(screen.getByRole('button', { name: 'Pause playback' })); await land()
  expect(screen.getByTestId('move-count')).toHaveTextContent('1HTM')
  expect(screen.getByRole('button', { name: 'Finish animation' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Resume playback' }))
  for (let i = 0; i < 3; i++) await land()
  expect(screen.getByTestId('move-count')).toHaveTextContent('4HTM')
})

it('reset cancels the active turn and any pending button requests', async () => {
  const { request, user } = await start(response(plans.r), response(snapshots.solved))
  await user.click(screen.getByRole('button', { name: 'Apply R' }))
  await user.click(screen.getByRole('button', { name: 'Apply U' }))
  await user.click(screen.getByRole('button', { name: 'Reset cube' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Reset cube' })).toBeEnabled())
  expect(screen.getByTestId('move-count')).toHaveTextContent('0HTM')
  expect(request).toHaveBeenCalledTimes(3)
  expect(request.mock.calls[2][0]).toBe('/api/cube')
})

it('scramble requests a legal backend plan and displays its actual committed count', async () => {
  const { request, user } = await start(response(plans.scramble))
  await user.click(screen.getByRole('button', { name: 'Scramble' }))
  for (let i = 0; i < 20; i++) await land()
  expect(request.mock.calls[1][0]).toBe('/api/cube/scramble')
  expect(screen.getByTestId('move-count')).toHaveTextContent('20HTM')
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.scramble.steps[19].snapshot.facelets)
})

it('invalid algorithms retain state, report the error and do not animate a prefix', async () => {
  const { user } = await start(response({ detail: { code: 'notation_token', message: 'Unsupported notation Q.' } }, 422))
  await user.type(screen.getByLabelText('Move sequence'), 'R Q')
  await user.click(screen.getByRole('button', { name: 'Run algorithm' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported notation Q')
  expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.solved.facelets)
  expect(screen.getByRole('button', { name: 'Finish animation' })).toBeDisabled()
})

it('unavailable or malformed initial engine responses never fabricate a cube', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('Network unavailable')).mockResolvedValueOnce(response(snapshots.solved)))
  const user = userEvent.setup()
  render(<MemoryRouter><CubeExplorer /></MemoryRouter>)
  expect(await screen.findByRole('alert')).toHaveTextContent('Network unavailable')
  expect(screen.queryByTestId('viewport')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Reconnect to engine' }))
  expect(await screen.findByText('Solved · in any grip')).toBeVisible()
})

it('shows a verified solution without moving the cube, then plays forward and backward from the exact start', async () => {
  const { request, user } = await start(response(plans.r), response(solutions.r))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByText('Engine verified')).toBeVisible()
  expect(screen.getByText('Short solution · optimality unproven')).toBeVisible()
  expect(screen.getByText('0.123 s computation')).toBeVisible()
  expect(screen.getByTestId('move-count')).toHaveTextContent('1HTM')
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  expect(request.mock.calls[2][0]).toBe('/api/cube/solve')
  expect(JSON.parse(request.mock.calls[2][1].body).state).toEqual(plans.r.steps[0].snapshot.state)
  await user.click(screen.getByRole('button', { name: 'Next solution move' })); await land()
  expect(screen.getByText(`Solution step 1 of ${solutions.r.move_count}`)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Previous solution move' })); await land()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  await user.click(screen.getByRole('button', { name: 'Play solution' }))
  for (let i = 0; i < solutions.r.plan.steps.length; i++) await land()
  expect(screen.getByText(`Solution step ${solutions.r.move_count} of ${solutions.r.move_count} · Solved`)).toBeVisible()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.solved.facelets)
  await user.click(screen.getByRole('button', { name: 'Go to solution start' }))
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  expect(request).toHaveBeenCalledTimes(3)
})

it('uses the saved solution start after scrubbing earlier history', async () => {
  const { user } = await start(response(plans.r), response(solutions.r))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  await screen.findByText('Engine verified')
  await user.click(screen.getByRole('button', { name: 'Go to start' }))
  expect(screen.getByRole('button', { name: 'Next solution move' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Play solution' }))
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  await land()
  expect(screen.getByText(`Solution step 1 of ${solutions.r.move_count}`)).toBeVisible()
})

it('retains the cube and displays an actionable solver timeout', async () => {
  const { user } = await start(response(plans.r), response({ detail: { code: 'solver_timeout', message: 'Search budget reached. No moves were applied.' } }, 504))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Search budget reached')
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  expect(screen.getByRole('button', { name: 'Solve cube' })).toBeEnabled()
  expect(screen.queryByLabelText('Computed solution')).not.toBeInTheDocument()
})

it.each([{ ...solutions.r, optimality: 'proven' }, { ...solutions.r, verified: false }])('rejects unsupported proof or verification metadata from the API', async result => {
  const { user } = await start(response(plans.r), response(result))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('unexpected snapshot or transition plan')
  expect(screen.queryByText('Engine verified')).not.toBeInTheDocument()
})

it('offers cancellation while searching and restores controls without accepting a late result', async () => {
  const { request, user } = await start(response(plans.r))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  let resolve!: (value: Response) => void
  request.mockReturnValueOnce(new Promise<Response>(done => { resolve = done }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(screen.getByText(/Searching locally/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Apply U' })).toBeDisabled()
  fireEvent.keyDown(window, { key: 'j', code: 'KeyJ' })
  await user.click(screen.getByRole('button', { name: 'Cancel solve' }))
  resolve(response(solutions.r))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Solve cube' })).toBeEnabled())
  expect(screen.queryByLabelText('Computed solution')).not.toBeInTheDocument()
  expect(screen.getByTestId('move-count')).toHaveTextContent('1HTM')
  expect(request).toHaveBeenCalledTimes(3)
})

it('labels an already-solved state and offers no unnecessary playback', async () => {
  const { user } = await start(response(solutions.solved))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByText('This cube is already solved. No face turns are needed.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Next solution move' })).not.toBeInTheDocument()
  expect(screen.getByTestId('move-count')).toHaveTextContent('0HTM')
})

it('chooses CFOP explicitly, shows real stage counts and plays a stage without a two-phase request', async () => {
  const request = vi.fn().mockResolvedValueOnce(response(snapshots.cfopScrambled)).mockResolvedValueOnce(response(cfopSolutions.scrambled))
  vi.stubGlobal('fetch', request)
  const user = userEvent.setup()
  render(<MemoryRouter><CubeExplorer /></MemoryRouter>)
  await screen.findByText('Legal scrambled state')
  await user.click(screen.getByRole('button', { name: 'CFOP' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByText('CFOP solution · optimality unproven')).toBeVisible()
  expect(screen.getByRole('list', { name: 'CFOP stages' }).children).toHaveLength(8)
  expect(request.mock.calls[1][0]).toBe('/api/cube/cfop')
  expect(screen.getByTestId('move-count')).toHaveTextContent('0HTM')
  const stage = cfopSolutions.scrambled.stages!.find(s => s.move_count > 0)!
  const stageTitle = stage.kind === 'f2l' ? `F2L ${stage.slot}` : stage.kind === 'cross' ? 'Cross' : stage.kind.toUpperCase()
  await user.click(screen.getByRole('button', { name: `Play ${stageTitle} stage` }))
  for (let i = 0; i < stage.move_count; i++) await land()
  expect(screen.getByRole('button', { name: 'Finish animation' })).toBeDisabled()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(cfopSolutions.scrambled.plan.steps[stage.end_step - 1].snapshot.facelets)
  expect(screen.getByText(`Solution step ${stage.end_step} of ${cfopSolutions.scrambled.move_count}`)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Play solution' }))
  for (let i = stage.end_step; i < cfopSolutions.scrambled.move_count; i++) await land()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(cfopSolutions.scrambled.plan.steps.at(-1)!.snapshot.facelets)
  expect(request).toHaveBeenCalledTimes(2)
// This flow performs all 60 turn commits through React renders.
// Allow that UI work to finish under concurrent backend-test CPU load.
}, 15000)

it('renders eight genuine skipped stages on an already solved CFOP cube', async () => {
  const { user } = await start(response(cfopSolutions.solved))
  await user.click(screen.getByRole('button', { name: 'CFOP' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  await screen.findByText('CFOP solution · optimality unproven')
  expect(screen.getAllByText('Skipped · goal already satisfied at this boundary.')).toHaveLength(8)
  expect(screen.getByRole('button', { name: 'Play OLL stage' })).toBeDisabled()
  expect(screen.getByTestId('move-count')).toHaveTextContent('0HTM')
})

it('never relabels a previous short solution when switching the requested approach', async () => {
  const { user } = await start(response(plans.r), response(solutions.r))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  await screen.findByText('Engine verified')
  await user.click(screen.getByRole('button', { name: 'CFOP' }))
  expect(screen.getByText(/Showing the previous short solution/)).toBeVisible()
  expect(screen.queryByRole('list', { name: 'CFOP stages' })).not.toBeInTheDocument()
  expect(screen.getByText('Short solution · optimality unproven')).toBeVisible()
})

it('rejects a two-phase response to a CFOP request without fabricating stages', async () => {
  const { user } = await start(response(plans.r), response(solutions.r))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'CFOP' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('inconsistent solution')
  expect(screen.queryByRole('list', { name: 'CFOP stages' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
})

it('shows CFOP timeout errors while retaining the real cube', async () => {
  const { user } = await start(response(plans.r), response({ detail: { code: 'cfop_timeout', message: 'CFOP reached its 30-second budget. No moves were applied.' } }, 504))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'CFOP' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('CFOP reached its 30-second budget')
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
})

it('reference keys queue slice then wide turns from exact accepted engine states once', async () => {
  const { default: extended } = await import('../../test/keyboard-plans.json')
  const { request } = await start(response(extended.plans.M), response(extended.plans.wideAfterSlice))
  fireEvent.keyDown(window, { key: '5', code: 'Digit5' })
  fireEvent.keyDown(window, { key: 'u', code: 'KeyU' })
  expect(request).toHaveBeenCalledTimes(2)
  await land()
  expect(screen.getByTestId('move-count')).toHaveTextContent('2HTM')
  await land()
  expect(request).toHaveBeenCalledTimes(3)
  expect(JSON.parse(request.mock.calls[1][1].body).sequence).toBe('M')
  const second = JSON.parse(request.mock.calls[2][1].body)
  expect(second.sequence).toBe('Rw')
  expect(second.state).toEqual(extended.plans.M.steps[0].snapshot.state)
  expect(screen.getByTestId('move-count')).toHaveTextContent('3HTM')
  expect(screen.getByLabelText('Current facelets')).toHaveValue(extended.plans.wideAfterSlice.steps[0].snapshot.facelets)
})

it('exposes quarter, prime and double rows and applies each button without a sticky variant', async () => {
  const { default: fixture } = await import('../../test/move-grid-plans.json')
  const { within } = await import('@testing-library/react')
  const { request, user } = await start(...fixture.plans.map(plan => response(plan)))
  const grid = within(screen.getByRole('group', { name: 'Face turns' }))
  expect(grid.getAllByRole('button').map(button => button.getAttribute('aria-label'))).toEqual([
    'Apply U','Apply R','Apply F','Apply D','Apply L','Apply B',
    "Apply U'","Apply R'","Apply F'","Apply D'","Apply L'","Apply B'",
    'Apply U2','Apply R2','Apply F2','Apply D2','Apply L2','Apply B2',
  ])
  expect(screen.queryByRole('group', { name: 'Turn variant' })).not.toBeInTheDocument()
  for (const token of ["R'",'R2','R']) {
    await user.click(grid.getByRole('button', { name: `Apply ${token}` }))
    await land()
  }
  expect(request.mock.calls.slice(1).map(call => JSON.parse(call[1].body).sequence)).toEqual(["R'",'R2','R'])
  expect(JSON.parse(request.mock.calls[2][1].body).state).toEqual(fixture.plans[0].steps[0].snapshot.state)
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.doubleR.steps[0].snapshot.facelets)
  expect(screen.getByTestId('move-count')).toHaveTextContent('3HTM')
  expect(screen.getByRole('group', { name: 'Grip rotations' }).querySelectorAll('button')).toHaveLength(9)
})

// The engine-generated R' plan solves the white cross and the entire R case.
// Only the beginner metadata below is synthetic. No state or animation math here.
function beginnerReply(solved = false): Extract<CubeSolution, { method: 'beginner' }> {
  const { plan, input_hash, result_hash, status, notation, move_count, metric } = solved ? cfopSolutions.solved : cfopSolutions.r
  const stages = [
    ['cross', 'White cross', 'cross'], ['corners', 'White corners', 'first_layer'],
    ['middle', 'Middle edges', 'f2l'], ['yellow-cross', 'Yellow cross', 'yellow_cross'],
    ['yellow-face', 'Yellow face', 'oll'], ['yellow-corners', 'Place yellow corners', 'corners_placed'],
    ['yellow-edges', 'Place yellow edges', 'pll'], ['alignment', 'The final turn', 'solved'],
  ]
  return {
    method: 'beginner', label: 'Beginner layer by layer · optimality unproven', verified: true,
    solver: { name: 'cubecue-beginner', version: '1' }, elapsed_ms: 10, optimality: 'unproven',
    search_limits: { max_plan_htm: 256, timeout_ms: 30000 },
    plan, input_hash, result_hash, status, notation, move_count, metric,
    stages: stages.map(([id, title, goal], i) => ({
      id, title, goal, verified: true, instruction: i ? 'Check the stage.' : 'Match each white edge to its side center.',
      status: i || solved ? 'skipped' : 'performed', notation: i ? '' : notation, move_count: i ? 0 : move_count,
      start_step: i ? move_count : 0, end_step: move_count, before_hash: i ? result_hash : input_hash, after_hash: result_hash,
    })),
  }
}

it('selects Beginner from the keyboard and plays only the chosen verified stage from the preview', async () => {
  const { request, user } = await start(response(plans.r), response(beginnerReply()))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  const selector = screen.getByRole('button', { name: 'Beginner' })
  selector.focus()
  await user.keyboard(' ')
  expect(selector).toHaveAttribute('aria-pressed', 'true')
  await user.keyboard('{Tab}{Tab}{Enter}')
  expect(await screen.findByText('Beginner solution · optimality unproven')).toBeVisible()
  expect(request.mock.calls[2][0]).toBe('/api/cube/beginner')
  expect(JSON.parse(request.mock.calls[2][1].body)).toEqual({ state: plans.r.steps[0].snapshot.state })
  expect(screen.getByRole('list', { name: 'Beginner stages' }).children).toHaveLength(8)
  expect(screen.getByText(/Keep your current grip/)).toBeVisible()
  expect(screen.getByText(/Match each white edge/)).toBeVisible()
  expect(screen.getByText(/U up · D down · R right/)).toHaveTextContent(/clockwise quarter turn.*prime.*reverses.*half turn/)
  expect(screen.getByText(/Next turn/)).toHaveTextContent("Next turn R'")
  expect(screen.getByRole('button', { name: 'Play White corners stage' })).toBeDisabled()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  await user.click(screen.getByRole('button', { name: 'Play White cross stage' }))
  expect(screen.queryByText(/Next turn/)).not.toBeInTheDocument()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  await land()
  expect(screen.getByText('Solution step 1 of 1 · Solved')).toBeVisible()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(snapshots.solved.facelets)
  await user.click(screen.getByRole('button', { name: 'Previous solution move' })); await land()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  await user.click(screen.getByRole('button', { name: 'Short solution' }))
  expect(screen.getByText(/Showing the previous beginner solution/)).toBeVisible()
  expect(request).toHaveBeenCalledTimes(3)
})

it('handles a beginner timeout and retry on a solved input without fabricated turns', async () => {
  const { user } = await start(response({ detail: { message: 'Beginner search reached 30 seconds. Retry or try Short.' } }, 504), response(beginnerReply(true)))
  await user.click(screen.getByRole('button', { name: 'Beginner' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Retry or try Short')
  expect(screen.queryByRole('list', { name: 'Beginner stages' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByText('This cube is already solved. No face turns are needed.')).toBeVisible()
  expect(screen.getAllByText(/Skipped · goal already satisfied/)).toHaveLength(8)
  expect(screen.queryByRole('button', { name: 'Play solution' })).not.toBeInTheDocument()
  expect(screen.getByTestId('move-count')).toHaveTextContent('0HTM')
})

it('cancels a beginner request and ignores its late result after a different method succeeds', async () => {
  const { request, user } = await start(response(plans.r))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  let resolve!: (value: Response) => void
  request.mockReturnValueOnce(new Promise<Response>(done => { resolve = done })).mockResolvedValueOnce(response(solutions.r))
  await user.click(screen.getByRole('button', { name: 'Beginner' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(screen.getByRole('button', { name: 'Cancel solve' })).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(request.mock.calls[2][1].signal.aborted).toBe(true)
  await user.click(screen.getByRole('button', { name: 'Short solution' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  await act(async () => resolve(response(beginnerReply())))
  expect(screen.getByText('Short solution · optimality unproven')).toBeVisible()
  expect(screen.queryByRole('list', { name: 'Beginner stages' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
})

it('rejects a beginner step whose snapshot silently changes grip', async () => {
  const reply = structuredClone(beginnerReply())
  reply.plan.steps[0].snapshot.state.frame = 'DLFURB'
  await rejectBeginner(reply)
})

it('discards a stale beginner result when reset replaces its starting cube', async () => {
  let resolve!: (value: Response) => void
  const request = vi.fn().mockReturnValueOnce(new Promise<Response>(done => { resolve = done }))
    .mockResolvedValueOnce(response(snapshots.solved))
  vi.stubGlobal('fetch', request)
  const controller = new CubeController(undefined, plans.r.steps[0].snapshot)
  controller.connect()
  await waitFor(() => expect(controller.getSnapshot().loading).toBe(false))
  const pending = controller.solve('beginner')
  await controller.reset()
  resolve(response(beginnerReply()))
  await pending
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  expect(controller.getSnapshot().solution).toBeUndefined()
  expect(controller.getSnapshot().snapshot?.state_hash).toBe(snapshots.solved.state_hash)
  expect(controller.getSnapshot().error).toBe('')
  controller.disconnect()
})

it.each([
  ['wrong method', solutions.r],
  ['wrong status', { status: 'already_solved' }], ['stale input', { input_hash: 'wrong' }],
  ['wrong count', { move_count: 2 }], ['wrong notation', { notation: 'R' }],
  ['wrong endpoint', { result_hash: 'bad' }], ['no stages', { stages: [] }],
])('rejects an inconsistent beginner preview (%s)', async (_, changes) => {
  await rejectBeginner({ ...beginnerReply(), ...changes })
})

it.each([
  { id: 'middle' }, { goal: 'solved' }, { status: 'skipped' }, { verified: false }, { title: ' ' },
  { instruction: 5 }, { start_step: 1 }, { end_step: 0 }, { end_step: 0.5 }, { move_count: 129 },
  { before_hash: 'wrong' }, { after_hash: 'wrong' }, { notation: 'U' },
])('rejects a malformed beginner stage %j before adoption', async changes => {
  const reply = beginnerReply()
  await rejectBeginner({ ...reply, stages: [{ ...reply.stages[0], ...changes }, ...reply.stages.slice(1)] })
})

async function rejectBeginner(reply: unknown) {
  const initial = plans.r.steps[0].snapshot
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(response(reply)))
  const controller = new CubeController(undefined, initial)
  controller.connect()
  await waitFor(() => expect(controller.getSnapshot().loading).toBe(false))
  await controller.solve('beginner')
  expect(controller.getSnapshot().error).toBeTruthy()
  expect(controller.getSnapshot().solution).toBeUndefined()
  expect(controller.getSnapshot().history).toHaveLength(0)
  expect(controller.getSnapshot().snapshot).toBe(initial)
  controller.disconnect()
}

// Wire-size guards only. These synthetic arrays are never sent to playback.
it.each([129, 256, 257])('accepts at most 256 actions only on the beginner endpoint (%i)', async size => {
  const reply = beginnerReply()
  const plan = { ...reply.plan, steps: Array(size).fill(reply.plan.steps[0]) }
  expect(isPlan(plan)).toBe(false)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(response({ ...reply, plan })))
  const result = solveBeginner(plans.r.steps[0].snapshot.state, new AbortController().signal)
  if (size > 256) await expect(result).rejects.toThrow()
  else expect((await result).plan.steps).toHaveLength(size)
})

it('withdraws an already-solved beginner message during undo and on earlier unsolved positions', async () => {
  const { user } = await start(response(plans.r), response(beginnerReply()), response(beginnerReply(true)))
  await user.click(screen.getByRole('button', { name: 'Apply R' })); await land()
  await user.click(screen.getByRole('button', { name: 'Beginner' }))
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  await user.click(screen.getByRole('button', { name: 'Next solution move' })); await land()
  await user.click(screen.getByRole('button', { name: 'Solve cube' }))
  expect(await screen.findByText(/This cube is already solved/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Undo move' }))
  expect(screen.queryByText(/This cube is already solved/)).not.toBeInTheDocument()
  expect(screen.getByText(/Wait for this turn to finish/)).toBeVisible()
  await land()
  expect(screen.getByLabelText('Current facelets')).toHaveValue(plans.r.steps[0].snapshot.facelets)
  expect(screen.queryByText(/This cube is already solved/)).not.toBeInTheDocument()
  expect(screen.getByText(/Choose Solve cube to check this earlier position/)).toBeVisible()
  expect(screen.queryByText(/Keep your current grip/)).not.toBeInTheDocument()
  expect(screen.getByText(/match its grip before following/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Redo move' })); await land()
  expect(screen.getByText(/This cube is already solved/)).toBeVisible()
})

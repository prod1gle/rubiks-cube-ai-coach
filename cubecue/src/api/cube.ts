// Wire types and transport only. Move, orientation, legality, and HTM rules live
// exclusively in the Python engine. Never update these coordinates in React.
export interface CanonicalCubeState {
  schema_version: 1
  cp: readonly number[]
  co: readonly number[]
  ep: readonly number[]
  eo: readonly number[]
  frame: string
}

export interface CubeSnapshot {
  engine_version: string
  state: CanonicalCubeState
  facelets: string
  canonical_facelets: string
  is_solved: boolean
  state_hash: string
  position_hash: string
  palette: Record<string, string>
  faces: { face: string; center: string; stickers: string }[]
  cubies: CubieView[]
  sequence: { normalized: string; inverse: string; htm: number; metric: string; face_turns: number; rotations: number }
}

export type Vec3 = [number, number, number]
export interface CubieView { id: string; position: Vec3; stickers: { normal: Vec3; color: string }[] }
export interface TurnAnimation { axis: Vec3; quarter_turns: number; affected: string[] }
export interface CubeTransition {
  before_hash: string; token: string; inverse: string; htm: number; rotation: boolean
  animation: TurnAnimation; inverse_animation: TurnAnimation; snapshot: CubeSnapshot
}
export interface CubePlan { input_hash: string; sequence: CubeSnapshot['sequence']; steps: CubeTransition[] }
interface SolutionBase {
  status: 'solved' | 'already_solved'
  input_hash: string; result_hash: string; notation: string; move_count: number; metric: string
  elapsed_ms: number; optimality: 'unproven'; label: string; verified: true
  solver: { name: string; version: string }
  search_limits: { max_depth_htm?: number; max_plan_htm?: number; timeout_ms: number }
  plan: CubePlan
}

export type CubeSolution = SolutionBase & (
  | { method: 'kociemba-two-phase'; stages?: never }
  | { method: 'beginner'; stages: BeginnerStage[] }
  | { method: 'cfop'; stages: CFOPStage[]; reference: { frame: string; cross_color: string; front_color: string; description: string } }
)

interface SolutionStage {
  id: string; status: 'performed' | 'skipped'; notation: string; move_count: number
  start_step: number; end_step: number; before_hash: string; after_hash: string
}

export interface BeginnerStage extends SolutionStage {
  title: string; goal: string; instruction: string; verified: true
}

export interface CFOPStage extends SolutionStage {
  kind: 'cross' | 'f2l' | 'oll' | 'pll' | 'auf'; slot: string | null
  case_id: string; reference_notation: string
  setup: string; algorithm: string; macro_ids: string[]
  protected_pairs: string[]; progress_after: Record<string, unknown>
  alternatives?: { id: string; notation: string; source: string; source_url: string; metrics: { htm: number; rotations: number }; verified: true; input_hash: string }[]
}

export interface HintSettings { mode: 'short' | 'cfop'; ranking: 'htm' | 'ergonomic'; allow_rotations: boolean }
export interface HintContinuation { start_state: CanonicalCubeState; candidate_id: string; consumed: number }
export interface HintPiece { kind: 'corner' | 'edge'; name: string; colors: string[]; slot_id: string; position: Vec3 }
export interface HintCandidate {
  id: string; input_hash: string; result_hash: string; goal: 'cross' | 'f2l' | 'oll' | 'pll' | 'auf' | 'solve'
  slot: string | null; title: string; source: string; notation: string; first_move: string
  metrics: { htm: number; rotations: number; comfort_score: number; metric: string; face_turns: Record<string, number>; preserved_slots: string[]; lost_slots: string[]; cross_preserved: boolean }
  pieces: HintPiece[]; highlight_ids: string[]; hints: { subtle: string; guided: string }
  verified: true; optimality: 'unproven'; macro_ids: string[]; ending_progress: Record<string, unknown>
  algorithm_id?: string; source_url?: string; catalog_version?: string
}
export interface CoachingReply {
  status: 'ready' | 'solved'; input_hash: string; mode: HintSettings['mode']; ranking: HintSettings['ranking']; allow_rotations: boolean
  progress: { cross: boolean; pairs: Record<string, boolean>; f2l: boolean; oll: boolean; pll: boolean; solved: boolean; auf: string | null }
  candidates: HintCandidate[]; recommended_id: string | null; evaluated_candidates: number; elapsed_ms: number
  comparison_scope: string; warnings: string[]
  ranking_policy: { version: string; base_htm: number; rotation_cost: number; face_penalties: Record<string, number>; preservation: string; units: string }
  personalization: { status: 'not_implemented'; reason: string }
  continuation?: HintContinuation
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isSnapshot(value: unknown): value is CubeSnapshot {
  // Check the protocol shape, not cube mathematics. Legality is the API's job.
  return record(value) && typeof value.engine_version === 'string' &&
    record(value.state) && value.state.schema_version === 1 &&
    ['cp', 'co', 'ep', 'eo'].every(key => Array.isArray(value.state && (value.state as Record<string, unknown>)[key])) &&
    typeof value.state.frame === 'string' && typeof value.facelets === 'string' &&
    typeof value.canonical_facelets === 'string' && typeof value.is_solved === 'boolean' &&
    typeof value.state_hash === 'string' && typeof value.position_hash === 'string' &&
    record(value.palette) && Object.values(value.palette).every(color => typeof color === 'string') &&
    Array.isArray(value.faces) && value.faces.every(face => record(face) && typeof face.face === 'string' && typeof face.center === 'string' && typeof face.stickers === 'string') &&
    Array.isArray(value.cubies) && value.cubies.length === 26 &&
    record(value.sequence) && typeof value.sequence.normalized === 'string' &&
    typeof value.sequence.inverse === 'string' && typeof value.sequence.htm === 'number' &&
    typeof value.sequence.rotations === 'number' && typeof value.sequence.face_turns === 'number' &&
    typeof value.sequence.metric === 'string'
}

export function isPlan(value: unknown): value is CubePlan {
  return isBoundedPlan(value, 128)
}

function isBoundedPlan(value: unknown, limit: number): value is CubePlan {
  const vector = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && Number.isFinite(n))
  const animation = (v: unknown) => record(v) && vector(v.axis) && typeof v.quarter_turns === 'number' && Array.isArray(v.affected) && v.affected.every(id => typeof id === 'string')
  return record(value) && typeof value.input_hash === 'string' && record(value.sequence) &&
    typeof value.sequence.normalized === 'string' && Array.isArray(value.steps) && value.steps.length <= limit &&
    value.steps.every(step => record(step) && typeof step.before_hash === 'string' &&
      typeof step.token === 'string' && typeof step.inverse === 'string' && typeof step.htm === 'number' &&
      typeof step.rotation === 'boolean' && animation(step.animation) && animation(step.inverse_animation) && isSnapshot(step.snapshot))
}

function isSolution(value: unknown): value is CubeSolution {
  return record(value) && (value.status === 'solved' || value.status === 'already_solved') &&
    typeof value.input_hash === 'string' && typeof value.result_hash === 'string' &&
    typeof value.notation === 'string' && typeof value.metric === 'string' &&
    Number.isInteger(value.move_count) && Number(value.move_count) >= 0 &&
    typeof value.elapsed_ms === 'number' && Number.isFinite(value.elapsed_ms) && value.elapsed_ms >= 0 &&
    value.optimality === 'unproven' && value.verified === true &&
    typeof value.label === 'string' && record(value.solver) && typeof value.solver.name === 'string' &&
    typeof value.solver.version === 'string' && record(value.search_limits) &&
    typeof value.search_limits.timeout_ms === 'number' &&
    (value.method === 'beginner'
      ? value.search_limits.max_plan_htm === 256 && isBoundedPlan(value.plan, 256) && isBeginner(value.stages)
      : isPlan(value.plan) && (value.method === 'cfop'
        ? isCFOP(value)
        : value.method === 'kociemba-two-phase' && value.stages === undefined && typeof value.search_limits.max_depth_htm === 'number'))
}

function isStage(stage: unknown): stage is Record<string, unknown> & SolutionStage {
  return record(stage) && ['id', 'notation', 'before_hash', 'after_hash'].every(key => typeof stage[key] === 'string') &&
    (stage.status === 'performed' || stage.status === 'skipped') &&
    ['move_count', 'start_step', 'end_step'].every(key => Number.isInteger(stage[key]) && Number(stage[key]) >= 0)
}

function isBeginner(stages: unknown): stages is BeginnerStage[] {
  return Array.isArray(stages) && stages.length === 8 && stages.every(stage =>
    isStage(stage) && stage.verified === true && stage.move_count <= 128 &&
    typeof stage.goal === 'string' && typeof stage.title === 'string' && !!stage.title.trim() &&
    typeof stage.instruction === 'string' && !!stage.instruction.trim())
}

function isCFOP(value: Record<string, unknown>): boolean {
  return record(value.reference) && typeof value.reference.frame === 'string' &&
    typeof value.reference.description === 'string' && Array.isArray(value.stages) && value.stages.length === 8 &&
    value.stages.every(stage => {
      if (!isStage(stage)) return false
      const validAlternatives = stage.alternatives === undefined || (
        Array.isArray(stage.alternatives) && stage.alternatives.length <= 4 && stage.alternatives.every(a =>
          record(a) && typeof a.id === 'string' && typeof a.notation === 'string' && typeof a.source === 'string' &&
          typeof a.source_url === 'string' && a.source_url.startsWith('https://') && a.verified === true &&
          a.input_hash === stage.before_hash && record(a.metrics) && Number.isInteger(a.metrics.htm) && Number(a.metrics.htm) >= 0 &&
          Number.isInteger(a.metrics.rotations) && Number(a.metrics.rotations) >= 0)
      )
      return ['case_id', 'reference_notation', 'setup', 'algorithm'].every(key => typeof stage[key] === 'string') &&
        ['cross', 'f2l', 'oll', 'pll', 'auf'].includes(String(stage.kind)) &&
        (stage.slot === null || typeof stage.slot === 'string') &&
        Array.isArray(stage.macro_ids) && stage.macro_ids.every(id => typeof id === 'string') &&
        Array.isArray(stage.protected_pairs) && stage.protected_pairs.every(id => typeof id === 'string') &&
        record(stage.progress_after) && validAlternatives
    })
}

async function request<T>(path: string, signal: AbortSignal, check: (data: unknown) => data is T, body?: unknown, timeoutMs = 5000): Promise<T> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal.addEventListener('abort', abort, { once: true })
  if (signal.aborted) controller.abort()
  const timeout = window.setTimeout(abort, timeoutMs)
  try {
    const response = await fetch(path, {
      signal: controller.signal,
      headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
    })
    const data: unknown = await response.json()
    if (!response.ok) {
      const detail = record(data) ? data.detail : undefined
      if (record(detail) && typeof detail.message === 'string') {
        throw new Error(`${detail.message}${typeof detail.code === 'string' ? ` (${detail.code})` : ''}`)
      }
      throw new Error(`Cube API rejected the request (HTTP ${response.status}).`)
    }
    if (!check(data)) throw new Error('The cube API returned an unexpected snapshot or transition plan.')
    return data
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Cube API request cancelled or timed out. The displayed state has not changed.', { cause: error })
    throw error
  } finally {
    window.clearTimeout(timeout)
    signal.removeEventListener('abort', abort)
  }
}

export const getCube = (signal: AbortSignal) => request('/api/cube', signal, isSnapshot)
export const applyCubeSequence = (state: CanonicalCubeState, sequence: string, signal: AbortSignal) => request('/api/cube/apply', signal, isSnapshot, { state, sequence })
export const importCubeFacelets = (facelets: string, signal: AbortSignal) => request('/api/cube/validate', signal, isSnapshot, { facelets })
export const planCubeSequence = (state: CanonicalCubeState, sequence: string, signal: AbortSignal) => request('/api/cube/plan', signal, isPlan, { state, sequence })
export const scrambleCube = (state: CanonicalCubeState, signal: AbortSignal) => request('/api/cube/scramble', signal, isPlan, { state })
// The backend's 30 s worker budget includes cold table generation. Leave time
// for local HTTP overhead; abort/reset still cancels adoption immediately.
function solver<M extends CubeSolution['method']>(path: string, method: M) {
  function check(value: unknown): value is Extract<CubeSolution, { method: M }> {
    if (!isSolution(value)) return false
    if (value.method !== method) throw new Error('The engine returned an inconsistent solution. No moves were applied.')
    return true
  }
  return (state: CanonicalCubeState, signal: AbortSignal) => request(path, signal, check, { state }, 35000)
}
export const solveCube = solver('/api/cube/solve', 'kociemba-two-phase')
export const solveCFOP = solver('/api/cube/cfop', 'cfop')
export const solveBeginner = solver('/api/cube/beginner', 'beginner')

function isCoaching(value: unknown): value is CoachingReply {
  const strings = (data: unknown) => Array.isArray(data) && data.every(item => typeof item === 'string')
  const finite = (data: unknown) => typeof data === 'number' && Number.isFinite(data) && data >= 0
  return record(value) && ['ready', 'solved'].includes(String(value.status)) && typeof value.input_hash === 'string' &&
    ['short', 'cfop'].includes(String(value.mode)) && ['htm', 'ergonomic'].includes(String(value.ranking)) && typeof value.allow_rotations === 'boolean' &&
    record(value.progress) && ['cross', 'f2l', 'oll', 'pll', 'solved'].every(key => typeof (value.progress as Record<string, unknown>)[key] === 'boolean') &&
    record(value.progress.pairs) && Object.values(value.progress.pairs).every(item => typeof item === 'boolean') &&
    finite(value.elapsed_ms) && finite(value.evaluated_candidates) && typeof value.comparison_scope === 'string' && strings(value.warnings) &&
    record(value.ranking_policy) && typeof value.ranking_policy.version === 'string' && finite(value.ranking_policy.rotation_cost) && record(value.ranking_policy.face_penalties) &&
    record(value.personalization) && value.personalization.status === 'not_implemented' && typeof value.personalization.reason === 'string' &&
    Array.isArray(value.candidates) && value.candidates.length <= 16 &&
    (value.recommended_id === null || typeof value.recommended_id === 'string') && value.candidates.every(c => record(c) &&
      ['id', 'input_hash', 'result_hash', 'title', 'source', 'notation', 'first_move'].every(key => typeof c[key] === 'string') &&
      ['cross', 'f2l', 'oll', 'pll', 'auf', 'solve'].includes(String(c.goal)) && (c.slot === null || typeof c.slot === 'string') &&
      c.verified === true && c.optimality === 'unproven' && record(c.hints) && typeof c.hints.subtle === 'string' && typeof c.hints.guided === 'string' &&
      record(c.metrics) && ['htm', 'rotations', 'comfort_score'].every(key => finite((c.metrics as Record<string, unknown>)[key])) &&
      typeof c.metrics.metric === 'string' && record(c.metrics.face_turns) && Object.values(c.metrics.face_turns).every(finite) &&
      strings(c.metrics.preserved_slots) && strings(c.metrics.lost_slots) && typeof c.metrics.cross_preserved === 'boolean' &&
      strings(c.highlight_ids) && strings(c.macro_ids) && record(c.ending_progress) &&
      Array.isArray(c.pieces) && c.pieces.every(p => record(p) && typeof p.name === 'string' && typeof p.slot_id === 'string' && strings(p.colors) && ['corner', 'edge'].includes(String(p.kind)) && Array.isArray(p.position) && p.position.length === 3)) &&
    (value.continuation === undefined || (record(value.continuation) && record(value.continuation.start_state) && value.continuation.start_state.schema_version === 1 && typeof value.continuation.start_state.frame === 'string' && typeof value.continuation.candidate_id === 'string' && Number.isInteger(value.continuation.consumed) && Number(value.continuation.consumed) >= 0 && Number(value.continuation.consumed) <= 128))
}

export const getCoaching = (state: CanonicalCubeState, settings: HintSettings, signal: AbortSignal, continuation?: HintContinuation) => request('/api/cube/next', signal, isCoaching, { state, ...settings, ...(continuation ? { continuation } : {}) }, 35000)

export interface AnalysisRecord { facelets: string; sequence: string; expected_end_hash?: string }
export interface AnalysisRequest extends AnalysisRecord { start: number; end: number; objective: 'fewest' | 'cfop' | 'training'; goal: 'auto' | 'position' | 'cross' | 'f2l' | 'oll' | 'pll' | 'solve' }
export interface ComparisonGoal { kind: string; slots: string[]; protected_slots: string[]; cross_required: boolean; target_position_hash: string | null; description: string }
export type MoveMetrics = Omit<HintCandidate['metrics'], 'preserved_slots' | 'lost_slots' | 'cross_preserved'>
export interface ComparisonBranch {
  id: string; notation: string; source: string; staged: boolean; metrics: MoveMetrics; end: CubeSnapshot; plan: CubePlan
  goal_verified: true; protected_slots: string[]; same_position: boolean; same_state: boolean; verified: true; optimality: 'unproven'
  difference?: { htm_saved: number; rotations_saved: number; comfort_points_saved: number }
}
export interface ComparisonReply {
  record: { initial_hash: string; final_hash: string; notation: string; actions: number; start: number; end: number }
  start: CubeSnapshot; goal: ComparisonGoal; objective: AnalysisRequest['objective']; actual: ComparisonBranch; alternatives: ComparisonBranch[]
  recommended_id: string | null; annotations: string[]; warnings: string[]; elapsed_ms: number; scope: string; training_policy: string
}
export interface PracticeReply { start_hash: string; end: CubeSnapshot; goal: ComparisonGoal; success: boolean; metrics: MoveMetrics; plan: CubePlan; protected_preserved: boolean }
function isComparison(value: unknown): value is ComparisonReply {
  const strings = (v: unknown) => Array.isArray(v) && v.every(s => typeof s === 'string')
  const branch = (v: unknown) => record(v) && ['id', 'notation', 'source'].every(k => typeof v[k] === 'string') &&
    typeof v.staged === 'boolean' && isSnapshot(v.end) && isPlan(v.plan) && v.goal_verified === true && v.verified === true && v.optimality === 'unproven' &&
    typeof v.same_position === 'boolean' && typeof v.same_state === 'boolean' && strings(v.protected_slots) && record(v.metrics) &&
    ['htm', 'rotations', 'comfort_score'].every(k => typeof (v.metrics as Record<string, unknown>)[k] === 'number' && Number.isFinite((v.metrics as Record<string, unknown>)[k]))
  const valid = record(value) && isSnapshot(value.start) && record(value.record) && ['start', 'end', 'actions'].every(k => Number.isInteger((value.record as Record<string, unknown>)[k])) &&
    record(value.goal) && typeof value.goal.description === 'string' && typeof value.goal.kind === 'string' && strings(value.goal.slots) && strings(value.goal.protected_slots) &&
    ['fewest', 'cfop', 'training'].includes(String(value.objective)) && branch(value.actual) && Array.isArray(value.alternatives) && value.alternatives.length <= 6 && value.alternatives.every(branch) &&
    strings(value.annotations) && strings(value.warnings) && typeof value.scope === 'string' && typeof value.training_policy === 'string' &&
    (value.recommended_id === null || value.alternatives.some(c => record(c) && c.id === value.recommended_id))
  if (!valid) return false
  const reply = value as unknown as ComparisonReply
  return [reply.actual, ...reply.alternatives].every(c => {
    let hash = reply.start.state_hash
    if (c.plan.input_hash !== hash || c.plan.sequence.normalized !== c.notation) return false
    for (const step of c.plan.steps) { if (step.before_hash !== hash) return false; hash = step.snapshot.state_hash }
    return hash === c.end.state_hash && c.metrics.htm === c.plan.steps.reduce((n, s) => n + s.htm, 0) && c.metrics.rotations === c.plan.steps.filter(s => s.rotation).length
  })
}
export const compareSegment = (input: AnalysisRequest, signal: AbortSignal) => request('/api/cube/analysis', signal, isComparison, input, 35000)
export const checkPractice = (input: AnalysisRequest, attempt: string, signal: AbortSignal) => request('/api/cube/analysis/practice', signal,
  (v): v is PracticeReply => record(v) && typeof v.start_hash === 'string' && isSnapshot(v.end) && isPlan(v.plan) && typeof v.success === 'boolean' && typeof v.protected_preserved === 'boolean' && record(v.metrics) && record(v.goal), { ...input, attempt }, 10000)

export interface TimedMove { token: string; at_ms: number; ack_ms: number; before_hash: string; after_hash: string }
export interface TimedRecording {
  schema_version: 1; source: 'manual-virtual'; clock_source: 'performance.now'; clock_id: string; started_mono_ms: number
  initial_state: CanonicalCubeState; events: TimedMove[]; pauses: { start_ms: number; end_ms: number }[]
  elapsed_ms: number; inspection_ms: number; status: 'complete' | 'stopped' | 'interrupted'; timing_integrity: 'valid' | 'uncertain'
  integrity_notes: string[]; expected_end_hash: string
}
export interface TimedStage {
  id: string; label: string; goals: string[]; start: number; end: number; start_hash: string; end_hash: string
  start_ms: number | null; end_ms: number | null; duration_ms: number | null; active_ms: number | null
  htm: number; rotations: number; notation: string; ambiguous: boolean; attribution: string
  efficiency: { actual_htm: number; simplified_htm: number; removable_adjacent_htm: number; simplified_notation: string; exact_endpoint_verified: boolean; cross_min_htm: number | null }
}
export interface TimedAnalytics {
  schema_version: 1; analytics_version: string; source: string; status: TimedRecording['status']; timing_available: boolean
  initial: CubeSnapshot; final: CubeSnapshot; sequence: string; events: (TimedMove & { htm: number; rotation: boolean })[]
  summary: { elapsed_ms: number | null; observed_elapsed_ms: number; active_ms: number | null; unclassified_ms: number | null; explicit_pause_ms: number | null; htm: number; rotations: number; tps: number | null; active_tps: number | null; moving_tps: null; input_gap_ms: number | null; inspection_ms: number | null; inspection_overrun: boolean | null; simplified_htm: number; metric: string }
  stages: TimedStage[]; milestones: { id: string; kind: string; index: number | null; at_ms: number | null; status: string; group_id: string | null }[]
  predicate_events: { id: string; index: number; attained: boolean; at_ms: number | null }[]
  checkpoints: { index: number; at_ms: number | null; state: CanonicalCubeState; state_hash: string; progress: CoachingReply['progress'] }[]
  input_gaps: { start_ms: number; end_ms: number; duration_ms: number; kind: string }[] | null; pauses: { start_ms: number; end_ms: number }[]
  tps_series: { start_ms: number; end_ms: number; htm: number; tps: number }[]; notes: string[]
}
function isTimedAnalytics(v: unknown): v is TimedAnalytics {
  const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0
  const nullable = (n: unknown) => n === null || finite(n)
  const strings = (a: unknown) => Array.isArray(a) && a.every(s => typeof s === 'string')
  if (!(record(v) && v.schema_version === 1 && typeof v.analytics_version === 'string' && v.source === 'manual-virtual' &&
    ['complete', 'stopped', 'interrupted'].includes(String(v.status)) && typeof v.timing_available === 'boolean' &&
    isSnapshot(v.initial) && isSnapshot(v.final) && typeof v.sequence === 'string' && record(v.summary) &&
    ['elapsed_ms', 'active_ms', 'unclassified_ms', 'explicit_pause_ms', 'tps', 'active_tps', 'input_gap_ms', 'inspection_ms'].every(k => nullable((v.summary as Record<string, unknown>)[k])) &&
    ['htm', 'rotations', 'simplified_htm'].every(k => finite((v.summary as Record<string, unknown>)[k])) && v.summary.moving_tps === null && (v.summary.inspection_overrun === null || typeof v.summary.inspection_overrun === 'boolean') &&
    Array.isArray(v.events) && v.events.length <= 1024 && v.events.every(e => record(e) && typeof e.token === 'string' && finite(e.at_ms) && finite(e.ack_ms) && finite(e.htm) && typeof e.rotation === 'boolean' && typeof e.before_hash === 'string' && typeof e.after_hash === 'string') &&
    Array.isArray(v.checkpoints) && v.checkpoints.length === v.events.length + 1 && v.checkpoints.every(c => record(c) && record(c.state) && c.state.schema_version === 1 && typeof c.state_hash === 'string' && Number.isInteger(c.index) && nullable(c.at_ms)) &&
    Array.isArray(v.stages) && v.stages.every(s => record(s) && typeof s.id === 'string' && typeof s.label === 'string' && Number.isInteger(s.start) && Number.isInteger(s.end) && finite(s.htm) && finite(s.rotations) && nullable(s.duration_ms) && nullable(s.active_ms) && typeof s.ambiguous === 'boolean' && record(s.efficiency) && finite(s.efficiency.removable_adjacent_htm) && nullable(s.efficiency.cross_min_htm)) &&
    Array.isArray(v.milestones) && v.milestones.every(m => record(m) && typeof m.id === 'string' && typeof m.status === 'string' && nullable(m.index)) &&
    Array.isArray(v.predicate_events) && v.predicate_events.every(e => record(e) && typeof e.id === 'string' && Number.isInteger(e.index) && typeof e.attained === 'boolean' && nullable(e.at_ms)) &&
    Array.isArray(v.tps_series) && v.tps_series.length <= 600 && v.tps_series.every(b => record(b) && finite(b.start_ms) && finite(b.end_ms) && finite(b.htm) && finite(b.tps)) &&
    Array.isArray(v.pauses) && (v.input_gaps === null || (Array.isArray(v.input_gaps) && v.input_gaps.every(g => record(g) && finite(g.start_ms) && finite(g.end_ms) && finite(g.duration_ms) && typeof g.kind === 'string'))) && strings(v.notes))) return false
  const data = v as unknown as TimedAnalytics
  let hash = data.initial.state_hash
  if (data.checkpoints[0].state_hash !== hash || data.sequence !== data.events.map(e => e.token).join(' ')) return false
  for (const [i, e] of data.events.entries()) {
    if (e.before_hash !== hash || data.checkpoints[i + 1].state_hash !== e.after_hash || data.checkpoints[i + 1].index !== i + 1) return false
    hash = e.after_hash
  }
  return hash === data.final.state_hash && data.summary.htm === data.events.reduce((n, e) => n + e.htm, 0) && data.summary.rotations === data.events.filter(e => e.rotation).length &&
    data.stages.every(s => s.start >= 0 && s.end > s.start && s.end <= data.events.length && s.start_hash === data.checkpoints[s.start].state_hash && s.end_hash === data.checkpoints[s.end].state_hash)
}
export const analyzeTimedRecording = (input: TimedRecording, signal: AbortSignal) => request('/api/cube/recordings/analyze', signal, isTimedAnalytics, input, 15000)

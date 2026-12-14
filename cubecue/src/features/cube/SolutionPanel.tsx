import { useState } from 'react'
import { ChevronFirst, ChevronLeft, ChevronRight, Layers, LoaderCircle, Pause, Play, ShieldCheck, Sparkles } from 'lucide-react'
import type { CubeController, ExplorerState, SolveApproach } from './CubeController'
import type { CFOPStage } from '../../api/cube'

const methods = {
  short: {
    label: 'Short',
    description: 'Find a short solution with two-phase search, checked against your exact cube state.',
    loading: 'Searching locally. The first solve also builds cached tables.',
    limits: 'Verified to solve this state. This search does not prove a global minimum or a distance from optimum.',
  },
  beginner: {
    label: 'Beginner',
    description: 'Solve one layer at a time, starting with the white cross. See what to look for after each stage.',
    loading: 'Planning and checking each layer locally.',
    limits: 'Each stage keeps the previous goals intact at its end. Individual turns can temporarily disturb solved pieces. This method can take more moves than a short solution.',
  },
  cfop: {
    label: 'CFOP',
    description: 'Cross. Four pairs. OLL. PLL. A verified plan with a purpose for every step.',
    loading: 'Computing CFOP locally, including each pair and final alignment.',
    limits: 'Each stage and its protected goals were verified with the cube engine. This is a strict CFOP plan. Global move count and human execution speed can vary.',
  },
}

function title(stage: CFOPStage) {
  return stage.kind === 'f2l' ? `F2L ${stage.slot}` : stage.kind === 'cross' ? 'Cross' : stage.kind.toUpperCase()
}

export function SolutionPanel({ view }: { view: ExplorerState & { controller: CubeController } }) {
  const { active, loading, planning, pending, cursor, paused, playing, solving, solution, solutionStart, controller } = view
  const [approach, setApproach] = useState<SolveApproach>('short')
  const working = !!active || planning || pending > 0
  const blocked = loading || working || solving
  const position = solutionStart === undefined ? 0 : cursor - solutionStart
  const inSolution = !!solution && solutionStart !== undefined && position >= 0 && position <= solution.plan.steps.length
  const displayed = solution && (solution.method === 'kociemba-two-phase' ? 'short' : solution.method)
  const staged = solution && solution.method !== 'kociemba-two-phase'
  const nextTurn = inSolution && solution.plan.steps[position]?.token
  const tokens = solution && <ol className="solution-tokens" aria-label="Computed solution">{solution.plan.steps.map((step, index) => <li key={index} className={inSolution && index < position ? 'applied' : ''} aria-current={inSolution && index === position - 1 ? 'step' : undefined}><span>{step.token}</span><small>{index + 1}</small></li>)}</ol>
  return <section className="panel solution-panel" aria-labelledby="solution-title" aria-busy={solving}>
    <div className="solution-heading">
      <div>
        <p className="eyebrow">A PATH TO SOLVED</p><h2 id="solution-title">Find a solution.</h2>
        <p>{methods[approach].description}</p>
        <div className="solution-approach" role="group" aria-label="Solving approach">
          <button aria-pressed={approach === 'short'} disabled={solving} onClick={() => setApproach('short')}>Short solution</button>
          <button aria-pressed={approach === 'beginner'} disabled={solving} onClick={() => setApproach('beginner')}>Beginner</button>
          <button aria-pressed={approach === 'cfop'} disabled={solving} onClick={() => setApproach('cfop')}><Layers size={13} aria-hidden="true" />CFOP</button>
        </div>
      </div>
      <button className="primary-button" disabled={!solving && (blocked || (playing && !paused))}
        onClick={solving ? controller.cancelSolve : () => void controller.solve(approach)}>
        {solving ? <LoaderCircle className="solver-spinner" size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
        {solving ? 'Cancel solve' : 'Solve cube'}
      </button>
    </div>
    {solving && <div className="solution-loading" role="status">{methods[approach].loading} Search can take up to 30 seconds. Cancelling discards the result immediately. The local search may still be finishing.</div>}
    {solution && displayed ? <>
      <div className="solution-metadata" role="status"><span className="solution-verified"><ShieldCheck size={14} aria-hidden="true" />Engine verified</span><span>{methods[displayed].label} solution · optimality unproven</span><span>{solution.move_count} HTM</span><span>{(solution.elapsed_ms / 1000).toFixed(3)} s computation</span></div>
      {displayed !== approach && <p className="solution-note">Showing the previous {displayed === 'cfop' ? 'CFOP' : displayed} solution. Choose Solve cube to compute the selected approach.</p>}
      {staged && <>
        {!inSolution ? <p className="cfop-reference">Return to the solution start and match its grip before following this plan.</p>
          : solution.method === 'beginner' ? <p className="cfop-reference">Keep your current grip. The moves already account for it. Play a stage to jump to its start and watch it through. A skip means the goal is already met there. Each face turn counts as one move (HTM), even a half turn.</p>
          : <p className="cfop-reference">White cross down · green front. All playback moves are translated to your current grip.</p>}
        <ol className="cfop-stages" aria-label={methods[displayed].label + ' stages'}>{solution.stages.map((stage, index) => {
          const cfopStage = solution.method === 'cfop' ? solution.stages[index] : undefined
          const beginnerStage = solution.method === 'beginner' ? solution.stages[index] : undefined
          const heading = cfopStage ? title(cfopStage) : beginnerStage?.title
          const current = inSolution && position >= stage.start_step && position < stage.end_step
          const done = inSolution && position >= stage.end_step
          return <li key={stage.id} aria-current={current ? 'step' : undefined} className={done ? 'completed' : ''}>
            <div className="cfop-stage-heading"><span className="cfop-stage-dot" aria-hidden="true">{done ? '✓' : index + 1}</span><h3>{heading}</h3>{cfopStage && <span className="cfop-case">{cfopStage.case_id}</span>}<span className="cfop-stage-count">{stage.move_count} HTM</span><button className="cfop-stage-play" aria-label={`Play ${heading} stage`} disabled={blocked || stage.status === 'skipped'} onClick={() => controller.playStage(stage.id)}><Play size={13} aria-hidden="true" /></button></div>
            {beginnerStage && stage.status !== 'skipped' && <p className="beginner-instruction">{beginnerStage.instruction}</p>}
            <p className="cfop-stage-notation">{stage.notation || 'Skipped · goal already satisfied at this boundary.'}</p>
            {!!cfopStage?.alternatives?.length && <details className="cfop-stage-alternatives"><summary>{cfopStage.alternatives.length} verified algorithm choices</summary><p>Each starts at this stage’s original state. Different endpoints can change later stages; use Next Best Move on that state to apply a different choice.</p><ol>{cfopStage.alternatives.map(a => <li key={a.id}><code>{a.notation}</code><span>{a.metrics.htm} HTM · {a.metrics.rotations} rotations · <a href={a.source_url} target="_blank" rel="noreferrer">{a.source}</a></span></li>)}</ol></details>}
            {cfopStage?.kind === 'f2l' && cfopStage.protected_pairs.length > 0 && stage.status !== 'skipped' && <small className="cfop-protected">Protects {cfopStage.protected_pairs.join(', ')} at insertion boundaries.</small>}
          </li>
        })}</ol>
        {solution.method === 'cfop' && <p className="solution-note">Pair order is chosen from the current state. Cross and completed pairs are protected at insertion boundaries; individual turns can temporarily disturb them. Full OLL (57) and PLL (21) recognition includes skips and U setups; final AUF is separate.</p>}
      </>}
      {solution.plan.steps.length ? <>
        {staged ? <details className="cfop-full-sequence"><summary>Full move sequence · {solution.plan.steps.length} actions</summary>{tokens}</details> : tokens}
        {solution.method === 'beginner' && <>
          <p className="beginner-next">U up · D down · R right · L left · F front · B back. Look straight at that face. A letter means a clockwise quarter turn, a prime (′) reverses it and 2 means a half turn.</p>
          {nextTurn && !blocked && <p className="beginner-next">Next turn <strong>{nextTurn}</strong></p>}
        </>}
        <div className="solution-playback"><div className="playback-buttons"><button aria-label="Go to solution start" disabled={blocked} onClick={controller.solutionStart}><ChevronFirst size={17} /></button><button aria-label="Previous solution move" disabled={blocked || !inSolution || position === 0} onClick={controller.back}><ChevronLeft size={18} /></button><button className="play-toggle" aria-label={playing && !paused ? 'Pause solution' : 'Play solution'} disabled={loading || solving || (!!active && !playing) || planning || pending > 0} onClick={playing && !paused ? controller.pause : controller.playSolution}>{playing && !paused ? <Pause size={17} /> : <Play size={17} />}</button><button aria-label="Next solution move" disabled={blocked || !inSolution || position === solution.plan.steps.length} onClick={controller.forward}><ChevronRight size={18} /></button></div><span role="status">{inSolution ? `Solution step ${position} of ${solution.plan.steps.length}${position === solution.plan.steps.length ? ' · Solved' : ''}` : 'Return to the solution start to practice this state.'}</span></div>
      </> : <p className="solution-empty">{active
        ? 'Wait for this turn to finish.'
        : inSolution ? 'This cube is already solved. No face turns are needed.'
          : 'The selected solution started on a solved cube. Choose Solve cube to check this earlier position.'}</p>}
      <p className="solution-note">{methods[displayed].limits} <span>Metric: {solution.metric} · {solution.solver.name} {solution.solver.version}</span></p>
    </> : !solving && <p className="solution-note">Solve displays a plan before making any moves. Step through it or play it at your chosen speed.{approach === 'cfop' && ' CFOP uses a fixed white cross, protects completed pairs, and recognizes the full last-layer case sets.'}</p>}
  </section>
}

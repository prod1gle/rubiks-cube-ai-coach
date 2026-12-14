# Implementation roadmap

## Current master roadmap — December 10, 2026

The 24 IDs in `CODEX_MASTER_PROMPT.md` supersede the historical numbering below. Current acceptance lives in [the execution ledger](EXECUTION_LEDGER.md); old delivery reports establish reuse candidates, not new gate approval. The [audit](REPOSITORY_AUDIT.md) reconciles implementation and gaps. No wholesale rewrite is authorized.

The ledger records acceptance of P1-M01 through P1-M03, P2-M04, P2-M05a manual fallback, P2-M05b detected capture with perspective correction and temporal stability, P2-M05c explicit camera selection/source-safe recovery, and P2-M06a selective rescan correction retention. M06a is independently reviewed, tested and merged to GitHub main; the user's local test checkout is deliberately unchanged until its manual run ends. This software slice depends on accepted capture contracts and does not close the camera gate. Parent P2-M05 remains blocked on real-camera/device and accuracy evidence; parent P2-M06 physical orientation/novice acceptance and the remaining roadmap/release gates remain open.

M06b explicit input-grid orientation repair, holding/suspect guidance and validated net is independently reviewed, fully tested and merged through PR2; its main CI passed. M06c opt-in saved-color resume is independently reviewed, fully tested and merged through PR3. Remaining planned M06 software gaps from the audit are implemented with exact revision evidence in the ledger. Neither slice substitutes for physical accuracy, orientation, real-browser/assistive or novice evidence: parent M05 remains BLOCKED and parent M06 IN_PROGRESS. The user's original manual-test checkout remains deliberately unchanged until its current run ends.

P2-M07a is verified through [PR #4](https://github.com/prod1gle/rubiks-cube-ai-coach/pull/4). Cube Explorer offers a beginner layer-by-layer solve for validated states alongside Short and CFOP. Parent M07 remains in progress. M07b will check cross-method goals, limits, performance and recovery. The [manual checklist](UX_USER_JOURNEYS.md#manual-test-checklist) retains M05 and M06 evidence and adds a physical beginner walkthrough.

Every milestone requires specialist discovery/implementation, independent Reviewer 1, rework, separate maintainer review, regression and integrated evidence. Assignment records include exact base and candidate content hashes when commits are unavailable. Preserve old reports and review iterations.

| ID | Outcome / acceptance emphasis | Implementation dependencies |
| --- | --- | --- |
| P1-M01 | Comprehensive audit, actual baseline, old-to-new mapping | Repository access |
| P1-M02 | Actual architecture, shared state/event/solution/storage contracts and compatibility tests | M01 |
| P1-M03 | Reproducible setup/build/checks, deterministic tests and CI | M02 |
| P2-M04 | Engine invariants, independent vectors, thousands of seeded states | M02, M03 |
| P2-M05 | Confidence-aware calibrated capture, recovery, measured supported conditions | M04 |
| P2-M06 | Guided six-face orientation, manual editing, selective correction | M04, capture contract from M05 |
| P2-M07 | Verified short/beginner/CFOP strategy flows, bounded errors and stale results | M04, validated state-input contract |
| P3-M08 | Renderer-state consistency, interruption, fallback, controls | M04, M07 |
| P3-M09 | Physical step guidance, honest confirmation and mistake recovery | M06, M07, M08 |
| P3-M10 | Complete curriculum, valid exercises, persistent mastery | M04, M08, relevant M09 guidance |
| P4-M11 | CFOP coverage/recognition, verified protected alternatives | M04, M07, M08, relevant teaching contracts |
| P4-M12 | Import/capture, provenance, ambiguity and exact reconstruction | M04, M08, event contract |
| P4-M13 | Traceable metrics, timing/phase uncertainty, replay | M11, M12 |
| P4-M14 | Evidence-ranked coaching, verified alternatives, drill follow-up | M13, teaching and practice contracts |
| P5-M15 | Offline timer, sessions, penalties, averages, persistence | M02, M03, storage contract |
| P5-M16 | Verified library, case coverage, recognition/execution and scheduling | M04, M11, storage contract |
| P5-M17 | Valid adaptable timed plans, completion and feedback | M14, M15, M16 |
| P5-M18 | Historical statistics/goals, filters, accessible data lifecycle | M13, M15, M16, M17 |
| P6-M19 | Cohesive design/navigation, connected controls and recovery | Integrated core workflows |
| P6-M20 | Skippable onboarding, preferences, real home/resume state | M19, storage contract |
| P6-M21 | Keyboard/assistive technology, noncolor, responsive device matrix | M19, M20 |
| P7-M22 | Reliability/security/privacy, recovery and measured budgets | All integrated core features |
| P7-M23 | Actual-app journeys, adversarial and human/device task evidence | M22 |
| P8-M24 | Reproducible exact artifact, documentation, independent release review | Required core gates, M23 |

Work proceeds in phase order by default. The dependencies above refine phase minimums: unavailable real-camera measurements must not prevent independent manual solver, timer or contract work. Such work receives its own reviewed submilestone; its parent and downstream acceptance remain open until their full prerequisites pass. A human/hardware release gate is separate from an implementation dependency and is never silently waived. User studies, scan accuracy, assistive technology, device performance and supported release packaging require actual evidence.

Existing equivalent documents remain canonical: `ARCHITECTURE.md`, `ROADMAP.md`, `TECHNICAL_DECISIONS.md`, `RISKS.md`, and `ACCEPTANCE_TESTS.md`. New audit/testing/command/journey/release docs link to these rather than copying their detailed conventions. Maintainer alone writes this roadmap's integration status and the ledger.

## Historical roadmap and checkpoint evidence

The following dated statements describe earlier checkpoints; they are retained for traceability and may be superseded by the audit and current source.

Status: M0 and user-requested checkpoints M1A–M1C / M2A–M2D plus the user-requested milestone 3 manual timer/analysis are complete. The virtual Explorer has verified short/CFOP solving and exact-state Next Best Move with coded ergonomics, optional rotations, hints and playback. Persistent multi-solve events, physical capture, personalization, general public extended notation, and remaining broader M1–M9 gates are pending. Manual virtual timing is available; permanent history and physical measurements are separate. Fixed-white coaching does not complete color-neutral M4; unproven short solutions do not complete M3 optimality search. See the root README and milestone reports for current behavior.

## Delivery sequence

| Milestone | Outcome | Dependencies | Relative effort / uncertainty |
| --- | --- | --- | --- |
| M0 | Inspect repository and agree on documented architecture and gates | None | Completed documentation baseline |
| M1A | React/Tailwind layout, local FastAPI health/CORS, managed tooling and scaffold tests | M0 | Implemented checkpoint; full M1 remains pending |
| M1B | Canonical cube engine, legal reachability, notation/HTM, stateless API and 2D inspector | M1A | Implemented checkpoint; see cube conventions and delivery report |
| M1C | Interactive Three/Fiber cube, safe animations, controls, local undo/redo and playback | M1B | Implemented; full timer/capture/history remains future work |
| M1 | Trustworthy cube-state foundation and minimal local harness | M0 | Medium; correctness-sensitive |
| M2 | Interactive 3D cube, timing, logging, persistent replay | M1 | Medium |
| M2A | User-requested checkpoint: bounded full-cube solver, engine verification, preview and solution playback | M1C | Implemented; exact proofs, Next Best Move, CFOP remain future work |
| M2B | User-requested checkpoint: fixed-white Cross, general protected F2L, 57 OLL, 21 PLL, AUF and stage playback | M1C / M2A | Implemented; color neutrality and CFOP Next Best Move remain future work |
| M2C | User-requested checkpoint: exact-state Next Best Move, three hint levels, protected pair alternatives, coded ergonomics and optional rotations | M2B | Implemented; personalization awaits real practice data |
| M2D | User-requested checkpoint: exact segment comparison, synchronized replay, explanations and original-case practice | M2C | Implemented for complete known untimed records |
| User 3 | Manual virtual timer, monotonic recording, deterministic state-based analysis and retrospective handoff | M2D | Implemented; durable history/physical timing remain pending |
| M3 | Verified short-solution solver and minimum-move Next Best Move | M1–M2 | Medium–large; exact-search latency uncertain |
| M4 | Genuine CFOP and CFOP Next Best Move | M1–M3 | Large; F2L coverage is the main risk |
| M5 | Stage review, alternatives, parallel replay, case practice | M2–M4 | Large |
| M6 | History, progress analytics, algorithm trainer | M2, M4; M5 for linked practice | Medium |
| M7 | Guided physical cube scan with local OpenCV | M1–M2 | Medium–large; lighting and orientation uncertainty |
| M8 | Restricted visible-turn tracking and explicit recovery | M7; M5–M6 for gap-safe integration | Research-heavy; no universal tracking promise |
| M9 | Optional validated-fact AI explanations and release hardening | M3–M8 for integrated release | Medium; optional AI is independently deferrable |

Deliver a usable virtual coach through M6 before relying on continuous physical tracking. Scanning is valuable even if M8 cannot support fast unconstrained solves. Gates are binary for their stated scope; an experimental feature does not make an unfinished full-feature gate pass.

## M0 — Planning deliverables

Inspect all existing files and repository status; preserve the scaffold; document module ownership, state/metric contracts, delivery dependencies, acceptance tests, and risks. Finish with a proposed first milestone. No source, configuration, generated artifacts, installed packages, or application tests are introduced.

Exit: documentation links resolve and content accurately distinguishes current files from proposed files. See [M0 tests](ACCEPTANCE_TESTS.md#m0--documentation-only).

## M1A — Application scaffolding checkpoint

Implemented the React/TypeScript/Vite/Tailwind application shell, six distinct navigation destinations, explicit planned-feature pages, and a real backend health/retry panel. Added a FastAPI application factory, `/health` and `/api/health`, explicit local development CORS, uv-managed Python 3.12 environment, pytest/Ruff, and npm/uv lockfiles. The root README contains macOS installation, development, build, lint, and test commands. Existing hosting metadata is unchanged. No cube engine, timing, storage, solver, camera, or analytics has been implemented.

This checkpoint does not satisfy the full M1 state-inspector or cube-conformance gates. See [M1A acceptance](ACCEPTANCE_TESTS.md#m1a--application-scaffolding).

## M1B — Mathematically correct state engine checkpoint

Implemented a single immutable Python engine, documented geometry/indexing and cubie/frame conventions, all 18 face-turn variants, all 9 x/y/z variants, full-input parsing, inverse sequences, executed HTM, serialization/hashes, and necessary/sufficient ordinary-3×3 reachability validation. Added stateless validation/apply/sequence API endpoints and a 2D inspector that exclusively renders backend snapshots. Independent fixtures come from pinned cubejs, including arbitrary legal-coordinate cases and mixed grip rotations. See [M1B acceptance](ACCEPTANCE_TESTS.md#m1b--canonical-cube-state-engine) and [the delivery report](MILESTONE_1B.md).

This checkpoint stops before persistent sessions, event logs/WebSockets, stage predicates, solvers, timing, and 3D interaction. Wide/slice notation is explicitly rejected pending its separate implementation; full M1 acceptance is not claimed.

## M1 — Trustworthy cube-state foundation

Build the smallest reliable vertical slice:

1. Select supported Node/Python versions; establish React/TypeScript/Vite and FastAPI tooling, lockfiles, local start instructions, and a meaningful CI/check entry point. Record solver/oracle license compatibility and package viability. Preserve existing hosting metadata unless a later task needs changes.
2. Freeze canonical cubie indices, facelet diagrams, frame conventions, schema/hash format, parser grammar, and HTM version. Create independent golden fixtures before solver adapters.
3. Implement pure state transforms, rotations, required wide/slice compatibility, inversion, legal-state validation, solved/stage predicates, import/export, and verified-sequence evaluation.
4. Establish idempotent commands, session revisions, ordered events, initial-state storage, minimal SQLite migration, and exact replay/checkpoint validation.
5. Expose health, state validation, commands, and event stream. Provide a minimal accessible notation/state inspector, including useful invalid-state and disconnect handling.

Exit: [M1 acceptance tests](ACCEPTANCE_TESTS.md#m1--cube-state-foundation) pass on a documented reference environment from a clean checkout. Deliver a working state foundation, not solver/camera/UI placeholders. A professional 3D experience is M2. License uncertainty can block a particular solver choice without blocking pure engine work; settle adapter selection before M3 integration.

## M2 — Virtual solve capture and 3D cube

Implement the acknowledged-snapshot 3D renderer, keyboard/touch notation controls, camera orbit, move queue, rewind/step/reset, explicit input focus rules, dark responsive layout, and a 2D/text fallback. Add timer state machine (idle/inspection/ready/running/stopped, plus explicit practice pause), original move events, HTM/TPS, inactivity intervals, solve completion, persistent history basics, and replay after restart.

Keep move state/timing independent of animation speed. Treat imported or untimed logs as untimed. Target p95 local command acknowledgement under 50 ms with no solver load and under 100 ms with a background job on the documented reference laptop. These are targets to measure. No physical move metrics without a physical capture source.

Exit: [M2 gate](ACCEPTANCE_TESTS.md#m2--interactive-cube-and-capture), including browser interaction, ordering, persistence, timing, accessibility, and responsive layouts.

## M3 — Short solutions and bounded optimality

Integrate the selected established two-phase solver behind a contract, including cold start/table caching and native/fallback compatibility. Verify all candidates with the authority. Add budgeted exact HTM search for tractable cases, proof metadata, cancellation, and honest failure states. Bind minimum-move Next Best Move to the requested state revision and prefix predictions.

Initial targets: a verified candidate within 5 seconds warm for at least 95% of a fixed 200-state random-legal corpus on reference hardware; cancellation acknowledged within 250 ms and worker terminated within 1 second. Document cold-start latency separately. Measure a practical exact-search depth/time envelope; do not promise full-depth interactive optimal solving. If a target fails, report it and optimize or revise scope before calling the milestone complete.

Exit: [M3 gate](ACCEPTANCE_TESTS.md#m3--minimum-move-solver-and-next-best-move), including independently known small-depth optima and invalid solver output injection.

## M4 — Genuine CFOP

Build exact/budgeted Cross planning, a pair-aware F2L planner with slot preservation, and OLL/PLL case recognition, setups, algorithms, and AUF. Build the catalog manifest with original fixtures/provenance and verified variants. Support skips and tested cross-color frames. Expose full CFOP plans and next-stage/pair recommendations from arbitrary valid states. Surface verified partial plans/timeouts clearly.

Develop F2L in two internal steps: a documented restricted trainer slice, then general legal configurations, pair orders, and extraction cases. The restricted slice is not full CFOP acceptance. Do not use two-phase fallback under a CFOP label. Target a verified full CFOP plan within 10 seconds warm for at least 95% of the 200-state release corpus, with every state producing either a valid plan or an explicit bounded failure; tune after profiling.

Exit: [M4 gate](ACCEPTANCE_TESTS.md#m4--genuine-cfop), including complete OLL/PLL class coverage, a published F2L coverage matrix, preservation checks, and independent algorithm case fixtures.

## M5 — What Could I Have Done Instead?

Implement deterministic stage classification with editable annotations; exact boundary reconstruction; goal-specific alternative generation; cost/preservation/outcome comparison; linked scrubbers and independent replay branches; deterministic explanations; and practice from a saved state. Support same-endpoint and same-stage-goal comparisons explicitly. Unknown history disables affected comparisons. Saved alternative plans are versioned and never replace the original solve.

Exit: [M5 gate](ACCEPTANCE_TESTS.md#m5--counterfactual-review-and-practice), including a deliberately divergent alternative endpoint and correct continuation analysis.

## M6 — History, analytics, and trainer

Add search/filter/export/import, versioned analytics, Ao5/Ao12/result status handling, transparent eligibility filters, stage/pause trends, and case accuracy. Trainer supports verified setup, random AUF, recognition/execute modes, repeat case, and scheduling from actual attempts. Different valid algorithms are accepted by goal state rather than token equality. Provide clear empty states and no seeded performance history.

Exit: [M6 gate](ACCEPTANCE_TESTS.md#m6--history-analytics-and-algorithm-trainer), including deterministic analytics fixtures and data round trips.

## M7 — Guided webcam scanning

Implement permission/device flows, local frame transport, calibration, stable face capture, six-face orientation guidance, editable preview, full legality validation, and explicit user confirmation. Include rescan into a new state checkpoint without inventing a move path. Establish an initial measured envelope of supported cube types, backgrounds, lighting, resolution, and camera orientation.

Exit: [M7 gate](ACCEPTANCE_TESTS.md#m7--guided-webcam-scan), with real annotated scans and honest failure handling. No move tracking accuracy claim is included in this milestone.

## M8 — Observable-turn tracking and recovery

Collect/annotate consented real recordings, split by session/cube/user for held-out evaluation, implement temporal transition hypotheses and conservative abstention, and integrate continuity gaps, clock uncertainty, and resynchronization. Publish precision, recall, abstention, false-commit counts, and timing error across the operating envelope. Calibrate numerical probabilities or label scores as heuristic.

The release gate prioritizes avoiding false committed moves over accepting every turn. Unconstrained high-TPS tracking may remain unavailable. If real data does not meet the stated gate, keep tracking explicitly experimental/off by default and retain scanning/manual/virtual workflows; do not claim M8 complete. Additional cameras or a smart-cube integration are possible future projects, not hidden requirements for this plan.

Exit: [M8 gate](ACCEPTANCE_TESTS.md#m8--physical-move-tracking-and-resynchronization), including adversarial hidden-turn/no-turn ambiguity and gap-safe downstream analysis.

## M9 — Optional explanations and local release

Add optional provider configuration and a fact-bound explanation adapter that selects approved templates/fact references, with rejection/fallback tests. Ship deterministic explanations regardless. Validate clean install, bundled production build, offline core use, migrations, backup/restore, browser/camera compatibility, local-origin security, worker shutdown, and user-visible feature availability. Document measured budgets, dataset limitations, third-party notices, and unresolved research limits.

Exit: [M9 gate](ACCEPTANCE_TESTS.md#m9--optional-ai-and-release), with zero-network operation for core features. A production virtual-coach release may precede M8 only if tracking is explicitly excluded from its release scope.

## How milestones are reported

Each implementation change should identify scope, passed acceptance IDs, actual commands/results, fixture versions/seeds, hardware/browser versions for measurements, known limitations, and remaining blockers. No milestone is complete merely because UI buttons exist. Do not record planned tests as passed or synthetic video as real tracking evidence.

## User-requested M2A — delivered

Full-cube two-phase solving is available in the Explorer. Inputs and proposed outputs pass the canonical engine; the API returns notation, HTM, elapsed computation time, unproven optimality metadata, and a verified animation plan. Tests cover known/random scrambles, all grips, invalid states and candidates, worker errors/budgets, and state-bound frontend playback/cancellation. See [M2A evidence](MILESTONE_2A.md). Original numbered milestones above remain planning gates; no CFOP, minimum-move proof, timer, or persistence work is claimed by this checkpoint.

## User-requested M2B — delivered

The independent staged planner implements fixed-white Cross, all target-pair placements with protected slots, full 57 OLL / 21 PLL sets, rotations/setups, AUF, and per-stage animation. Exhaustive projected tests and full scramble regressions pass; no generic full-cube solver is used under the CFOP label. See [CFOP conventions](CFOP_ENGINE.md) and [delivery evidence](MILESTONE_2B.md). This delivers the full requested 2B pipeline within its fixed-cross scope; color neutrality, global pair-order optimization, Next Best Move, trainer/persistence and broader original M4 acceptance remain separate work.

## User-requested M2C — delivered

Exact-state coaching compares verified complete solutions or genuine next CFOP goals, including all remaining F2L pairs and bounded alternative paths/grips. Subtle/Guided/Full hints, real cubie highlights, single-move insertion continuity, manual-move recalculation and verified playback are usable. Coded `comfort-1` costs explicitly penalize rotations and awkward faces; no globally best move or learned personalization is claimed. See [coaching design](COACHING.md) and [delivery evidence](MILESTONE_2C.md).

### Future personalization gate

First implement opt-in real practice capture and local records with timing provenance, exact cases, alternatives/preferences, errors and versioned algorithms. Exclude animation durations and uncertain capture. Then evaluate a regularized preference/cost ranker on held-out sessions against the coded baseline, disclose coverage/sample sizes, and retain a deterministic fallback. Only reorder engine-verified candidates. No automatic training runs in 2C; insufficient data must remain an explicit status. See [the staged plan](COACHING.md#personalization-after-actual-practice-capture).

## User-requested M2D — delivered

Exact recorded-segment reconstruction, shared-goal alternatives, three ranking objectives, synchronized interactive 3D comparison, verified count explanations and original-case practice are implemented. Explorer applied-prefix transfer and the Solve Analysis route work. See [delivery evidence and limits](MILESTONE_2D.md). Review uses complete known untimed records; persistent sessions, inferred recorded stage/timing boundaries, physical gap handling and broader original M5 release gates remain future work.

## User-requested milestone 3 — manual timer and analysis delivered

Implemented optional practice inspection, monotonic single-move capture, keyboard/buttons, explicit pause/resume, engine-based completion, latest-record session transfer, validated CFOP checkpoint reconstruction, deterministic timing/count/TPS/inactivity/efficiency functions, interactive timeline/chart, stage cards and retrospective-coach handoff. Synthetic test recordings are explicitly test-only. See [delivery evidence](MILESTONE_3.md).

This is the user's new timer/analysis checkpoint, not completion of the original roadmap M3 optimal-search gate. Durable history, physical capture/timing, competition certification, measured moving TPS and learned personalization remain future work.

## User-requested persistence checkpoint (milestone 4)

Implemented SQLite migrations, immutable saved recordings and moves, versioned reanalysis,
real dashboard/history, and engine-verified Algorithm Trainer (57 OLL, 21 PLL, 24 F2L
insertion cases). This checkpoint supersedes older planned-history/trainer notes in the
original delivery sequence. See MILESTONE_4.md. The original broader M4 color-neutral
planning requirement remains separate from the user's milestone numbering.

## User-requested guided scanning checkpoint (5A)

Six-face capture, local OpenCV sampling/calibration, explicit sticker review/correction,
canonical reachability validation and Explorer import are implemented and covered by
controlled-image/integration tests. Physical six-face validation has been requested from
the user and is tracked separately; no physical accuracy is claimed from synthetic images.
Continuous assisted tracking is the next checkpoint, not part of 5A completeness.

## User-requested camera assistance checkpoint (5B)

Restricted frontend/API integration, legal-state candidates, explicit operator confirmation,
confidence/abstention, persisted gaps/resync, history and confirmed-segment analysis are
implemented experimentally. Annotated export/evaluation supports genuine physical tests.
**Acceptance remains pending real-camera datasets and measured reliability/latency**;
controlled fixtures are not evidence for arbitrary fast-solve reconstruction.

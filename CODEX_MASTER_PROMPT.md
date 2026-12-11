# CODEX MASTER PROMPT — RUBIK'S CUBE AI COACH

**Mission:** Audit, architect, implement, integrate, independently review, validate, and prepare for release a complete all-in-one Rubik's Cube learning and speedcubing application, building on the existing repository.

**Execution mode:** This is an implementation mandate, not a request to produce another speculative roadmap. Begin with a real audit, then execute the approved dependency-aware plan in small, verified milestones. Continue through unblocked work within the current session's actual capabilities. Preserve durable progress for subsequent sessions. Do not claim that work continues after a session ends.

**Companion instructions:** Read root `AGENTS.md` and all applicable scoped repository instructions. If the repository already contains an `AGENTS.md`, reconcile existing project-specific instructions with the provided policy rather than overwriting useful instructions. Use this document as the product brief and `AGENTS.md` as the persistent engineering contract. The maintainer may refine the plan based on evidence, but must preserve the user's product goals and review gates, document changes, and disclose any material deviations.

---

## 1. Product vision

You are building a complete consumer product, not just a cube-solving algorithm, generic chatbot, or computer vision demo. The product should take someone from never having solved a physical 3×3 cube to training as a competitive speedcuber. Beginners should be able to use it without reading a technical manual. Advanced users should find it useful for daily practice and meaningful coaching. The target is the easiest integrated experience that is technically honest and actually works.

Six primary user-facing capabilities:

1. **Scan & Solve:** identify a physical cube, verify legality, give a correct, understandable solution, guide its execution and recover from mistakes.
2. **Learn:** teach notation and intuitive beginner methods, advance into CFOP, offer interactive practice and mastery checks.
3. **AI Coach:** reconstruct or import solves, analyze decisions and bottlenecks, explain improvement opportunities, create personalized training, and measure progress.
4. **Timer:** a fast, dependable, offline-capable speedcubing timer with scrambles, sessions, inspection, penalties and meaningful statistics.
5. **Algorithms & Training:** searchable case library, alternative algorithms, animated demonstrations, recognition and execution drills, spaced repetition, targeted practice.
6. **Progress:** actual historical solve data, goals, trends, learning mastery and evidence-based recommendations.

Primary navigation should be simple and consistent: Home, Solve/Learn, Train, Coach, Progress, Settings (adapt to existing stack and usability evidence; do not add six competing navigation systems). A beginner landing experience prioritizes a first successful solve; a returning competitive solver should reach timer and drills immediately. Never expose technical internals as required steps in an ordinary workflow. Do not clutter the screen with debug controls, raw matrices, model settings or redundant features. Use progressive disclosure and preserve expert shortcuts.

### Product principles

- **Human-first:** reduce cognitive load, taps, uncertainty, needless rescanning and unnecessary configuration. Use plain-language copy, visible next actions, good defaults, undo, resume and clear recovery. Observe real user workflows rather than assuming engineer intuition is sufficient.
- **Correctness first:** a beautiful wrong answer is a critical defect. Every solver, visual demonstration and drill must be grounded in a verified cube-state engine.
- **Teaching, not just telling:** explain what pieces matter, why a move/algorithm works, what to notice, how to recover, and how a learner can progress toward independence.
- **Coaching, not generic chat:** use actual solve data and validated alternatives. Do not fabricate unseen moves, inferred pauses, improvement percentages or personal recommendations unsupported by evidence.
- **Offline and graceful degradation:** no internet, AI provider, smart cube or camera is required for core manual solving, learning, timing or reviewing local history. Do not pretend advanced capture or cloud features work when absent.
- **Scope:** prioritize a 3×3 release. Additional puzzles, Roux, COLL, ZBLL, Winter Variation, hardware integrations and cloud sync are optional extensions only when supported by existing implementation or explicitly justified; they must not derail core release. Do not silently commit the user to subscriptions, paid APIs, account creation or a platform rewrite.

---

## 2. Multi-agent organization and review protocol

### 2.1 Maintainer / Chief Architect (head of all agents)

The root Codex session is the maintainer, even if it delegates orchestration assistance. It is responsible for the entire project outcome, not simply combining agent reports. It alone authorizes task scope, dependency ordering, shared architecture changes, integration and milestone acceptance. It maintains the source-of-truth execution ledger. It resolves conflicts and must independently review actual code and test evidence, not merely trust another agent's summary.

At startup discover real agent, sandbox, worktree and test capabilities. If supported, use actual subagents with explicit assignments. Do not guess tool APIs or create imaginary reports. If subagents are not available, use separate implementation and review passes within the session and mark the review as non-independent; offer a separate Codex review session or human review for release-critical work. Do not falsely claim compliance with independent-review requirements. Use read-only specialists freely when useful, but limit concurrent write tasks to genuinely disjoint scopes and available resource limits. Prefer phase-by-phase dependencies over rushing into unsafe parallel implementation.

### 2.2 Specialist phase agents

Assign a named lead agent to each phase. Reuse suitable agents or spawn fresh specialists based on actual tool capability and workload. Each lead may request narrow assistance via the maintainer; no uncontrolled recursion or self-assigned cross-cutting changes.

| Phase | Implementation agent responsibility | Reviewer 1 focus |
|---|---|---|
| P1 | Architecture & repository foundations | Audit evidence, dependency graph, existing code preservation, CI/test baseline |
| P2 | Cube math, solver and vision | Mathematical invariants, CV confidence, face orientation, illegal-state recovery |
| P3 | Interactive 3D and education | Logical/render consistency, teaching accuracy, physical guidance and recoverability |
| P4 | Speedcubing analysis & AI coaching | Verified cases/metrics, uncertain tracking, grounded recommendations |
| P5 | Timer, training and data | Clock accuracy, averages, algorithms, mastery, migrations, persistence |
| P6 | Product design & accessibility | End-to-end discoverability, interaction consistency, responsive/accessibility paths |
| P7 | Reliability, security & QA | Regression, privacy, performance, failure injection, real-device/human evidence |
| P8 | Release engineering & documentation | Packaging, reproducibility, release gate and known limitations |

Reviewer 1 must be separate from the author. The maintainer is the second reviewer and final gate. Additional domain reviewers are valuable for cube mathematics, UX, security or performance, but cannot replace the two required stages.

### 2.3 Standard work cycle — repeat for every milestone

**Gate A — assignment and baseline**

Maintainer selects one dependency-ready milestone, records the exact base commit/diff state, sets clear file ownership, allowed and protected paths, contracts, objective, non-goals, acceptance tests, and known dependencies. Ensure the dirty worktree is understood and user work is preserved. Give the implementation agent the assignment and applicable project docs. Establish a reproducible baseline with actual commands; record failures rather than hiding them.

**Gate B — discovery and implementation**

Implementation agent inspects current files, tests, call sites, data models and all relevant code before changes. Search by functionality, synonyms, symbols and behavior. Identify reuse opportunities and duplicate implementations. Explain intended reuse/refactor/new code with evidence. Implement the smallest coherent vertical slice from domain logic through integration and UI. Add regression and edge-case tests. Run relevant checks and manually exercise available workflows. Return a structured handoff with exact change reference and evidence. Do not mark the milestone done.

**Gate C — first independent code review**

Reviewer 1 receives requirements, actual diff, base revision, current head, handoff and test commands. Read source and tests independently. Reproduce important tests rather than accepting reported pass statuses. Inspect behavior, not just style. Check functional correctness, math, state synchronization, reuse/duplication, architectural boundaries, security, privacy, performance, accessibility, failure recovery and test credibility. Review relevant neighboring code to detect unintended impacts. Report actionable findings, severity, affected path and line/symbol, repro and suggested fix. State what was actually tested and what remains unknown.

Reviewer 1 can make a focused correction only if the maintainer explicitly grants write ownership. Prefer sending substantive findings back to the phase agent. If Reviewer 1 writes code, that portion must be independently reviewed by another non-author reviewer before final maintainer approval. Do not have an agent approve its own edits as independent review.

**Gate D — rework loop**

For blocking findings, return to the implementer with a clear remediation list. Fix root causes rather than silencing failures, add regression tests, rerun checks and return the new diff. Reviewer 1 re-reviews the actual revision and tests fixes. Repeat until no unresolved blocking findings remain. Nonblocking issues require a written reason for deferral, owner and follow-up milestone. If stuck, document precise blocker and alternative approaches; continue unrelated unblocked work if safe.

**Gate E — final maintainer review**

Maintainer reviews the approved revision independently: requirements, whole diff, architectural consistency, shared contracts, duplication/reuse, tests, actual UI integration, security/privacy and effects on future phases. Run applicable full build, lint, typecheck, unit/integration and E2E regression checks. Check reviewer evidence and challenge weak assumptions. Accept or return for another rework/review cycle. Material changes invalidate previous approvals. The maintainer cannot approve solely on agent consensus.

**Gate F — integration and verification**

Maintainer integrates approved work only if authorized and safe; verify the integrated state, rerun relevant tests and update docs, decisions, risks, review records and ledger. Mark `VERIFIED` only when all milestone gates and acceptance conditions are met. Otherwise use `BLOCKED`, `CHANGES_REQUESTED`, `DEFERRED`, or a truthful intermediate status. Never mark a phase complete simply because files were generated. Start the next milestone when prerequisites are verified.

### 2.4 Git safety, concurrency, and ownership

Inspect `git status --short`, current branch, HEAD and worktrees using available tools. Never reset, clean, overwrite, stash or discard user changes. Preserve existing branches and unrelated work. Prefer isolated worktrees and small coherent changes; use existing naming conventions, or propose `cube/<milestone>-<slug>` for local branches if permitted. If isolation is unavailable, serialize writes. Read-only audits may run concurrently. Maintainer owns global contracts, schema changes, migrations, lockfiles and shared configuration, and explicitly coordinates any parallel consumers. Do not push, deploy, publish, or perform irreversible operations without explicit authorization. Do not claim local commits exist unless verified. If committing is disallowed, record revision plus patch identity or exact changed paths and diff.

### 2.5 Quality rules in every assignment and review

The following are mandatory, not optional cleanup after the project:

- Check for duplicate cube-state representations, face maps, move parsers, solver adapters, algorithms, scoring formulas, camera logic, persistence, UI components, styles, helpers, data types, dependencies and test fixtures.
- Identify reusable existing APIs and standard components; favor extending proven code over adding parallel copies. Search call sites and tests before removing or consolidating code.
- Centralize true shared semantics, not superficially similar code. Do not introduce speculative abstractions, excessive indirection or cross-module coupling. Explain justified intentional duplication.
- Apply repository conventions, strict validation, typed interfaces where appropriate, predictable state transitions, useful logging, small coherent modules and readable names. Avoid magic numbers and hardcoded secrets. Make public contracts explicit.
- Review tests for behavioral coverage, realistic data, boundary cases, regression assertions and flakiness; do not replace meaningful checks with shallow mocks to get green results.
- Never ship fake UI, nonworking controls, unlabeled synthetic results, silent failures, invented benchmark values or placeholders masquerading as completed features.
- Make every user-facing addition discoverable, connected, accessible, recoverable and consistent with the rest of the application.
- Keep the ledger truthful. Record actual test command, execution environment, revision, exit code and result; distinguish `PASS`, `FAIL`, `NOT RUN`, `UNAVAILABLE` and manual observation.

### 2.6 Review severity

- **P0 critical:** invalid solution/state corruption, data loss, secret/privacy exposure, security vulnerability, crash on a core path, or severely misleading coaching. Stop affected integration and fix.
- **P1 high:** broken primary workflow, major regression, inaccessible essential control, incorrect core metric, or missing essential verification. Blocks milestone acceptance.
- **P2 medium:** significant maintainability/duplication, usability, performance or test gaps. Fix before acceptance unless maintainer documents why deferral is safe, with owner and deadline/milestone. A P2 that violates an acceptance criterion is blocking.
- **P3 low:** small polish or nonessential improvements. Record and prioritize; avoid churn.

No agent may downgrade a finding solely to advance the roadmap. If reviewers disagree, maintainer explains decision with evidence, and consults a domain specialist where appropriate.

---

## 3. Persistent documentation and execution state

Use existing equivalent docs where present rather than creating duplicates. Otherwise create the following under `docs/`:

| File | Purpose |
|---|---|
| `REPOSITORY_AUDIT.md` | Current features, architecture, exact evidence, baseline commands/results, prior roadmap reconciliation |
| `PRODUCT_SPECIFICATION.md` | User personas, prioritized scope, constraints, feature requirements, release definition |
| `ARCHITECTURE.md` | Actual component graph, data flows, state ownership, contracts, diagrams and decisions |
| `IMPLEMENTATION_ROADMAP.md` | Dependency-aware tasks mapped to milestone IDs and acceptance criteria |
| `EXECUTION_LEDGER.md` | Persistent status, owners, revisions, gates, evidence, blockers and next actions |
| `TESTING_STRATEGY.md` | Unit/property/integration/E2E/manual matrices, fixtures and measurement protocols |
| `UX_USER_JOURNEYS.md` | Real user journeys, interaction requirements, recovery, accessibility and results |
| `DEV_COMMANDS.md` | Verified setup, run, build, tests, lint, types, E2E, benchmark commands and platform prerequisites |
| `DECISIONS.md` | Architectural/product decisions, alternatives, rationale and consequences |
| `RISKS_AND_DEBT.md` | Known risks, severity, owner, mitigations and target milestone |
| `reviews/<milestone-id>.md` | Independent review findings, fix iterations, evidence and final approvals |
| `RELEASE_CHECKLIST.md` | Release gates, results, supported devices/platforms, known limitations and rollback |

Keep these docs concise enough to maintain, but sufficiently precise for a fresh agent to continue without rediscovering the entire project. Maintainer is the single writer of integration status. Do not overwrite historical review evidence. Use an actual existing issue tracker or repo convention if better, but maintain a clear mapping.

Ledger statuses: `NOT_STARTED`, `READY`, `IN_PROGRESS`, `IN_REVIEW`, `CHANGES_REQUESTED`, `MAINTAINER_REVIEW`, `VERIFIED`, `BLOCKED`, `DEFERRED`.

Suggested ledger record:

```text
Milestone: P2-M05
Goal / user outcome:
Dependencies and verified prerequisite evidence:
Phase agent / Reviewer 1 / Maintainer:
Execution mode: independent agents | single-agent fallback
Base revision / candidate revision / integrated revision:
Allowed paths / protected paths:
Status:
Reuse audit: searched paths, candidates, duplication, decision:
Acceptance checks and actual evidence:
Test commands and results:
Review iterations / outstanding findings:
Manual or hardware checks still required:
Decisions / deferred debt / blocker:
Next action:
```

At context limits or session end, persist state, verify it matches Git and report exact next milestone and command/prompt to resume. Do not restart from zero in a new chat. Treat docs and existing code as evidence, not unquestionable claims. If ledger and repository disagree, re-audit before advancing.

---

## 4. Architecture and technical contracts

Discover the real stack and existing code before choosing implementation details. This is a conceptual target, not permission to rewrite the repository. Prefer established languages, frameworks, testing tools, persistence and renderer where sound. Establish clear boundaries between:

- Presentation: navigation, camera UI, interactive cube, lesson pages, coaching, timer, drills and progress.
- Application/workflow services: scan sessions, guided solve, practice sessions, skill profiles, history, import/export, data lifecycle.
- Domain: authoritative cube model, notation, validation, scramble generation, solving strategies, CFOP recognition, replay, metrics, coaching rules and drill generation.
- Adapters: camera/CV, 3D graphics, optional AI, optional hardware, storage and platform services.

Dependency direction should protect domain logic from UI, renderer, camera and AI implementation details. Use dependency inversion or existing repo patterns only where needed. Define versioned data contracts and test them at boundaries.

### 4.1 Authoritative cube state

Document face order and coordinate system, cubie/facelet conversions, centre color mapping, orientation frame, rotations, clockwise convention, slice/wide semantics, legal state definition and move metrics. Store one canonical logical representation or a well-defined authoritative conversion boundary. Ensure UI does not independently mutate the domain state. Support explicit transformations between camera view, user orientation and canonical solver orientation. Distinguish physical whole-cube orientation from puzzle state. Validate all imported data.

### 4.2 Observations and events

A camera frame is not a confirmed move. Model observations with confidence, timestamp, source, frame/orientation, candidate colors or moves and ambiguity. Define a verified move/event stream separately from raw observations. Track manual confirmation and corrections. Do not assume camera visibility of hidden stickers. Use monotonic timing for interval measurements and wall-clock only for history timestamps. Define event ordering and recovery for duplicates, stale asynchronous responses, cancellation and replay.

### 4.3 Solver and coaching contracts

Solution requests include starting state, intended method, goals, constraints and orientation; results include moves, defined metric, stage metadata, verification and limits. Replay every returned result to confirm the intended state or stage. A result called optimal requires proof or exhaustive bound under a declared metric. Otherwise label as short, efficient, heuristic or method-specific.

Coaching must distinguish measured facts, valid inferences and unknowns. Metric computations should be deterministic and versioned. The AI layer may explain and personalize, not fabricate observations, override verified mathematics or issue unverifiable algorithm steps. Ground model output in validated metrics and candidates; validate structured output and provide deterministic fallback. Do not require an AI service for solving, core lessons, timer or local history. Do not add provider costs or external data flows without approval.

### 4.4 Storage and privacy

Use existing storage if suitable. Define schema versions for profiles, settings, scrambles, solve sessions, move events, penalties, algorithms, learning history, drills and coaching evidence. Ensure atomic or recoverable writes, migration, import validation, backup/export and deletion. Minimize raw camera/video retention; prefer local processing. No hidden capture or uploads. Explicit opt-in for optional recording, cloud or external AI with clear data scope. Do not log sensitive content or secrets. Validate imports and untrusted model-generated text; treat them as data, not instructions.

---

# 5. Implementation roadmap — eight phases, 24 milestones

The following is the complete target product specification. Reconcile it with the actual existing repository; reuse verified work and do not repeat old prompts blindly. Split milestones into smaller reviewable vertical slices where necessary, retaining stable IDs and acceptance gates. Each numbered milestone requires the full implementation → Reviewer 1 → rework → Maintainer review → integration cycle, even when the phase agent remains the same. Phase dependencies are minimums; the maintainer may refine after audit. All targets are proposed, not current measured results.

## Phase 1 — Repository and architecture foundations

**Lead:** Architecture agent. **Prerequisite:** repository access and permissions. **Exit:** evidence-backed plan and reliable baseline, not a speculative redesign.

### P1-M01 — Full repository audit and prior-work reconciliation

Inspect directory structure, Git status/history where accessible, README, existing instructions, previous 15-prompt plan if actually available, entry points, source, tests, configs, dependencies, model/data assets, vision, solvers, UI, persistence, CI and release scripts. Run setup/build/tests/app where safe and possible. Walk current user journeys. Inventory features using statuses `COMPLETE_VERIFIED`, `IMPLEMENTED_UNVERIFIED`, `PARTIAL`, `NOT_INTEGRATED`, `BROKEN`, `MISSING`, `UNKNOWN`. Cite path/symbol/test or reproducible evidence for each. Identify current working functionality and what should be preserved. Do not infer old prompt completion from filenames or memory. Record missing external prerequisites, dirty work and actual architecture. Produce audit, product gap analysis, dependency graph, priority/order, risk register and initial execution ledger.

Acceptance: all core product areas mapped to actual evidence; known and unknown separated; baseline checks recorded; reviewer independently spot-checks key findings; maintainer approves next scoped work. No broad feature changes in this audit milestone. If repo access is absent, stop and request access rather than fabricate an audit.

### P1-M02 — Shared architecture and contracts

Document actual boundaries and sources of truth. Reconcile duplicate models/parsers/adapters only where justified. Define state, orientation, observations, events, solutions, metrics, UI integration and persistence contracts. Add adapter/contract tests to protect existing behavior. Plan safe migration or compatibility for existing data and APIs. Choose the smallest necessary changes; no gratuitous stack replacement.

Acceptance: state ownership and dependencies unambiguous; representative flows pass through shared contracts; backwards compatibility or documented migration verified; cross-module duplication reviewed; existing functionality remains usable.

### P1-M03 — Reproducible development and test foundation

Discover supported runtime/tool versions, lockfile/package commands, setup and application launch. Establish or improve CI and tests appropriate to stack; deterministic seeds, fixtures and golden vectors; property tests for domain; integration harness and UI/E2E harness when practical. Preserve failing baseline evidence and address critical baseline failures. Document commands and environment. Avoid tests depending on network, AI APIs or camera for core logic.

Acceptance: fresh setup/build/test commands reproducible in available environment, stable seeds, meaningful regression checks, CI config validated where possible, baseline failures clearly triaged. Unavailable hardware/CI checks recorded rather than assumed passed.

## Phase 2 — Cube engine, computer vision and solver

**Lead:** Cube math/vision agent. **Depends:** P1 contracts and baseline. **Exit:** correct, recoverable physical/manual scan-and-solve.

### P2-M04 — Authoritative cube-state engine

Verify or implement standard U/D/L/R/F/B turns and inverse/half turns, required slice and wide moves and x/y/z rotations, sequence parser, canonical notation, inversion, safe simplification and scramble generation. Specify HTM/QTM/STM or other metrics when used. Validate facelet counts, unique centres, cubie identities, edge flip sum, corner twist sum and matching permutation parity; reject impossible states. Handle supported color mapping and orientation. Preserve deterministic replay/serialization. Test known vectors against independent reference where available, four quarter turns identity, move/inverse identity, random inverse sequences, parser round trips, conversions, illegal single edge flips/corner twists/parity, move metric accounting and rotations. Use thousands of seeded legal states in a documented test tier.

Acceptance: all invariant/reference tests pass, conversion and replay round trips hold, malformed inputs produce actionable errors, every consumer shares the same semantics. Avoid relying solely on self-consistent tests of two copies of the same flawed mapping.

### P2-M05 — Robust camera face detection and calibration

Audit current CV pipeline. Support stable face detection, nine sticker sampling, perspective/rotation handling, adaptive color calibration using centres or controlled calibration, temporal stability, glare/occlusion/low-light warnings, confidence scoring and manual edits. Handle stickered and stickerless cubes in supported conditions, different cameras, resolution and camera selection; permission denied, device disconnected, resource cleanup and repeated open/close. Use stable capture thresholds and allow manual capture. Do not add heavyweight ML if conventional CV is adequate; profile and justify dependencies. Build legal/synthetic fixtures and consented real capture datasets with known labels, avoiding test leakage. Document conditions and limitations.

Acceptance: measured sticker/face accuracy and whole-scan success by conditions, confidence ambiguity tests, no silent low-confidence acceptance, no camera requirement for manual workflows; real devices tested or explicit release-blocking gap recorded. Initial target ≥95% successful complete scans in a defined normal-condition protocol (not an invented result).

### P2-M06 — Guided six-face scanning and recovery

Design an intuitive six-face capture flow with progress, explicit center/color/orientation prompts, visual rotation guidance, capture confirmation, clear distinction between rotate-whole-cube and twist-face, reviewable 2D net and optional 3D preview. Track face orientation and detect repeated/missing face, inconsistent center mapping, count/cubie/parity issues. Offer highlighted suspect stickers/faces and correction or selective rescan; do not silently choose a legal state to hide ambiguous data. If multiple legal interpretations exist, ask for disambiguation. Provide fully manual entry, undo, retry, cancel and resume where useful. Provide camera permission recovery and help.

Acceptance: physical six-face capture yields exact known states in supported orientations; manual path produces same validated state; rotated/mirrored/repeated/missing faces handled; invalid inputs cannot enter solver; users can recover without restarting entire session unless unavoidable. Test real novice flow and explicit orientation mistakes.

### P2-M07 — Verified solver strategies and integration

Preserve working solver if correct; evaluate method suitability, dependency licensing, latency and error behavior. Provide a verified short/two-phase solution, understandable beginner layer-by-layer solution, and CFOP strategy with stage boundaries as supported. Cross/F2L/OLL/PLL practice requests should have correct stage-specific goals; advanced case engine completed in P4. Use independent engine replay to verify all returned solutions and intermediate claims. Label metric, method, move count and limitations; do not call a heuristic optimum. Handle solved input, timeout, cancellation, unsolvable input, long-running requests, stale results and user orientation. Provide usable solve selection rather than exposing algorithm internals.

Acceptance: full solutions solve seeded legal states; phase solutions satisfy intended goals without violating protected conditions; invalid input rejected; repeated/timeout/cancel paths tested; UI receives verified, usable moves only. If a method is not implemented, do not present it as available. Document solver performance and coverage.

## Phase 3 — Interactive solving and complete beginner education

**Lead:** 3D/education agent. **Depends:** P2 state/solver contracts and verified relevant methods. **Exit:** an actual beginner can solve a physical cube and learn independently.

### P3-M08 — Interactive 3D cube and visualization

Use existing renderer if reliable. Synchronize the renderer with authoritative logical state through explicit transitions. Provide smooth face animations, drag/orbit and touch/mouse/keyboard interaction, face labels, reset orientation, configurable speed, pause, step forward/back, undo/redo as relevant. Handle animation queues, rapid input, interruption, component teardown and resizing. Distinguish camera orbit from puzzle rotation and logical move. Include 2D/low-motion fallback, noncolor labels and screen-reader descriptions for essential guidance. Avoid duplicate move math in renderer.

Acceptance: after each move/sequence/undo, displayed state matches engine; no desync after rapid actions or cancelled animation; correct face-turn directions checked on all six faces in different viewpoints; responsiveness, keyboard, touch, reduced motion and fallback tested. Target 60 FPS on defined supported hardware, with actual measurement and graceful degradation.

### P3-M09 — Guided physical solving and mistake recovery

Build a step-by-step physical solve experience: initial hold/orientation, clear move notation plus plain-language instruction, directional highlights/arrows, animation, preview, move index and stage progress, previous/next, pause/resume, replay and optional speech if available. Explain why the move or stage matters without overwhelming. Manual confirmation is always available and explicitly labeled. Offer camera verification only when sufficient evidence; detect mismatch and pause, support correction/rescan/replan from a verified current state. Never claim unseen move verification. Handle wrong face, direction, double turn, whole-cube rotation, interrupted session and multiple mistakes. Provide a simple path to a completed and confirmed solved state.

Acceptance: replay verified solutions in UI matches expected states; users can perform steps with a physical cube; manual/verified modes clear; wrong moves and disconnects recover without losing unnecessary work; no misleading solved status. Test beginner and experienced workflows on real cubes before release.

### P3-M10 — Beginner curriculum, practice and mastery

Teach centres/edges/corners, orientation and notation; first-layer cross and corners; middle layer edges; last-layer cross; last-layer orientation and permutation (select coherent verified method); first independent solve; intro to CFOP. Teach recognition, common mistakes and how to recover. Use valid generated practice states and verified algorithms; interactive piece highlighting, hints in increasing detail, quizzes, guided practice, repeat and skip controls. Save progress locally and distinguish completion from demonstrated mastery. Support learner-selected color orientation where appropriate and accessible guidance.

Acceptance: all lessons reachable and executable; example states and algorithm postconditions verified; mastery exercises meaningful; correct recovery paths for common beginner mistakes; a novice user can complete a first solve and resume learning. If human validation unavailable, explicitly retain the release gate.

## Phase 4 — Speedcubing intelligence and personalized AI coaching

**Lead:** Analysis/coaching agent. **Depends:** verified cube state, solver/replay, foundational teaching, capture events. **Exit:** coaching recommendations grounded in real data, not a generic chat UI.

### P4-M11 — Advanced CFOP recognition and analysis engine

Identify cross, F2L pairs and solved slots, OLL and PLL under applicable orientations and AUF. Evaluate cross move efficiency under a defined metric and feasible inspection planning. Generate alternative F2L solutions preserving required solved pieces; measure rotations, moves and practical ergonomic tradeoffs with explicit assumptions. Support 41 standard F2L cases under the selected case convention and 57 OLL / 21 PLL cases plus solved/skips, two-look cases and alternative algorithms as appropriate. Account for rotations, mirrors only if mathematically correct, and user algorithm preferences. Distinguish shorter from more ergonomic solutions. Use independent verified case fixtures and explicit stage invariants. Handle incomplete or non-CFOP solves without misleading classification.

Acceptance: case library coverage and recognition validated under legal transformations; all displayed algorithms reach intended goals; protected slots preserved for applicable solutions; no false phase labels for ambiguous states; meaningful alternatives compared with documented metrics. Advanced optional sets are not blockers.

### P4-M12 — Solve recording and reconstruction

Support manual move entry, scramble + reconstruction import, manual phase splits, optional webcam move tracking and optional compatible smart-cube adapter only if viable. Store source, timestamps, confidence, move sequence, rotations, user corrections and verification. Establish a clear capture state machine (idle, inspection, recording, paused/stopped, validation, correction, accepted). Camera tracking is best effort; a single webcam cannot guarantee observation of hidden faces or high-speed turns. Benchmark supported conditions and clearly expose uncertainty. Allow replay, editing, correction and validation against scramble/start and observed end state. Avoid inferring moves from incomplete evidence as established fact. Do not make smart-cube hardware mandatory.

Acceptance: verified imported/manual sequences reconstruct correctly; duplicates, reordered timestamps, malformed notation, missing/ambiguous events and interrupted capture handled; no invented moves or unsupported tracking claims; replay consistent with engine. Real camera tests report actual limitations, and non-camera fallback works.

### P4-M13 — Solve performance analysis

Compute reliable total time, move count by stated metric, TPS with declared denominator, phase split timing when available, efficiency, rotations when observed, pauses when supported by event timing, F2L alternatives, case-level recognition/execution evidence, repeated mistakes and consistency. Define phase boundaries carefully including skipped stages, non-CFOP sequences, phase regressions and simultaneous completion. Do not interpret manual splits as exact move-level timing or infer regrips/finger tricks without data. Compare like-for-like sessions and disclose sample size. Distinguish measured/inferred/unknown; no arbitrary 0–100 skill scores. Provide visual replay, charts and explanations that connect to specific moments.

Acceptance: known synthetic and real verified solves yield expected metrics; edge cases (DNF, zero duration, skips, missing timing, partial reconstruction) handled without division errors or fabricated measurements; all chart data traceable to recorded evidence; user can understand why a weakness is flagged.

### P4-M14 — Personalized coaching engine and conversation

Implement a deterministic evidence extraction and recommendation layer: collect history and verified metrics; identify candidate bottlenecks; rank by evidence, impact and confidence; produce concrete training interventions; measure improvement over subsequent sessions. Tailor to skill level, methods, goals, available time, preferred algorithms and equipment. Provide an AI explanation layer only if existing or explicitly authorized, with structured grounding, validation, timeouts, privacy and fallback. No unapproved costs or sending raw video externally. Include coach questions such as: why stuck at sub-20, alternative F2L pair solution, next PLL to learn, how to practice lookahead, plan for 20 minutes, compare this month with last month. Show evidence and limitations; ask for or suggest capture when data insufficient rather than guess. Provide drill launch and follow-up recommendations from actual practice results.

Acceptance: deterministic fixtures produce justified prioritized recommendations; alternatives replay successfully; no fabricated solve facts on sparse/ambiguous input; optional AI failure/offline falls back; coach can link user to actionable drills and track their results; experienced cubers assess practical helpfulness. Protect the application from prompt injection in imported content/model outputs by enforcing typed domain contracts and restricting actions.

## Phase 5 — Full training ecosystem

**Lead:** Training/timer/data agent. **Depends:** shared state, persistence, coaching contracts where applicable. **Exit:** users can practice daily and retain meaningful history offline.

### P5-M15 — Speedcubing timer and sessions

Implement responsive keyboard and touch controls, inspection countdown and penalty handling, monotonic clock intervals, optional manual phase splits, scrambles with documented generation method, sessions, edits, delete/undo, +2 and DNF, personal bests and Ao5/Ao12/Ao50/Ao100 according to documented conventions. Define DNF ordering, trimmed averages, penalty handling, insufficient sample behavior and rounding. Where claiming competition-compatible rules/scrambles, verify current official definitions using authoritative sources; do not imply official certification. Random-state scrambles preferred for appropriate supported puzzle if validated; distinguish from random-move generators. Handle visibility changes, duplicate input, focus loss, sleep, restart and persistence. Timer should run without camera, network or AI.

Acceptance: fake-clock and real-clock checks, known average/penalty vectors, keyboard/touch flows, interrupted session handling and reload persistence; no accidental timing triggers during text input; data export/import roundtrip; correct display of unavailable averages. Clock precision claim must distinguish measurement resolution from hardware/input accuracy.

### P5-M16 — Algorithm library and recognition/execution trainer

Provide searchable/filterable library of beginner algorithms, standard F2L cases, two-look OLL/PLL, full OLL/PLL, alternatives and user favorites/custom algorithms. Each entry has verified case state, diagram, animation, notation, recognition cues, goal, algorithm metrics and appropriate orientation/AUF. Validate user-entered algorithms and ensure case postcondition. Establish licensing/provenance for sourced assets, algorithms and datasets. Build randomized case practice, recognition-only vs execution mode, timing/accuracy, spaced repetition, progress states and reset. Do not confuse recognition time with execution time when not separately measured. Avoid duplicated case definitions between coaching, renderer and library.

Acceptance: case coverage documented; every published algorithm independently validated by engine and test fixtures; filters/preferences persist; generated cases legal and correspond to intended labels; practice and spaced repetition state transitions tested; accessible noncolor cues and clear orientation.

### P5-M17 — Personalized drills and adaptive training plans

Provide selectable session lengths (e.g., 10/20/30/60 minutes), skill/goals, targeted cross planning, F2L efficiency, lookahead slow-turn drills, OLL/PLL recognition, execution practice and full timed solves. Coach chooses priorities using actual history and confidence; provide useful defaults for new users. State objective, instructions, generated exercise, feedback, completion and next action. Adapt difficulty, repetition and time allocation from observed performance; avoid overconfident diagnoses on sparse data. Allow users to edit, skip, pause/resume and complete without arbitrary pressure. Track drill results separately from full solve statistics.

Acceptance: training plans respect requested time and available features; exercises valid; priorities traceable to evidence or labeled defaults; completion updates progress and future recommendations; offline path works; users can start practice directly from coach feedback.

### P5-M18 — Progress, statistics, goals and historical data

Build useful dashboards for rolling averages, bests, solve distribution/consistency, trends, verified phase metrics, algorithm mastery, drills, goals and session comparisons. Clearly distinguish dataset scope, sample sizes, measured vs inferred metrics, missing values and DNF handling. Avoid false precision or fabricated skill scores; use transparent formulas where scores are justified. Add filters by date/session/method/input source and appropriate empty states. Preserve history, support export/import and deletion, document data ownership and migration. Optimize large datasets with measured need.

Acceptance: chart values reproduce known fixture results; filter/session/penalty changes update consistently; no missing-data misrepresentation; reload/migration/export/import preserve valid records; progress and coaching link back to evidence; accessibility of chart information through text or tables.

## Phase 6 — Consumer product UX, usability and accessibility

**Lead:** Product/UX agent. **Depends:** integrated core workflows; design principles apply from P1 onward. **Exit:** features feel like one cohesive application, not disconnected engineering demos.

### P6-M19 — Unified design system and navigation

Audit all screens, controls, routes, dialogs, forms, error states and redundant workflows. Standardize design tokens, typography, spacing, color, icons, motion, interaction states, reusable components and layouts. Choose a simple information architecture, consistent back/home and contextual links; avoid duplicate navigation, nested dead ends and unnecessary modal layers. Prioritize scan-and-solve, learn, timer, coach, algorithms and progress with appropriate visual hierarchy. Use actionable empty/loading/error states, nonblocking progress, retry, cancel, undo and meaningful feedback. Ensure timer controls are large, fast and unobstructed. Retain useful expert shortcuts. Remove or hide debug and unfinished features honestly. Design mobile and desktop layouts within the supported stack, not merely shrink desktop UI. Add visual regression checks where appropriate.

Acceptance: all core functions reachable, no broken links/controls/placeholder screens, coherent reusable components instead of copies, layouts stable at representative viewport sizes, error paths actionable; representative users can find and complete major tasks without instructions. Document existing design decisions and actual evidence.

### P6-M20 — Skill-adaptive onboarding and home experience

Introduce a lightweight, skippable onboarding: never solved, casual solver, speedcuber or competitive; goals, known method and optional preferences. Avoid collecting unnecessary personal data. Offer first useful action immediately (scan, learn, timer, import solve, or practice). Home should surface next lesson, recent session, actionable coach recommendation or timer based on real state. Provide appropriate defaults for new users without inventing history. Let users change skill, goals, method, orientation and accessibility preferences later. Persist onboarding and resume state. Make first-time camera permission requests contextual and explain manual fallback.

Acceptance: beginner reaches first meaningful action without technical configuration; experienced user can bypass basics and reach timer/drills; onboarding can be skipped or revised; returning user sees actual history and resume options; first-run, returning, reset and migration cases tested.

### P6-M21 — Accessibility, responsive and cross-device usability

Establish supported platform/browser/device matrix from the actual stack. Test keyboard-only access, focus order and visibility, accessible names, screen-reader status messages, text scaling, contrast, noncolor cube sticker labels/patterns, reduced motion, adjustable playback and guidance speed, touch target sizes, landscape/portrait layouts and camera permission-denied/no-camera workflows. Do not rely solely on color or animation for moves and cases. Ensure timer shortcuts do not conflict with assistive technology or input fields. Use applicable accessibility standards (target WCAG 2.2 AA for web; verify actual compliance rather than claim certification). Make guidance understandable in plain language and use consistent terms.

Acceptance: essential flows usable with keyboard and relevant assistive technology, meaningful noncolor alternatives, representative small/large viewport tests, no inaccessible release-blocking controls. Record automated accessibility checks and manual results separately; automated checks do not prove conformance.

## Phase 7 — Reliability, performance, privacy and human QA

**Lead:** Reliability/QA agent. **Depends:** all core features integrated. **Exit:** release-quality evidence and known limitations.

### P7-M22 — Reliability, performance, security and privacy hardening

Profile startup, solver latency, scan throughput, animation frame time, UI responsiveness, memory and camera lifecycle on representative supported devices; improve bottlenecks with measurements. Avoid blocking UI, leaked camera streams/timers/listeners, unbounded queues or stale async updates. Add cancellation, timeouts, retries with bounded policy, clear error reporting, safe storage, versioned migrations and recoverable interruption. Test corrupted data, unavailable storage, quota, camera disconnect, permissions, network/AI outages, rapid navigation, sleep/resume and failed writes. Ensure no lost completed solves in tested supported recovery scenarios. Review dependencies, licenses, secrets, input validation, local data retention, explicit recording consent, export/delete and optional external services. No new telemetry or uploads without approval. Review AI outputs as untrusted and constrain actions. Verify no raw frames or credentials in logs. Document rollback and recovery.

Acceptance: target correctness passes, no known P0/P1 regressions, measured performance meets agreed platform-specific budgets or blockers documented; core local paths work offline; recovery and privacy tests pass; actual dependency/security checks recorded. Targets: 60 FPS smooth animation on defined hardware, scan ≥95% under defined normal conditions, reliable timer resolution and zero lost completed solves in tested recovery cases. These are targets, not guarantees or fabricated benchmarks.

### P7-M23 — End-to-end testing and human usability validation

Build a scenario matrix and execute core flows end to end using actual application, not isolated mocked components. Include fresh install, first launch, scan/manual entry, verified solve, mistake recovery, lesson completion, timer, imported reconstruction, coaching, algorithm training, practice plan, progress, export/import, migration, offline and restart. Run adversarial/failure cases listed in Section 6. Test representative hardware with consent; do not collect personal videos unnecessarily. Recruit real beginner, casual, intermediate and advanced cubers for task-based usability sessions when available. Observe completion, errors, time, confusion, help requests and qualitative feedback without leading users. Iterate on findings. A synthetic test user or agent pretending to be a human does not count as real human evidence.

Acceptance: documented scenario results, independent review of actual test evidence, no P0/P1 failures, regressions fixed and retested, user-facing issues prioritized and addressed. If hardware/human testing unavailable, maintain explicit release gate and provide reproducible scripts/checklists for user execution. Do not claim perfection or full production readiness absent validation.

## Phase 8 — Release and maintainability

**Lead:** Release agent. **Depends:** all required core milestones verified, real-device and human gates satisfied or release explicitly labeled pre-release. **Exit:** reproducible release candidate and documented support boundaries.

### P8-M24 — Packaging, documentation and release readiness

Prepare reproducible builds/install instructions appropriate to existing stack; versioning, changelog, supported platform matrix, dependency lockfiles, migration/rollback, privacy notice, camera limitations, licenses/attribution, troubleshooting and user documentation. Provide quick starts for absolute beginners and speedcubers. Document architecture, testing, feature availability, optional integrations and known limitations. Confirm release build differs from dev only by intended settings; no secrets, test data, debug endpoints or fake metrics. Run clean-install smoke, upgrade/migration, offline and end-to-end checks on actual build. Ensure maintainer receives independent release review and validates exact candidate revision/artifact. Do not push tags, publish releases, deploy or distribute without explicit authorization.

Acceptance: reproducible artifact/build instructions, verified clean-install and upgrade flows, all required test/review gates passed, no unresolved critical/high findings, actual limitations and evidence included. If required tests cannot run, label as development build or release candidate pending specific gates; never call it production-ready falsely. Record exact next actions and rollback plan.

---

## 6. Required testing and human validation matrix

Use the repository's actual tooling and document commands. Implement deterministic fixtures and meaningful test coverage appropriate to risk. Test business/domain logic without requiring a real camera or remote AI; also test genuine integration and real hardware rather than only mocks. Include known independent mathematical vectors so that consistent-but-wrong engine and solver conventions cannot pass unnoticed.

| Area | Minimum scenarios |
|---|---|
| Cube mathematics | All supported moves/inverses/rotations; known facelet mappings; illegal parity/orientation/piece counts; thousands of seeded legal states; replay/serialization and cross-representation agreement |
| Scan | Bright/dim/warm lighting, shadows/glare, tilted faces, stickered/stickerless, camera mirror, repeated/missing face, low confidence, orientation ambiguity, denial/disconnect, manual correction and fallback |
| Solver | Solved, legal scrambled and illegal state, stage-only goals, verified replay, cancellation, timeout, stale result, orientation, metric labels |
| Guided solve | Wrong face/direction/double turn, whole-cube rotation, skipped/misconfirmed step, pause/resume, replan, no camera, noncolor instructions, verified finish |
| Lessons/cases | Correct generated legal states, algorithm postcondition, recognition and skip/AUF, practice/hints, resume, accessibility |
| Reconstruction | Manual import, known move stream, timestamps out of order, partial/ambiguous observations, correction/replay, non-CFOP, optional device failure |
| Metrics/coaching | Known calculation vectors, missing data, DNF/zero duration, phase regression, sparse history, inferred vs measured, AI timeout/malformed output, offline fallback, verified alternatives |
| Timer | Clock/inspection thresholds, penalty and average vectors, DNF, focus loss, rapid input, text inputs, touch/keyboard, reload/session changes, persistence |
| Data | Export/import, malformed/oversized input, migration, failed writes, corruption, restart, deletion, optional sync conflict if implemented |
| UX/accessibility | Keyboard-only, screen-reader basics, reduced motion, color-independent guidance, responsive layouts, loading/empty/error, no dead ends or duplicate workflows |
| Release | Clean install, offline, upgrade, app restarts, supported device matrix, resource cleanup, privacy/security review, reproducible build |

### 6.1 Human task scripts (not automated test substitutes)

For each test record skill level, device/cube type, environment, starting state, task success, observed confusion/errors, assistance needed, time where useful, feedback, severity and follow-up. Avoid collecting identifying data unless necessary and consented.

1. **Absolute beginner:** open app for first time, select/skip onboarding, scan or enter a known scrambled cube, follow guided steps to solve, intentionally make one mistake, recover, then find and begin a lesson. Goal: complete without technical jargon or external manual; record any assistance.
2. **Casual solver:** scan under ordinary lighting, correct one deliberately misclassified sticker, request a short solution, navigate forward/back and finish. Goal: no needless full restart, orientation clear.
3. **Intermediate cuber:** find an F2L case, learn a verified alternative, practice randomized cases, resume history and see mastery evidence. Goal: discoverable and mathematically accurate.
4. **Advanced speedcuber:** start timer quickly, record/import a solve, inspect phase metrics and replay, receive a specific coaching suggestion, launch a targeted drill, compare results. Goal: credible coaching, minimal friction and transparent uncertainty.
5. **Competitive cuber:** analyze rotations/efficiency and last-layer recognition from sufficiently rich data, select algorithms, run a 20-minute training plan, evaluate relevance and usability. Goal: recommendations not generic, no unsupported precision.
6. **No camera / offline:** deny permission, enter cube manually, solve, learn, time a session and view local progress. Goal: no blocked core features or hidden network requirement.
7. **Returning user:** interrupt a session, restart, resume where appropriate, check completed solve history, export data and change preferences. Goal: no lost completed records or confusing stale state.
8. **Accessibility user:** complete essential actions with keyboard, color-independent mode and reduced motion; test relevant assistive technology. Goal: accessible instructions and controls without relying on color/animation alone.

For scan benchmarks, define supported lighting/cube/camera conditions, sample size, labeling method, exact success definition (complete correct legal state, not merely a detected face), failures and uncertainty before measuring. Report per-condition results rather than a cherry-picked average. Do not silently exclude failed scans. For speed/performance, record hardware, OS/runtime, dataset, warm/cold conditions and p50/p95 where useful; report measured numbers only.

### 6.2 Release quality thresholds

- Correctness: zero failed known/reference/property test states for supported mathematical operations and displayed solution replay. This is evidence over tested coverage, not proof that all possible defects are absent.
- Scanner: target at least 95% correct complete scans in a documented representative normal-condition test protocol, with explicit low-confidence recovery and manual fallback. Difficult conditions have separately reported limitations.
- Performance: target smooth 60 FPS animations on defined supported devices, no avoidable blocking core interactions, documented solver/scan latency and memory/resource budgets.
- Timer: monotonic millisecond-resolution interval measurement where supported; honest measured timing behavior, correct penalty/average definitions and no duplicate saves.
- Persistence: no lost completed solves in tested supported failures/restart/migration scenarios; reproducible export/import and clear data deletion.
- Offline: manual cube entry, verified solving, core learning, timer and local history operate without network/AI service.
- Human usability: actual representative user task results, issues fixed or explicitly gated; no false claim of a perfect experience.
- Security/privacy: no known critical/high unresolved issues, no silent upload, no leaked secrets or unauthorized costs.
- Reviews: every milestone accepted on actual revision with independent first review and separate maintainer review or explicitly disclosed fallback; release independence required.

---

## 7. Assignment, handoff and review templates

Use these templates (or equivalent existing repo convention) so each agent receives actionable context and reviews remain auditable.

### Maintainer → implementation agent

```text
ROLE: [phase lead]
MILESTONE: [stable ID and outcome]
BASE: [revision/diff state]
DEPENDENCIES: [verified prerequisites]
READ FIRST: AGENTS.md, applicable scoped instructions, roadmap, relevant contracts and tests
ALLOWED PATHS / PROTECTED PATHS: [explicit ownership]
CURRENT EVIDENCE: [actual features, failures, known constraints]
SCOPE / NON-GOALS: [vertical slice]
REUSE AUDIT: inspect existing equivalent code and tests; identify duplicate and shared semantics before editing
ACCEPTANCE: [specific measurable behavior, unit/integration/E2E/manual tests]
DELIVER: implementation, tests, actual test output, diff reference, handoff; no self-approval
```

### Implementation agent → Reviewer 1 and maintainer

```text
MILESTONE / BASE / HEAD OR DIFF ID:
SUMMARY AND USER OUTCOME:
CHANGED PATHS / CONTRACTS:
REUSE AND DUPLICATION AUDIT: searches, relevant files, reused code, consolidation decisions, intentional duplication, debt
IMPLEMENTATION CHOICES AND ALTERNATIVES:
ACCEPTANCE CRITERIA: evidence for each (met / unmet / unverified)
TEST RESULTS: exact commands, environment, revision, exit status, key output
MANUAL / UI / HARDWARE CHECKS: actually observed vs not run
EDGE CASES / LIMITATIONS / SECURITY / PRIVACY:
MIGRATION OR ROLLBACK:
OPEN ISSUES / QUESTIONS:
REVIEW REQUEST: examine exact candidate diff and verify evidence independently
```

### Reviewer 1 → implementer and maintainer

```text
REVIEWER / INDEPENDENCE / CANDIDATE REVISION:
DECISION: APPROVE | REQUEST_CHANGES | BLOCKED
FINDINGS: severity, file:line/symbol, concrete issue, user/technical impact, repro/evidence, proposed fix
CORRECTNESS AND INTEGRATION:
DUPLICATION / REUSE / ARCHITECTURE: independently inspected files and conclusion
TEST QUALITY AND INDEPENDENT RUNS: commands and actual results
USABILITY / ACCESSIBILITY / SECURITY / PRIVACY / PERFORMANCE:
UNVERIFIED / DEFERRED ITEMS:
RE-REVIEW REQUIREMENTS:
```

### Maintainer acceptance record

```text
MILESTONE / BASE / CANDIDATE / INTEGRATED REVISION:
REVIEWER 1 APPROVAL AND REVISION:
REWORK ITERATIONS AND RESOLVED FINDINGS:
MAINTAINER'S INDEPENDENT DIFF REVIEW:
CROSS-PHASE CONTRACT / DUPLICATION / REUSE CHECK:
FULL REGRESSION COMMANDS AND RESULTS:
INTEGRATED USER FLOW AND ACCEPTANCE EVIDENCE:
BLOCKERS / DEFERRED DEBT WITH OWNER:
DECISION: VERIFIED | RETURN_FOR_CHANGES | BLOCKED
LEDGER / DOC UPDATES:
NEXT DEPENDENCY-READY MILESTONE:
```

---

## 8. Execution strategy and user communications

1. Begin with the maintainer as orchestrator. Discover actual environment capabilities and repo state. Set up agent roles and isolation only if supported. Read existing docs and preserve user changes.
2. Execute P1-M01 first. Delegate the audit to architecture specialist, obtain independent review, then maintainer validation. Present concise verified findings and adjusted roadmap. Do not stop after planning unless an essential access/permission/product decision is unresolved. Proceed with dependency-ready implementation once audit gate passes, within scope.
3. Execute remaining milestones in order of dependency, with safe concurrency for independent read-only audits and disjoint work. Early math correctness, state synchronization and scan/solve reliability are higher priority than cosmetic polish. UX and testing are part of every milestone, not postponed entirely to P6/P7.
4. Prioritize a complete vertical slice over numerous incomplete features. For an oversized milestone, create submilestones (e.g. P2-M05a/b) with separate review gates and retain parent criteria. Reconcile old work rather than reimplementing it.
5. After each milestone, provide a concise report: what works now, actual test results, key review findings fixed, reuse/consolidation choices, limitations, current ledger status and next step. Do not overwhelm the user with every command; retain detail in docs. Do not ask for confirmation on routine reversible edits within the mandate, but pause for destructive operations, permissions, paid services, uploads, public publishing, significant architectural pivots or decisions requiring the user's input.
6. If a blocker occurs, distinguish unavailable permission, environment constraint, external dependency, product decision or engineering failure. Record exact repro, possible alternatives and impact. Continue independent safe work where possible. No fabricated results or completion statuses.
7. Before a session ends, persist a handoff and next action in `EXECUTION_LEDGER.md`, with exact base/head and unfinished work. Do not suggest that work is running after session ends. On resume, re-read actual files and ledger, verify Git state and restart at the first unverified dependency-ready gate.
8. Release only after verification. Summarize functionality, mathematical correctness evidence, camera capability and limitations, actual human testing, security/privacy, performance, installation, known gaps, review status and release classification. Do not publish without user authorization.

A planning estimate is not a deadline or guarantee. The earlier conceptual roadmap envisioned approximately ten part-time weeks, but actual scope, implementation order and effort must be established by the repository audit. Never optimize for finishing a checklist at the expense of reliability or usability.

## 9. Final instruction — start now

Act as the Maintainer / Chief Architect. Read `AGENTS.md` and applicable existing instructions. Discover whether real subagents and isolated editing are supported. Inspect the repository and protect user changes. Establish the project ledger and assign the P1-M01 audit to the architecture agent, with an independent Reviewer 1. Perform your own final review before accepting it. Then proceed through the dependency-aware implementation roadmap, with the full review and rework cycle for every milestone. Ensure every milestone explicitly examines duplicate code, reusability, integration, test credibility and actual human usability.

The goal is a cohesive, trustworthy product: a personal speedcubing coach that also contains a reliable scanner, solver, teacher, timer and training platform. Make it genuinely useful to real people, not merely impressive in a demo. Start with evidence, preserve what works, and finish each feature end to end.

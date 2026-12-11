# Repository audit — P1-M01

Audit date: December 10, 2026. Base: `f82d7daa56c6e8bec0aba70f56e17d1d77f303b2`, branch `main`, clean initial checkout, one worktree. Author: architecture specialist; acceptance belongs to the independent reviewer and maintainer. This document inventories existing behavior; it does not accept later milestones.

## Scope and evidence

Read root `AGENTS.md` and the complete `CODEX_MASTER_PROMPT.md`; no scoped AGENTS files found using `rg --files --hidden -g AGENTS.md` excluding environments/Git. Inspected manifests/lockfiles, entry points, feature controllers/pages, domain/services, migrations, tests/fixtures and existing docs. Git history confirms previous feature commits; filenames or historic delivery claims alone do not establish current acceptance. No separate original 15-prompt document was found in tracked filenames. Existing [roadmap](ROADMAP.md), [acceptance matrix](ACCEPTANCE_TESTS.md), checkpoint reports and recent [workspace refinement](WORKSPACE_REFINEMENT.md) are retained as historical evidence.

Actual stack: React 19 / TypeScript / Vite 8 / React Router / Three.js and React Three Fiber; Python 3.12 / FastAPI / NumPy / headless OpenCV / Pillow / pinned `rubik-solver-py==0.1.1`; local SQLite. npm and uv lockfiles exist. `src/main.tsx` mounts `app/App.tsx`; `coach.main:create_app` mounts seven API routers. No tracked CI workflow, browser E2E runner, service worker or packaged desktop runtime was found. Development/preview frontend proxies `/api` to a separately running local backend. External internet is unnecessary for installed core runtime, but browser-without-backend operation is not implemented.

## Current feature inventory

Statuses describe the stated scope only: COMPLETE_VERIFIED means directly exercised by current automated evidence, not human validation or new-roadmap acceptance. PARTIAL means implemented scope falls short of the full product requirement. IMPLEMENTED_UNVERIFIED means code exists but the relevant acceptance evidence is absent. No production-readiness claim follows from green unit tests.

| Area | Status | Concrete evidence and remaining gap |
| --- | --- | --- |
| Canonical engine | COMPLETE_VERIFIED (tested engine scope) | `backend/src/coach/cube.py:CubeState`, parser/serialization/legality/frame/plans; `tests/test_cube.py` has 1,000 independent cubejs vectors and inverse round trips; `test_extended_moves.py` covers slice/wide. Preserve this authority. |
| Short and CFOP solutions | PARTIAL | `solvers/two_phase.py`, `cfop/service.py`, pipeline/registry/search verify candidates through engine; state-bound client `CubeController`. Fixed-white CFOP, unproven short solutions; no general beginner layer-by-layer solver; client cancellation does not immediately terminate server worker. |
| Camera sampling | PARTIAL | `vision/scanning.py:sample_frame/sample_face/classify`: fixed aligned nine-patch Lab sampling, six center calibration, heuristic confidence and quality rejection. No automatic face/perspective detector or temporal capture stability. No real-camera accuracy dataset established. |
| Six-face/manual entry | PARTIAL | `GuidedScan.tsx` supplies orientation prompts, selective recapture, editable net and review confirmation; `CubeExplorer.tsx` manual facelet import and engine validation. Full manual sticker-first beginner workflow, session resume and novice physical evidence need assessment. |
| Renderer and playback | PARTIAL | `CubeController.ts`, `CubeScene.tsx`, `CubeViewport.tsx`, backend animation descriptors; inverse/queue/playback/fallback component tests. No measured 60 FPS or real touch/device matrix. |
| Guided physical solve | PARTIAL | Explorer solution preview/previous/next and exact playback exist; scan transfer works. No complete physical mistake detection/recovery workflow or human first-solve evidence. |
| Learning | PARTIAL | `beginner/service.py`, `curriculum.ts`, `BeginnerAcademy.tsx`: nine connected prepared cases, backend objective/preservation checks and browser completion storage. Watching is excluded from completion. No randomized mastery or proof of first independent physical solve. |
| CFOP case intelligence | PARTIAL | `cfop/registry.py`, `search.py`, `alternatives.py`; 57 OLL/21 PLL; general protected-pair planner. Published trainer has 24 insertion cases, not conventional 41-case F2L coverage. Fixed reference, generic coded comfort costs. |
| Recording/reconstruction | PARTIAL | `TimerController.ts`, `recordings/analytics.py`, analysis/replay controllers, strict recording API inputs; camera `sessions.py` preserves gaps and operator confirmations. No arbitrary fast physical move reconstruction claim; broader import/edit and manual split workflows remain. |
| Analytics/coaching | PARTIAL | Deterministic replay/metrics and alternative verification; `ai/service.py` constructs facts and restricts selections; `ai/provider.py` optional explicitly configured loopback Ollama, bounded response/timeouts, fallback. No measured physical finger tricks or learned personalization; no unrestricted conversation. |
| Timer | PARTIAL | `PhysicalTimer.ts` injected monotonic/wall clocks; keyboard/button controls, inspection and manual save. UI explicitly applies no +2/DNF. No named sessions, penalty edits, delete/undo, Ao5/12/50/100 or random-state scramble generation. |
| Library/trainer | PARTIAL | `training/catalog.py`, `AlgorithmTrainer.tsx` uses shared case registry, verified setups/alternatives, goal-based attempts and SQLite practice saves. Missing full-text library/favorites/custom algorithms, randomized practice and spaced repetition. |
| Adaptive plans | PARTIAL | Coach ranks approved evidence-based templates and links to available exercises. Not a persisted adaptive timed session with editable time allocation/completion feedback. |
| History/progress | PARTIAL | SQLite migrations 001–003; immutable IDs, hash replay, versioned analyses, paginated history/delete, actual-data dashboard and separate physical history. Missing comprehensive export/import, goals, session/date filters and competition averages. |
| Navigation/accessibility | PARTIAL | Eight main destinations plus scan; real route components, skip link, focus restoration, noncolor facelet labels, reduced-motion fallback, error/retry states. No Settings/onboarding route or recorded screen-reader/viewport/human validation. |
| Optional local video | IMPLEMENTED_UNVERIFIED for real capture | `SolveVideoController.ts` and tests cover lifecycle/record/download. Browser-local optional silent recording; no automatic move recognition. Real camera/codec behavior unverified here. |
| Security/release | PARTIAL | Loopback run scripts, CORS list, strict inputs, frame bounds and engine verification exist. Origin authorization for mutations, dependency/license/security audit, packaged artifact and clean upgrade/offline/device evidence require gates. CORS is not authentication. |

## Reconciliation to the 24 master milestones

No old milestone is promoted automatically. The maintainer ledger is authoritative for review/integration status; this table records reusable implementation and residual work.

| Master ID | Reuse from previous work | Remaining acceptance work |
| --- | --- | --- |
| P1-M01 | README, M1A–5B reports, ROADMAP/ACCEPTANCE_TESTS, recent learning/AI/studio docs | Current audit baseline, independent spot checks and maintainer acceptance. |
| P1-M02 | `CUBE_CONVENTIONS.md`, engine/API contracts, existing ARCHITECTURE/TECHNICAL_DECISIONS | Update stale architecture claims; document real persistence/observation/solution/timing contracts and boundary tests. |
| P1-M03 | npm/uv locks, Vitest/pytest/Ruff/ESLint/tsc, seeded reference fixtures | Reproducible aggregate checks/CI and genuine E2E harness; fresh-install evidence. |
| P2-M04 | M1B engine + extended move tests, independent cubejs fixtures | Full acceptance review, metric/parser/rotation invariants, deterministic corpus coverage. |
| P2-M05 | M5A fixed-grid OpenCV/calibration | Detection/perspective/stability/device controls, supported conditions and real scan benchmarks. |
| P2-M06 | Guided scan, net correction, facelet import | Beginner manual path/recovery/resume, ambiguity/orientation cases and physical novice flow. |
| P2-M07 | M2A short/M2B CFOP/verified plans | Beginner strategy, current latency/cancellation/error regression evidence and usable selection. |
| P3-M08 | M1C renderer/controller/fallback and shared playback | Touch/direction/device/performance/manual accessibility evidence. |
| P3-M09 | Explorer solution playback/scan transfer | Complete manual physical guidance/recovery/replan and real cube tasks. |
| P3-M10 | Nine lessons with independent attempt checking | Broad recognition/mastery/resume/recovery coverage and novice validation. |
| P4-M11 | General F2L planning, 57/21 recognition, alternatives | 41 conventional F2L labels, two-look/preferences/transformation scope and acceptance review. |
| P4-M12 | Virtual capture, exact replay, experimental confirmed camera segments | Rich reconstruction import/edit/split/provenance workflow and real capture limits. |
| P4-M13 | M3 deterministic metrics/checkpoints and analysis UI | Full missing-data/DNF/non-CFOP vectors, traceable comparisons and real verified solve evidence. |
| P4-M14 | Optional constrained AI coach and deterministic fallback | Profile/goals/history adaptation, actionable tracked interventions and expert helpfulness evidence. |
| P5-M15 | Physical/virtual timers and persistence | Penalties/sessions/averages/edit/undo/import/export, timing interruption evidence. |
| P5-M16 | 102 trainer records (24 F2L + 57 OLL + 21 PLL), alternatives | Search/favorites/custom/recognition timing/spaced repetition and full case scope. |
| P5-M17 | Coach template drill links | Timed adaptive plans, pause/resume/completion and separate drill outcomes. |
| P5-M18 | Dashboard/history/practice saves | Goals/filters/averages/export/import/deletion coverage and migration round trips. |
| P6-M19 | Shared app shell/styles/controls and route tests | Resolve stale unused planned-page definitions; comprehensive navigation/design/UI review. |
| P6-M20 | Actual-data dashboard and learner completion storage | Skippable skill onboarding, editable settings/preferences and adaptive resume home. |
| P6-M21 | Focus/skip/noncolor/reduced motion/keyboard scaffolding | Automated accessibility and actual assistive-tech/responsive/device results. |
| P7-M22 | Existing bounds/guards/WAL/error tests | Profiling, corruption/quota/restart failures, security/privacy/license evidence and recovery. |
| P7-M23 | Unit/API/component fixtures and historical manual notes | Actual built-app E2E plus real beginner/casual/advanced/accessibility task results. |
| P8-M24 | Lockfiles, README setup, provenance notices | Reproducible packaging/clean install/upgrade/offline, changelog/privacy/support and independent release review. |

## Reuse and duplication review

Searches covered `CubeState`, `parse_sequence`, face maps, `plan_sequence`, clocks, `analytics`, `catalog`, storage/import/export, `localStorage`, `sessionStorage`, confidence and route call sites. Engine math belongs to `coach.cube`; frontend snapshots/animation geometry are derived, and the solver's private candidate model is reverified rather than made authoritative. Reuse `training.catalog`, registry/alternatives, `useCube`/`CubeController`, `MoveGrid`, `KeyboardControls` and `CubeViewport` across lessons/training/analysis. Shared API Pydantic models live primarily in `api/cube.py`; manually maintained TypeScript contracts/fixtures risk drift and merit P1-M02 tests rather than another model layer.

Physical stopwatch and virtual controllers intentionally differ: physical timing cannot supply virtual state, TPS or solvedness. Keep that semantic separation while sharing only proven common clock primitives if needed. Physical and camera records deliberately remain separate storage domains from complete virtual recordings. `vision.scanning.FACES`/orientation mapping mirror canonical domain conventions and need explicit contract tests. `navigation.plannedPages` and `PlannedPage.tsx` appear unused (App imports only `navigation`); stale claims must not be used as feature status. Historical architecture/risks/roadmap text contains superseded “persistence/extended notation not implemented” statements; update current contract summaries in P1-M02 without erasing history.

## Baseline and limitations

Environment: Darwin arm64, Node 22.17.1, npm 10.9.2, Python 3.12.3, local uv 0.13.7; installed environments reused, no package mutation. Commands and results are in [DEV_COMMANDS](DEV_COMMANDS.md). Frontend test PASS: 24 files / 247 tests, 23.85s, exit 0. Backend Ruff PASS exit 0. Full backend pytest PASS: 2,498 tests in 124.33s, exit 0. Maintainer frontend lint/build PASS exit 0; build emits a >500 kB chunk warning. Maintainer observed the actual production preview in a browser at loopback 4173 against a temporary DB: empty real dashboard/healthy API, Explorer R → verified 8-HTM unproven short solution → playback → solved/synchronized 3D state; lesson and timer/scan entry limitations were visible. This narrow smoke is not full E2E, physical camera, timer execution, human study, clean installation, performance or security certification. Release gaps are explicit in [RELEASE_CHECKLIST](RELEASE_CHECKLIST.md).

Test-isolation risk: many HTTP tests call `create_app()` without a temporary path and importing `coach.main` constructs the module-level app against the default `.data` database unless `CUBECUE_DB_PATH` is set. No conftest isolation was found at this base. The baseline suite passed, but app import can initialize/migrate local practice data; P1-M03 must isolate the environment before import. Do not describe the entire existing suite as user-data isolated.

Priority: approve the audit, then establish real shared contracts and reproducible checks before accepting existing engine/solver work. Keep actual camera/human gates visible; do not use their absence to fabricate pass results or block unrelated local correctness work. Dependency/order and integration statuses belong to the maintainer roadmap/ledger.

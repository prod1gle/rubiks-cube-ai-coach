# Execution ledger

## Session baseline — December 10, 2026

- Maintainer / Head of Engineering: root agent `/root`; integration and acceptance remain here.
- Base: `f82d7daa56c6e8bec0aba70f56e17d1d77f303b2`, branch `main`, initially clean; one worktree.
- Execution: real independent agents, serialized writes in this checkout. Git metadata is read-only in the supplied sandbox; use content hashes and diffs, no fabricated commits.
- Instructions read: root `AGENTS.md` and all 511 lines of `CODEX_MASTER_PROMPT.md`; no nested instruction files found in the initial inventory.
- P1 implementer: `/root/architecture`; independent Reviewer 1: `/root/reviewer`. Later phase leads receive explicit assignments at each verified dependency boundary, reusing suitable agents where appropriate. No phase is pre-approved.
- Ownership: architecture owns the new audit/specification/testing/journeys/commands/release documents; reviewer is read-only until a report path is assigned; maintainer owns this ledger, roadmap integration status, existing architecture/decisions/risks documents. Source and manifests protected during audit.
- Existing checkpoint reports are historical evidence to reconcile, not automatic acceptance under the new gates.

## Milestone register

Dependencies below describe the initial preferred sequence; implementation prerequisites and independent work paths are refined in ROADMAP.md. Hardware/human gaps remain release gates and do not prevent unrelated reviewed slices. See the master prompt for complete acceptance criteria. `NOT_STARTED` means the new acceptance cycle has not run, even when useful implementation exists.

| Milestone | Dependencies | Owner / Reviewer 1 | Status | Evidence / next action |
| --- | --- | --- | --- | --- |
| P1-M01 audit | repository access | architecture / reviewer | VERIFIED | Exact audit approved by Reviewer 1 and maintainer; see reviews/P1-M01.md and acceptance below. |
| P1-M02 contracts | M01 | architecture / reviewer | VERIFIED | Exact five hashes approved by Reviewer1; maintainer actual diff +147 tests +baseline full regression accepted. |
| P1-M03 reproducibility | M02 | architecture / reviewer | VERIFIED | Exact8file independent approval; maintainer fresh locked setup and full aggregate pass; see acceptance below. |
| P2-M04 engine | M02, M03 | cube_math / reviewer | VERIFIED | Reviewer1 approved exact6files; maintainerfull2546backend/247frontend PASS, integrated172tests PASS. |
| P2-M05 vision | M04 | vision specialists / independent reviewer | BLOCKED | M05a/b/c implementation accepted. Await user real-camera/device checks and per-condition accuracy evidence; synthetic checks do not satisfy this gate. |
| P2-M05a manual fallback | M04 | cube_math / review_final | VERIFIED | Camera-free entry and source-aware transfer. Exact independent re-review, full regression and real API smoke passed. |
| P2-M05b detected capture | M05a | vision_backend and scan_ui / scan_review | VERIFIED | Exact nine-file approval, full 295 frontend/2,567 backend regression and integrated 220 checks passed. Physical benchmark remains open. |
| P2-M05c camera devices | M05b | camera_next / scan_review | VERIFIED | Exact nine-file independent approval, maintainer full 318 frontend/2,567 backend regression passed. Real-device checks remain parent gates. |
| P2-M06 scanning | M05 | unassigned | NOT_STARTED | Exact-state manual/camera recovery and human orientation testing. |
| P2-M07 solvers | M04, M06 | unassigned | NOT_STARTED | Existing two-phase/CFOP replay, methods, cancellation, beginner method. |
| P3-M08 renderer | M07 | unassigned | NOT_STARTED | State consistency, interaction, fallback, measured performance. |
| P3-M09 guidance | M08 | unassigned | NOT_STARTED | Physical steps, correction and explicit confirmation. |
| P3-M10 curriculum | M09 | unassigned | NOT_STARTED | Existing lessons, mastery, persistence and novice testing. |
| P4-M11 CFOP | M10 | unassigned | NOT_STARTED | Recognition, alternatives, coverage and protected conditions. |
| P4-M12 recording | M11 | unassigned | NOT_STARTED | Capture provenance, reconstruction, gaps and correction. |
| P4-M13 analytics | M12 | unassigned | NOT_STARTED | Metrics evidence and missing-data truthfulness. |
| P4-M14 coaching | M13 | unassigned | NOT_STARTED | Deterministic recommendations and actionable drill follow-up. |
| P5-M15 timer | M14 | unassigned | NOT_STARTED | Sessions, penalties, averages, restart, keyboard/touch. |
| P5-M16 library | M15 | unassigned | NOT_STARTED | Catalog coverage, custom/favorites, recognition and scheduling. |
| P5-M17 plans | M16 | unassigned | NOT_STARTED | Adaptive plans, valid exercises, completion and persistence. |
| P5-M18 progress | M17 | unassigned | NOT_STARTED | Historical metrics, goals, filters, data round trips. |
| P6-M19 design | M18 | unassigned | NOT_STARTED | Cohesive navigation, working controls, responsive recovery. |
| P6-M20 onboarding | M19 | unassigned | NOT_STARTED | Skippable skill adaptation, settings and real resume state. |
| P6-M21 access | M20 | unassigned | NOT_STARTED | Keyboard, assistive technology, noncolor and device matrix. |
| P7-M22 reliability | M21 | unassigned | NOT_STARTED | Failure injection, privacy/security and measured performance. |
| P7-M23 human/E2E | M22 | unassigned | NOT_STARTED | Actual build journeys and real human/device evidence. |
| P8-M24 release | M23 | unassigned | NOT_STARTED | Independent exact-artifact review, install/upgrade/offline gates. |

## P1-M01 assignment and acceptance

Scope: documentation-only comprehensive audit and reconciliation, with no broad feature changes. Base is the clean revision above. Acceptance: every core area mapped to source/test evidence and explicit gaps; actual baseline commands/results; reuse/duplication inventory; all 24 milestones mapped; independent spot-check and separate maintainer acceptance. Browser/hardware/human tests must be identified as observed or not run.

Baseline checks underway: architecture runs frontend tests, backend pytest and Ruff; maintainer independently runs frontend lint/build and inspects actual source/contracts. Reviewer independently spot-checks source and targeted behavior. Full-suite tests are coordinated to avoid CPU contention.

Current changed paths and candidate identity will be recorded at handoff. No milestone is accepted yet. Next action: finish audit candidate, give the reviewer exact file hashes and test evidence, address findings, then perform maintainer acceptance before M02.


## P1-M01 maintainer acceptance — audit-2026-12-10

Reviewer 1 approved exact file hashes recorded in `reviews/P1-M01.md`, including final DEV_COMMANDS hash `7359c0b76bd73285dce8d383e4193381c025d4acdcfbf8ee8eacae370cd5eb4c`. Maintainer read all candidate content, inspected actual engine/API/controller/navigation/storage/analytics/scan boundaries and historical architecture, verified hashes and `git diff --check` (exit 0). No source/config/lock changes. Integration is the shared working-tree candidate on base f82d7da; no new commit claimed.

Evidence: author full frontend 247/247 and backend 2498/2498 plus Ruff pass; independent reviewer targeted backend 1155 and frontend62 pass. Maintainer lint and typecheck/build pass; actual production-browser R → verified unproven short solution → synchronized solved playback observed, with temporary DB and local servers subsequently stopped. This does not establish camera/human/release readiness.

Maintainer full regression rerun: frontend 242 passed /5 timeout failures across Explorer, Trainer, Learn in 63.36s while full backend ran concurrently. No code changed; earlier full author run passed. This is recorded as a reproducibility issue (owner architecture, P1-M03), not silently waived or evidence of a source regression. Backend maintainer rerun pending; serialized frontend rerun next. Documentation-audit acceptance requires a truthful tested baseline and gap triage, not completion of future quality gates. No affected feature/release milestone accepted on these results.

Decision VERIFIED for documentation-only P1-M01. Required next work: contract boundary M02 and reproducibility/isolation M03. Risks remain in audit/release checklist and historical RISKS; consolidate current risk ownership in M02/M03.

## P1-M02 assignment — contracts-2026-12-10

Base: f82d7da plus the exact approved audit candidate above (source unchanged). Owner architecture; independent Reviewer 1 reviewer; maintainer root. Allowed writes: existing docs/ARCHITECTURE.md and stale-status clarification docs/CUBE_CONVENTIONS.md; new cubecue/backend/tests/test_contracts.py. Protected: production code, lockfiles, fixtures, ledger/roadmap and unrelated docs. Any extra production contract change needs maintainer coordination.

Acceptance: actual dependency graph and ownership documented separately from historical proposals; existing frontend snapshot/plan fixtures roundtrip through real HTTP/engine contracts including hashes/geometry/notation/metrics; all six scan guide orientations agree the canonical geometry/order; scan validation and manual cube import agree; no schema migration or competing model. Reuse real TestClient, existing fixtures/engine/scan APIs; no new library or generated fixture churn. Compatibility exceptions for old engine version/palette are documented, not ignored indiscriminately. Run targeted contract/neighbor tests and applicable full checks; independent review and maintainer gate required. No hardware/human claim. Next: implementer completes scoped candidate and structured handoff; reviewer reads exact diff.


### M01 maintainer regression follow-up

Full backend `CUBECUE_DB_PATH=/private/tmp/cubecue-maintainer-regression.sqlite3 cubecue/backend/.venv/bin/python -m pytest cubecue/backend/tests -q`: PASS exit0, 2498 in158.83s. Then `npm --prefix cubecue test` with backend suite finished: PASS exit0,247/24files in18.93s. Earlier parallel run failure is preserved in `/private/tmp/cubecue-maintainer-frontend.log`; serial result `/private/tmp/cubecue-maintainer-frontend-serial.log`. This supports resource contention; M03 aggregate must run suites serially, preserving assertions/timeouts. Full relevant audit regressions now pass.


### M02 candidate and maintainer evidence

Candidate hashes: ARCHITECTURE446f289c4f317dd20f0c576330bb8dfe165fa70847759fa1226f3293ce5f3c18; CUBE_CONVENTIONS53473f57a9b5512265b93de6751aa72837e5a0f10e64917e00805bc977846835; test_contracts4b1726ccf6c97885f087f60ae49f49a4c57f5e75a11b12dd3edda411a8f628ac. Maintainer-authored documentation summary also submitted to non-author Reviewer1: RISKS6c843ba8f615cb8d6f73edd11ad75c3b96cdf77fe70188e4652259c2baae8f36; TECHNICAL_DECISIONSf8ce0a9e6adbd412bb7140c8a19da8742e175321966a0082c8134703a67e8f82. No production or fixture changes.

Maintainer independently read entire actual diff/new test, confirmed only palette/engine label compatibility exceptions, frame/hashes/geometry/inverses exact, no second engine/parser, all six scan guide axes tied to canonical outside-face indexing. Independent root command `CUBECUE_DB_PATH=/private/tmp/cubecue-maintainer-contracts.sqlite3 cubecue/backend/.venv/bin/python -m pytest cubecue/backend/tests/test_contracts.py cubecue/backend/tests/test_cube_api.py cubecue/backend/tests/test_cube_animation.py cubecue/backend/tests/test_vision_scan.py -q`: PASS147 in2.87s, exit0; full backend Ruff and git diffcheck PASS. Full unchanged production baseline just passed2498 backend/247 frontend with lint/typecheck/build. Reviewer1 final decision pending.


## P1-M02 maintainer acceptance

Reviewer1 APPROVE recorded in reviews/P1-M02.md on exact five candidate hashes above; maintainer verified hash agreement, whole diff, independent147-test/API geometry/scan compatibility pass, Ruff/diff checks and unchanged production full baseline2498backend/247frontend plus lint/typecheck/build. No source/fixture/migration changes, no blockers in scoped acceptance. Decision VERIFIED, integrated shared checkout on f82d7da + reviewed content hashes. Next dependency-ready gate P1-M03.

## P1-M03 assignment — foundation-2026-12-10

Owner architecture, Reviewer1 reviewer, maintainer root. Base f82d7da plus acceptedM01/M02 file hashes (source unchanged). Allowed writes: cubecue/backend/tests/conftest.py and focused isolation regression test, scripts/check.py, .github/workflows/check.yml, README.md, docs/DEV_COMMANDS.md, docs/TESTING_STRATEGY.md. Protected production app, other tests, manifests/lockfiles, source fixtures, ledger/roadmap. Coordinate scope additions first.

Acceptance: tests choose temporary default storage BEFORE coach.main import/collection even when user CUBECUE_DB_PATH is set; explicit TestClient database overrides still work; environment cleanup safe; aggregate existing lint/test/build/Ruff/pytest checks serially and fail fast with useful missing-tool errors; no hidden installs, network/AI/camera requirement or relaxed assertions/timeouts. CI uses locked installs and pinned supported runtimes, invokes same command; validate config locally and disclose remote execution unavailable. Reuse existing pytest/Vitest/real API fixture infrastructure. Root will attempt fresh locked setup/build/tests in isolated temp copy using existing caches, preserving user installations. Full browser E2E dependency absent; recorded actual browser smoke plus reproducible manual script retained, broad E2E/human/device gates remainM23, not invented. Candidate requires independent reviewer then maintainer full serial regression.


### M03 candidate / validation in progress

Frozen runtime/test SHA256: scripts/check.py5961733dc2ea3edf29e6bb2fccd95ee53c6d6d6fa856fe7f57c576a67ef22148; conftest1e7703e55d7453b3ee66d3219362a356c18f9ece5d8d75a1082352e7a2f5f649; final test_test_environment2e88a1b1fc1396b65a72aa4dc62e55e5519f151fb402fefec8456e1ff6b60834; workflow00ea45699f55831a3d10db4140c8e943594b5f4cb362e53f9bd6b211146bd6cf. Final README/command/testing/architecture evidence hashes to be captured after results.

First serial aggregate with default3frontendworkers failed245/247 (2timeouts), stopped later stages as required. One-worker standalone247 PASS53.43s; configured one-worker serial aggregate PASS frontend247/53.55s, lint/typecheck/build/backend+scriptRuff and backend2521/94.03s, exit0. No assertions/timeouts/globalVitestconfig changed. Then test-only safety improvement copied real coach package into owned probe before imports, checked package resolution before main import, and main.__file__ after import. Final2targeted isolation tests PASS1.56s; lint/diffcheckPASS. Regression failure now remains inside owned copies even if default isolation breaks. Resource-contention diagnosis remains provisional; one-worker gate mitigates measured timing sensitivity.

Maintainer fresh locked setup: /private/tmp/cubecue-clean-3qyp2wil, source/config/locks only, no userDB/environments/Git. Offline npmci276packages7s PASS, offline uvlocked30resolved/28installed freshvenv PASS. Lock hashes match source: package-lock ab711f0b2af96378deddaf20ebfa2a4382fe29cd84055a66870fde072052f0a4, uv.lock288338a56e2a2115768c6235c4b6bbd114b09793fba99380c4e4feee629776e1. Root copied exact frozen final test/runner/CI into fresh tree then launched `/private/tmp/cubecue-clean-3qyp2wil/cubecue/backend/.venv/bin/python /private/tmp/cubecue-clean-3qyp2wil/scripts/check.py`, session13960, output/private/tmp/cubecue-clean-check.log. Result pending; no M03 acceptance yet. Remote CI and full browser/human/device release gates not run.


### Continuation and Git authorization — December 10, 2026

User explicitly requested continued execution and periodic local commits/pushes to GitHub. Both root instruction files reread in full; current HEAD remains f82d7da and all working changes belong to this task. Origin resolved without credential output to github.com/prod1gle/rubiks-cube-ai-coach.git. Maintainer will checkpoint only accepted work on a codex/ branch with normal non-force pushes; no deployment/release publication is authorized. Git write/network escalation will be used where sandbox requires it.

Fresh final M03 aggregate finished PASS exit0: frontend247/24files, all configured lint/typecheck/build stages, backend2521/106.16s. Exact runtime/test hashes unchanged; final DEV_COMMANDS evidence-only update submitted for independent review. Architecture specialist reported an actual usage limit after its handoff, so maintainer filled final observed result fields; no further implementation has started. Reviewer1 final report requested. Next: accept exactM03 if independently approved, checkpoint/push, then P2-M04 if specialist/reviewer capacity is available; otherwise preserve explicit handoff and no fabricated continuation.


## P1-M03 maintainer acceptance — exact final candidate

Reviewer1 APPROVE exact eight hashes in reviews/P1-M03.md, including final DEV_COMMANDS0e96479cf69bf4de989b2c2567b56dfed7c383c50f08e8f5f4afd70e17bc76fd. Maintainer read actual complete code/test/workflow/doc changes and independent report, checked scope/reuse/compatibility and candidate identity, reproduced fresh locked setup and all six aggregate gates on final runtime/test content. PASS exit0: frontend247/44.48s, backend2521/106.16s, frontend/backend/script lint and typecheck/build. Independent reviewer32targetedtests, safe negative mutation and real runner failfast17 also PASS. No production/schema/dependency/fixture changes or new unsupported UI claims.

Decision VERIFIED: reviewed content integrated in shared checkout; phase1 all3milestones accepted. Existing optional3worker timing sensitivity and provisional cause remain QA/P7-M22 follow-up; standard one-worker serial gate passed repeatedly including fresh environment. Hosted CI, browser E2E, camera/human/device/security/packaging release gates remain open. No release readiness claim. Next dependency-ready milestone P2-M04.

Git checkpoint: dedicated branch codex/roadmap-foundations created safely after successful origin fetch; origin/main and startingHEAD had no divergence. User authorized periodic commits/pushes. Checkpoint acceptedP1M01–M03 now, verify remote receipt and CI, record exact commit/hash; no forcepush/deploy. Subsequent milestone checkpoint follows same review gates.


## Checkpoint and P2-M04 assignment

P1 checkpoint committed6e5334085b08eed66ef6db2d764ac6ae01ea142d and pushed successfully to origin/codex/roadmap-foundations; local/remote hashes match, clean at push. GitHub workflow run48685475113 started for that exact commit, statusIN_PROGRESS when first checked: https://github.com/prod1gle/rubiks-cube-ai-coach/actions/runs/48685475113. Watch in current session; no deployment.

M04 BASE exact6e5334085b08eed66ef6db2d764ac6ae01ea142d, prerequisitesM01/M02/M03 VERIFIED. Specialistcube_math, Reviewer1reviewer, maintainerroot. Isolatedbranchcodex/p2-m04-engine in /private/tmp/cubecue-p2-m04-engine. Allowed source paths: backend/src/coach/cube.py, analysis/service.py, cfop/alternatives.py, vision/scanning.py (authoritative FACES import only), new tests/test_cube_properties.py; docs/CUBE_CONVENTIONS.md limited engine acceptance/simplification notes. Protected fixtures/manifests/locks/otherfeatures, all ledger/roadmap, rootmaincheckout. Reuse immutableengine/parser/_moves and frozen independentcubejs/reference tests, existing simplified-result callers. Consolidate adjacent identical-action simplification through typed enginefunction and compatible imports, preserving original executed metrics. Add3000distinctdirectlegalcubie states with fixedseed and all24frames/mixed54actions, roundtrip/inverse/parser/hash/simplification checks plus malformed/typed input and deterministic public randommove scramble validation. No globaloptimality/randomstate claim. No unrelated rewrites/migrations. Implementer targetedchecks+handoff, independent exactdiff review/rework, maintainer full aggregate and integration required. No commit/push by implementer; maintainer owns approved checkpointing.


### P1 GitHub check result

GitHub run48685475113 completed SUCCESS for pushed6e5334085b08eed66ef6db2d764ac6ae01ea142d, verified using gh run view (statuscompleted/conclusionsuccess). This is actual hosted Ubuntu workflow evidence in addition to local fresh-cache setup. Link: https://github.com/prod1gle/rubiks-cube-ai-coach/actions/runs/48685475113. It does not certify camera/device/human/release gates.


### M04 implementation handoff

Isolatedcandidate six-file manifestSHA2566fdcd31ad900abfc83f186d81e71b879fa65ee785186683a245bc155d6a24221 on base6e53340; files cube.py, analysis/service.py, cfop/alternatives.py, vision/scanning.py, tests/test_cube_properties.py, docs/CUBE_CONVENTIONS.md. Scope exactly allowed. Reused _moves/parser/formatter; aliases preserve existing simplify callers, no state/schema/metric/version/fixture/dependency changes. Scanner imports canonicalFACES. Independent golden cubejs/sticker matrices retained.

Author final25newtests PASS15.08s; corpus3000distinctdirectlegalpositions seed0xC0BE04 all24frames/all54actions, exact plan replay, conversions/hash/inverse/simplification and malformed/typed inputs;100deterministic20outerturnscrambles. Existing nine-file consumer/engine suite1738PASS82.89s; entirebackendRuff/diffcheckPASS. Two new brittle docstring wording assertions were removed after maintainer test-credibility feedback; substantive scramble assertions remain and existing tests unchanged. Reviewer independently inspected finalexactdiff/hash and is running targeted new+independent-oracle/consumer checks, session61496. Root will run fullaggregate only after independent targeted completion to avoid contention, then integrate exactapprovedfiles and checkpoint/push. No M04 acceptance yet.


## P2-M04 maintainer acceptance and integrated verification

Reviewer1 APPROVE exact six-file hashes in reviews/P2-M04.md plus supplemental DEV_COMMANDS7f65dc3eae98847fab3c1b082e9abab6a9383c20e22a2707693ced52315c7a46. Maintainer independently read whole production/newtests/doc diff, verified baseline compatibility, reuse and original executed metric separation. Full configured aggregate run in isolated candidate worktree PASS exit0:247frontend/52.40s,2546backend/112.63s, all configured ESLint/Ruff/typecheck/build gates. Log/private/tmp/cubecue-m04-maintainer-check.log. No snapshot/lock/migration/renderer contract change, no mathematical optimality or real-camera claim.

Maintainer verified root integration targets had no local changes, copied ONLY six exact approvedfiles with before/after SHA256 checks, and reran integrated newproperties+contracts+cubeAPI+animation+vision:172PASS12.16s exit0; fullbackendRuff/diffcheckPASS. Rootruntime imports now use the same reviewed helper via both legacyaliases, and scannerfaceorder matchesengine. All M04 criteria met through retained independentoracle/illegal-state/allgrip tests plus3000distinctseededcorpus. Decision VERIFIED on exact integrated hashes; next checkpoint commit/push and watchCI.

## Next scoped milestone refinement — P2-M05a

M05explicitly requires camera-free manual workflows. First implement reviewed submilestoneM05a 'Manual fallback and observation provenance', reusing the existing scanreview/editor/API to provide complete manual6faceentry. This is the same manual-entry component that laterM06willreuse, without auto-accepting M06. Existing fixed-grid camera capture remains available; M05b sharedperspective/detection/stability and actual supported-device/accuracy benchmarks remain open. ParentM05 is not VERIFIED until full criteria pass. This ordering preserves the mandatory manual core while real-camera evidence is unavailable; no user goal or review gate is waived.

ProposedM05a acceptance afterM04checkpoint: /scan offers immediate manual entry with48unknowns+fixedcenters, existing canonicalorientationguide, noncolorlabels, completionblocking, selectivecorrection/undo and review invalidation, enginelegalityvalidation, errorsretaininput, stale/cancel/unmountsafe. Sharedstickereditor avoids copyingcameraUI. Discriminated manual-entry/camera-scan transfer: manual data has no calibration/confidence and cannotenablecamera-session creation or calibrated resync; legacycamera transfers still work. Explorer reads either source but revalidates facelets throughengine. No backendmath/storage migration or newstack. Tests include no-camera/denialfallback, incomplete/legal/impossible data, recovery/undo, stalevalidation, storagefailure, legacycompatibility and trackingexclusion; maintainertests actual built-app manual→verifiedsolve without camera. Full physical/novice/device acceptance remains open. Await exact assignment/worktree aftercheckpoint.


## P2-M05a assignment — manual fallback and observation provenance

Base7b37ef3b2202691b4bf300d04042e42f1207c08d, acceptedM04checkpoint pushedsuccessfully (newCIrun48688119227inprogress). Specialistcube_math / Reviewer1reviewer / maintainerroot. Isolated /private/tmp/cubecue-p2-m05a-manual-entry branchcodex/p2-m05a-manual-entry. Allowed: frontend features/vision/GuidedScan.tsx, new shared StickerEditor.tsx, scanTransfer.ts, limited CameraTracking.tsx calibration-required copy/guards; cube/CubeExplorer.tsx transfer reader/copy; corresponding focused/new tests; docs/MILESTONE_5A.md or new docs/MANUAL_ENTRY.md with no duplicate specification. Protected backendproduction/migrations/fixtures/manifests/locks/styles/unrelatedUI/ledger/roadmap/rootcheckout. Coordinate scope additions first.

Acceptance and non-goals match prior refinement: immediate manual route within/scan,48unknowns+fixedcenters, allface/sticker noncolorlabels and existingguide; incompleteblocking, review+undo/correction invalidation, enginevalidationretainsdraftonerror, safe abort/stalereply and camera cleanup onmodeswitch. One shared editor with optional genuinecameraannotations. Camera-scan/manual-entry discriminated transfer in existingstoragekey; central readCubeEntry forExplorer, camera-onlyreadScan acceptslegacycameraentries. Manual entry carries no calibration/confidence and cannotenabletrackingcreate/calibratedresync. Explorer revalidates facelets. Storagefailure is actionable without losing input. No fakecameraaccuracy or parentM05/M06 completion. Targetunit/component +actualbuiltbrowsermanual→verifiedsolve, no cameraconsentrequired. Rootfullgate, independentreview and maintainerintegration beforecheckpoint/push. No sourcecommits/pushes by implementer; rootownsacceptedcheckpoints.


## Explicit stop boundary and integration authorization

User requested: finish current milestone, merge everything with main, push, then pause. Current milestone is the scopedP2-M05a manualfallback/observationprovenance slice. Complete implementation→independentreview→maintainerUI/fullregression→integration forM05a only; do not startM05b or another milestone. Rootwillfetch/reconcileorigin/main without overwritinguserwork, merge acceptedcheckpoints into main (fastforwardwherepossible), pushnormally, verifyGitHubreceipt/CI, persist finalpausedhandoff and stop. This authorizes main integration/push, not deployment/release. FullM05camera/hardware and allremainingmilestones stayopen. Allactiveagents notifiedofstopboundary.


## December 11 continuation

The user asked to resume, keep publishing reviewed checkpoints, and merge to `main`. They asked to stop using ChatGPT Work for screen inspection and to record manual steps for them. This continuation uses automated component tests, a real API smoke test, and source checks. The [manual test checklist](UX_USER_JOURNEYS.md#manual-test-checklist) records the visual and physical checks and identifies the parent milestone gates.

The cube-engine checkpoint `7b37ef3b2202691b4bf300d04042e42f1207c08d` passed [GitHub Actions run 48688119227](https://github.com/prod1gle/rubiks-cube-ai-coach/actions/runs/48688119227). The M05a re-review approved the revised 11-file candidate after the neutral sticker background resolved the contrast finding. The independent targeted run passed 71 tests on an unchanged rerun after initial timing failures. See the [review record](reviews/P2-M05a.md). The maintainer ran the full regression on the identical candidate. A separate real FastAPI smoke test passed rejection of an impossible edge flip, manual validation and Explorer import of the same known scramble, and verification and replay of the returned 8-HTM plan to solved.


## P2-M05a maintainer acceptance and pause point

The maintainer independently reviewed the final source, tests and documentation. Unfilled sticker numbers use source colors with a computed 13.43:1 contrast ratio. Manual entry begins with unknown stickers, preserves the draft on validation errors and sends the exact reviewed colors through canonical validation. Its transfer cannot provide camera calibration or enable calibrated camera recovery. Explorer revalidates the transferred state.

`cubecue/backend/.venv/bin/python scripts/check.py` passed in the isolated candidate worktree on macOS arm64, Node 22.17.1 and Python 3.12.3. All 282 frontend tests (66.48 seconds), 2,546 backend tests (108.43 seconds), lint, typecheck and production build passed. The existing bundle size warning remains. The 11 approved candidate files were copied onto the same base and verified against the independent SHA-256 list. `git diff --check` passed. The initial independent timing failure remains recorded in the review.

Decision: **VERIFIED for the camera-free fallback submilestone.** The component and API checks cover the implementation. The [manual test checklist](UX_USER_JOURNEYS.md#manual-test-checklist) holds visual usability follow-ups and the physical checks required for the parent milestones. This checkpoint is the requested pause point after fast-forward integration to `main`. Resume from this checkpoint only when asked. The next implementation slice is P2-M05b detection, perspective correction and temporal stability. P2-M05 still needs its physical accuracy evidence.

## P2-M05b assignment

Base `48607b947680223be4ac3f6e6b3ea3efc7da8aa1` from local and remote `main`. The prior [GitHub Actions run on main](https://github.com/prod1gle/rubiks-cube-ai-coach/actions/runs/48895938403) passed. Implementation worktree `/private/tmp/cubecue-p2-m05b`, branch `codex/p2-m05b-detected-scan`. Backend owner `/root/vision_backend` has the vision geometry, sampling/tracking, API and focused backend tests. Frontend owner `/root/vision_frontend` has Guided Scan, camera capture lifecycle and focused frontend tests. Their paths are disjoint. Maintainer owns shared contracts, journey/checklist/roadmap updates and Git integration. `/root/vision_reviewer` is independent and writes the review record after verifying the candidate. Existing cube rules, unrelated features, manifests and locks are protected.

Acceptance for this slice: reuse the tracker’s perspective detector while preserving its behavior. The detected scan mode collects three fresh frames after an explicit capture, rejects ambiguous geometry, poor quality and unstable pose or colors, and keeps existing guided review and canonical validation. The aligned and camera-free methods remain independent choices. The new local burst API bounds bytes, frames and timestamps and never persists the burst. Preserve reviewed captures on an abstention and prevent a stopped capture from applying a late result. Synthetic geometry and UI tests, compatibility checks, independent review and full regression are required. Real camera and human results remain required for the parent milestone.

The user asked to continue through the full roadmap, merging reviewed checkpoints to GitHub. No screen analysis. Preserve the physical test gate and proceed with independently reviewable work whenever its prerequisites are satisfied.

### December 12 resumed review

The previous runtime's agents are no longer active. Actual worktree edits and Git were rechecked against the baseline; root retains only its documentation changes. Backend handoff was recovered and all five exact SHA-256 hashes confirmed. Fresh specialist `/root/scan_ui` inspected and finished the four frontend files, fixing three missing error-cause lint errors and a canvas mock overload type without changing test assertions. Fresh independent `/root/scan_review` reviews the whole nine-file candidate and pending architecture/decision/risk/checklist docs; no inherited review approval is assumed.

Backend author evidence: 240 targeted optical/API/legacy scan/tracking/contract tests passed. Fresh independent reproduction: 240 passed in 5.31 seconds, exit 0. Frontend author: 60 vision tests passed in 15.41 seconds; final 13 new tests, ESLint and typecheck passed after the cause/mock fixes. Root separately read the complete production changes and new tests, confirmed exact hashes, and checked geometry reuse, all-pair stability, byte limits, transient-frame privacy, stream-lifetime cancellation and legacy behavior. Full aggregate and independent final approval remain required before integration.

Read-only specialist `/root/camera_next` identified the next implementation slice: explicit camera selection, device enumeration/recovery and actual resolution reporting using the existing hook. Prevent calibration mixing across selected devices, retain automatic-camera tracking compatibility and manual drafts. No next-slice edits are authorized until M05b is accepted. Physical accuracy, browser/device performance and human usability are NOT RUN and remain visible on the checklist.

### P2-M05b maintainer acceptance

Reviewer 1 `/root/scan_review` approved all nine exact source/test hashes and five supplemental document hashes in [P2-M05b review](reviews/P2-M05b.md). Maintainer independently read the complete production changes, new tests and neighboring scan/transfer/tracking contracts; checked default tracker compatibility, shared geometry/sample semantics, uncertainty preservation, JSON bounds, abort generations and transient-frame handling. No engine, schema, migration, dependency or fixture changes. The new tests exercise actual OpenCV and HTTP for an asymmetric six-face perspective scan through canonical validation; they establish controlled correctness, not physical accuracy.

Full configured regression on the identical candidate: `cubecue/backend/.venv/bin/python scripts/check.py` in `/private/tmp/cubecue-p2-m05b`, macOS arm64 / Node 22.17.1 / Python 3.12.3, **PASS exit 0**. All 295 frontend tests in 47.47 seconds, 2,567 backend tests in 105.76 seconds, ESLint, TypeScript/production build, backend and runner Ruff passed. Existing large-bundle warning remains. Log: `/private/tmp/cubecue-m05b-maintainer-check.log`.

Root verified all nine integration targets were unmodified, copied only approved files and matched every SHA-256. Integrated `test_detected_scan.py`, `test_contracts.py`, `test_tracking.py`: **220 passed in 3.39 seconds**, exit 0; `git diff --check` passed. Supplemental document hashes match independent review. Decision **VERIFIED for this implementation slice**, integrated on base `48607b9` with exact hashes in the review. Parent M05 remains IN_PROGRESS: camera selection/recovery and real physical accuracy/human checks remain. Next: commit, push and merge this reviewed checkpoint to main; verify GitHub CI; assign P2-M05c from the resulting main revision. No screen analysis or release claim.

### P2-M05b Git checkpoint / P2-M05c assignment

Committed `c2a29947cfc55c346e058bf09c521a9eca6fee11` on `codex/p2-m05b-integration`, pushed feature branch, fast-forwarded `main` and pushed it normally. Local and remote main hashes match; checkout was clean. [GitHub main run 48935188697](https://github.com/prod1gle/rubiks-cube-ai-coach/actions/runs/48935188697) started on that exact commit; result pending at assignment.

M05c BASE is that main revision; dependencies M05a/b VERIFIED. Specialist `/root/camera_next`, independent Reviewer 1 `/root/scan_review`, maintainer root. Branch `codex/p2-m05c-camera-devices`. Serialized source editing in the root checkout avoids copying environments or overlapping worktree changes. Specialist owns only `cubecue/src/features/vision/useCamera.ts`, `GuidedScan.tsx`, two new focused device tests and necessary existing vision mock compatibility changes. Root owns docs/ledger/roadmap and Git; backend, manifests, locks, storage and unrelated source protected. Reviewer is read-only except its assigned report.

Acceptance: enumerate video inputs without opening a camera, explicit select/refresh, useful errors and automatic-camera/manual fallback if enumeration is unsupported. User Start requests the exact selected device, audio disabled; preserve existing tracking default. Refresh on device changes without auto-opening. Report actual stream dimensions when available. Pin source identity after the first accepted observation; restart requests the same exact device, never substitutes another silently. Preserve captures for same-camera recovery; changing source requires explicit new camera scan, which clears camera captures/review but preserves the manual draft. An unidentified source can finish on its original stream, but cannot append a restarted stream without deliberate reset. Stop/hide/disconnect/unmount/late-grant safety retained. No device ID persistence, raw image storage, new dependency or hardware accuracy claim. Focused behavior/error/lifecycle/source-mixing tests, independent review, full regression and maintainer integration required. Manual real-device selection/disconnect/reopen checks will be appended to the checklist.

M05c maintainer draft findings returned to the author: device enumeration losing capability during a pending refresh can leave refreshing stuck; clear it and cover the race. More seriously, the existing tracking measurement workflow retains whole `capture()` returns. Additive source/signal fields would therefore enter its JSON export, leaking transient device identity and changing the dataset schema. Scope explicitly extended to one projection fix in `CameraTracking.tsx` and a `CameraTracking.test.tsx` export regression: retain only image and timestamp. No other tracking changes authorized. Independent reviewer notified; these findings must be resolved and re-reviewed before acceptance.

GitHub run `48935188697` for main `c2a29947cfc55c346e058bf09c521a9eca6fee11` completed **SUCCESS**, verified by `gh run watch --exit-status` (exit 0); all setup, locked install, aggregate checks and cleanup steps passed. This adds hosted Ubuntu evidence for M05b. M05c manual checks have been requested, with an explicit instruction to wait for its merged revision before testing this actively edited checkout; no physical result has been supplied or assumed.

M05c author handoff: nine files frozen on the assigned base, 23 additional behavioral tests; full vision **83 passed in 16.39 seconds**, ESLint, `tsc -b` and diff check passed. Both maintainer draft findings were fixed with regressions. Initial lint/type failures in the new test harness and effect scheduling were corrected without disabling rules or assertions. Generation invalidation remains during unmount; initial enumeration runs in a guarded microtask. Reviewer 1 independently verified hashes and is reproducing the full vision/lint/type checks; maintainer has read the complete production and focused test changes. No acceptance yet.

Read-only M06a discovery by `/root/scan_ui`: current successful recapture hides the proposal, then recalibration resets all camera corrections/undo, losing unrelated deliberate edits. Repeated calibration also resets them. Next scoped recovery fix should preserve explicit corrected colors on other faces, discard only the successfully replaced face's corrections, overlay retained corrections on the new global classification, and clearly reset edit history so undo cannot resurrect obsolete sampled data. Failed/cancelled capture should preserve the complete prior review; generic Cancel currently invalidates confirmation/validation unnecessarily. Add contextual per-face rescan navigation without auto-opening permission and preserve M05c source restrictions. Tests must cover new calibration, edit-then-restore intent, affected-face replacement, undo boundary, failure/cancel and final exact canonical validation. No M06 implementation or acceptance has occurred. After M05c is merged, pause at the real-camera evidence gate for user results before advancing the affected parent phase; do not present synthetic tests as physical support.

### P2-M05c maintainer acceptance and manual-test boundary

Reviewer 1 `/root/scan_review` approved the exact nine source/test files plus three supplemental documents in [P2-M05c review](reviews/P2-M05c.md), independently reproducing **83 vision tests in 14.22 seconds**, ESLint, TypeScript and diff checks. Root matched all 12 hashes, independently read the complete production/new-test changes and compatibility mocks, and verified both previously returned findings: refresh recovery and explicit export projection. Reuse/cross-phase audit covered every capture consumer, tracking default constraints, manual drafts/undo, shared calibration/validation, cancellation generations, and absence of device IDs in persistence/request/export boundaries. No backend, dependency, migration or generated fixture change.

Maintainer `cubecue/backend/.venv/bin/python scripts/check.py` on the exact frozen root candidate, macOS arm64 / Node 22.17.1 / Python 3.12.3: **PASS exit 0**, all **318 frontend tests in 47.03 seconds**, **2,567 backend tests in 95.82 seconds**, configured lint, typecheck and production build. Existing bundle warning remains. Log `/private/tmp/cubecue-m05c-maintainer-check.log`. Serialized root ownership means the reviewed candidate is the integrated checkout; no separate source copy or user changes were overwritten. Decision **VERIFIED for the M05c implementation slice**, on base `c2a2994` plus the exact approved hashes. Commit/push and fast-forward main are the final Git checkpoint actions; post-merge identity and hosted CI must still be recorded/checked.

**Pause boundary requested by the user:** after this approved checkpoint reaches main, stop for the [manual checklist](UX_USER_JOURNEYS.md#manual-test-checklist): detected known-scramble scan, abstention/recovery, camera selection, unplug/reopen and recording indicator. Ask for browser/camera/cube, first-pass reference match, retries/corrections/errors in text; no screenshots or raw frames required. The larger predeclared benchmark remains required for parent M05 acceptance. No real result is assumed. Parent M05 is BLOCKED on this evidence, not VERIFIED; phases 3–8 and remaining milestones remain open. Resume by reading this ledger/reviews, checking Git and user results, triaging physical findings, then assigning the concrete M06a recovery slice from the new main revision. Do not restart accepted work or claim background implementation after pausing.

### Final integrated checkpoint

M05c committed `ede9667a4044591d54617060ffe971d88f4d38da`, pushed `codex/p2-m05c-camera-devices`, re-fetched unchanged remote main, fast-forwarded and pushed main normally. Local/remote main matched that exact commit and the checkout was clean. Post-merge all 12 approved source/test/supplemental-document hashes matched; integrated camera-device/scan-device/tracking suite **29 passed in 3.42 seconds**, exit 0. [GitHub main CI run 48936234445](https://github.com/prod1gle/rubiks-cube-ai-coach/actions/runs/48936234445) started on this exact runtime/test commit; it was IN_PROGRESS when this documentation bookmark was written. The bookmark changes only this ledger; source/test identity remains the independently reviewed checkpoint. Query hosted run status on resume if no later user-facing result is available. No live source changes, pending implementation agent edits, screen analysis or supplied physical-test results remain. Next action is the manual checklist and feedback triage; M06a findings/design above are durable and unimplemented.

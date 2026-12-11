# User journeys and validation record

Current route inventory: `/` dashboard, `/learn`, `/live-solve`, `/cube-explorer`, `/coach`, `/solve-analysis`, `/algorithm-trainer`, `/history`, `/scan`. `App.tsx` provides skip-to-content, route focus and unknown-route recovery. Source walk and existing component tests support integration intent; they do not establish real user task success.

| User/task | Current route path and useful reuse | Missing evidence/work |
| --- | --- | --- |
| First-time solver | Home → Learn; nine written lessons, prepared examples and virtual objective checks; Scan → Explorer alternative | Skippable skill onboarding, full manual first-solve orientation/recovery, actual novice completing a physical solve without assistance. |
| Casual scan/solve | Scan captures each oriented face → review/edit/validate → Explorer preview/step | Denial/manual-first path discoverability, rotated-face mistakes, selective recovery on real stickered/stickerless cubes. |
| Intermediate practice | Trainer selects F2L/OLL/PLL → inspect alternative → hide/reveal/demo → own attempt | Full 41 F2L convention, randomized mastery/spacing, preference retention and human case recognition usefulness. |
| Advanced session | Solve Studio physical/virtual mode → save → History/analysis → Coach → drill link | Immediate timer usability, penalties/session averages, reconstruction import/manual splits, tracked drill outcome. |
| Competitive plan | Coach uses actual saved virtual evidence and coded ergonomic alternatives | Editable 20-minute adaptive plan, richer sufficiently timed capture, expert helpfulness evaluation. |
| Camera denied/offline | Guided Scan offers manual sticker entry. Explorer also accepts facelets. The local API validates states and supplies verified plans. | Actual network-disabled built-app run and denial flow. |
| Returning user | SQLite saved results/history, browser course completion, session transfer for scratch analysis | Comprehensive resume/preferences/export/import/delete; scratch Explorer state is transient, and video must be downloaded before exit. |
| Accessibility user | Named buttons, skip link/focus, keyboard controls, labeled facelets, low-motion/2D fallback | Screen-reader tasks, text scale/contrast and small/large/touch layouts measured on supported devices. |

Recovery requirements: retain accepted state on invalid input; let users undo a move or recapture a face; keep manual confirmation explicit; never infer physical completion from virtual replay; show unavailable evidence and retry paths; preserve completed records across tested failures. Camera uncertainty pauses verified physical-state claims while timing can continue.

Result template for each real session: anonymous participant skill group; date; device/browser/cube; lighting/connectivity; starting state; task; success/partial/failure; assistance; observed errors/confusion; time if useful; feedback; severity; owner/fix milestone; retest result. Collect no identifying video or personal data without consent.

P1-M01 author result: SOURCE WALK ONLY. No new live browser walk, assistive-technology session, representative human participant or real cube/camera task performed by the architecture author. Existing historical manual notes remain historical. The maintainer/reviewer may append their independently observed results with date/revision; absence remains a release gate.

Maintainer live-browser observation (December 10, 2026, base f82d7da): production preview on loopback 4173, temporary audit DB; empty dashboard and connected API; Explorer R → verified short plan (8 HTM, unproven) → play → solved/synchronized state with rendered 3D; Learn entry shows prepared-case limitation; physical timer entry discloses absent +2/DNF; scan entry requires camera/raw facelet fallback elsewhere. No physical camera permission, stopwatch run, human participant or assistive-technology test. This is a narrow actual-app smoke, not completion of the journey matrix.

## Manual test checklist

Use the local app with the frontend and API running. Record the browser, device, cube type, result, and any step that was confusing. A short text report is enough.

- [ ] **Camera-free solve (P2-M05a usability follow-up).** Open Guided Scan and choose **Enter colors without a camera**. Verify that no permission prompt appears, the 48 blank sticker numbers are easy to read, and the six center colors are fixed. Enter a known scrambled 3×3, follow the neighboring-center directions, review, validate, and load it into Explorer. Request a solve and check that playback reaches a solved cube.
- [ ] **Correction and keyboard use (P2-M05a usability follow-up).** Change one sticker to the wrong color, review, and validate. Verify the app keeps all entries when validation fails. Correct the sticker, check that the review checkbox clears, and use **Undo last sticker edit** to verify the wrong color returns. Reapply the correction to continue. Use Tab and the arrow keys on a few sticker controls and check that focus stays visible.
- [ ] **Physical scan and recovery (required for P2-M05 and P2-M06 acceptance).** After the detector update is available, scan a known scramble on a stickered cube and a stickerless cube. Try diffuse light and one difficult condition such as glare or tilt. Record whether the result matched the exact starting state, how many faces needed recapture, and whether an uncertain result stayed open for correction. Deny camera access once and confirm you can still enter colors manually. These spot checks complement the defined, larger accuracy benchmark.

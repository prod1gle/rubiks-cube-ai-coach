# User journeys and validation record

Current route inventory: `/` dashboard, `/learn`, `/live-solve`, `/cube-explorer`, `/coach`, `/solve-analysis`, `/algorithm-trainer`, `/history`, `/scan`. `App.tsx` provides skip-to-content, route focus and unknown-route recovery. Source walk and existing component tests support integration intent; they do not establish real user task success.

| User/task | Current route path and useful reuse | Missing evidence/work |
| --- | --- | --- |
| First-time solver | Home → Learn; nine written lessons, prepared examples and virtual objective checks; Scan → Explorer alternative | Skippable skill onboarding, full manual first-solve orientation/recovery, actual novice completing a physical solve without assistance. |
| Casual scan/solve | Scan captures each oriented face → review/edit/validate → Explorer preview/step | Denial/manual-first path discoverability, rotated-face mistakes, selective recovery on real stickered/stickerless cubes. |
| Intermediate practice | Trainer selects F2L/OLL/PLL → inspect alternative → hide/reveal/demo → own attempt | Full 41 F2L convention, randomized mastery/spacing, preference retention and human case recognition usefulness. |
| Advanced session | Solve Studio physical/virtual mode → save → History/analysis → Coach → drill link | Immediate timer usability, penalties/session averages, reconstruction import/manual splits, tracked drill outcome. |
| Competitive plan | Coach uses actual saved virtual evidence and coded ergonomic alternatives | Editable 20-minute adaptive plan, richer sufficiently timed capture, expert helpfulness evaluation. |
| Camera denied/offline | Explorer accepts facelets; local backend supplies verified plans; Learn/timer/history use local services | Actual network-disabled built-app run and denial flow; no browser-only backend-free claim. |
| Returning user | SQLite saved results/history, browser course completion, session transfer for scratch analysis | Comprehensive resume/preferences/export/import/delete; scratch Explorer state is transient, and video must be downloaded before exit. |
| Accessibility user | Named buttons, skip link/focus, keyboard controls, labeled facelets, low-motion/2D fallback | Screen-reader tasks, text scale/contrast and small/large/touch layouts measured on supported devices. |

Recovery requirements: retain accepted state on invalid input; let users undo a move or recapture a face; keep manual confirmation explicit; never infer physical completion from virtual replay; show unavailable evidence and retry paths; preserve completed records across tested failures. Camera uncertainty pauses verified physical-state claims while timing can continue.

Result template for each real session: anonymous participant skill group; date; device/browser/cube; lighting/connectivity; starting state; task; success/partial/failure; assistance; observed errors/confusion; time if useful; feedback; severity; owner/fix milestone; retest result. Collect no identifying video or personal data without consent.

P1-M01 author result: SOURCE WALK ONLY. No new live browser walk, assistive-technology session, representative human participant or real cube/camera task performed by the architecture author. Existing historical manual notes remain historical. The maintainer/reviewer may append their independently observed results with date/revision; absence remains a release gate.

Maintainer live-browser observation (December 10, 2026, base f82d7da): production preview on loopback 4173, temporary audit DB; empty dashboard and connected API; Explorer R → verified short plan (8 HTM, unproven) → play → solved/synchronized state with rendered 3D; Learn entry shows prepared-case limitation; physical timer entry discloses absent +2/DNF; scan entry requires camera/raw facelet fallback elsewhere. No physical camera permission, stopwatch run, human participant or assistive-technology test. This is a narrow actual-app smoke, not completion of the journey matrix.

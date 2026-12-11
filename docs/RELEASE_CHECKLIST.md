# Release checklist

Classification at audit base `f82d7daa56c6e8bec0aba70f56e17d1d77f303b2`: DEVELOPMENT BUILD. No release candidate/artifact has been accepted under the new master roadmap. This is a gate list, not a report of future tests already passed.

| Gate | Evidence/status at P1-M01 | Responsible milestone |
| --- | --- | --- |
| Exact milestone independent reviews plus maintainer integration | Pending new ledger/review cycle; old delivery notes are not automatic approval | All |
| Mathematical invariants/independent reference replay | Existing seeded fixtures; baseline 2,498 backend tests PASS | P2-M04/M07 |
| Honest supported solver methods and cancellation/error recovery | Short/fixed-white CFOP implemented; universal beginner solver and acceptance gaps remain | P2-M07/P3-M09 |
| Scan accuracy and physical six-face orientation | Synthetic tests only in present audit; real conditions/sample counts not established | P2-M05/M06 |
| Physical guidance and beginner usability | Nine prepared virtual lessons; no new real novice evidence | P3-M09/M10/P7-M23 |
| Full training/timer/data feature scope | Penalties/averages/sessions/spaced repetition/export/import/goals gaps | P5-M15–M18 |
| Actual built-app E2E, offline, restart and migration | Narrow maintainer built-preview solve smoke PASS; no browser E2E harness; local backend required | P1-M03/P7-M23/P8-M24 |
| Accessibility and device matrix | Scaffolding exists; screen-reader/touch/responsive checks pending | P6-M21 |
| Performance budgets on named devices | 60 FPS/latency/resource targets unmeasured by audit | P7-M22 |
| Security/privacy/licenses/dependencies | Strict inputs/CORS/bounded local provider present; comprehensive audit and origin policy pending | P7-M22 |
| Packaging/clean install/upgrade/rollback | README/locks available; standalone packaged artifact and full upgrade flow pending | P8-M24 |
| Beginner/expert quick starts and troubleshooting | Existing README/feature docs reusable; release-specific docs pending | P8-M24 |
| Exact artifact independent release review | NOT RUN; required before release classification changes | P8-M24 |

Supported environment evidence currently available: local macOS Darwin arm64 tooling above; browser/device/camera support matrix remains unverified. No certification, 95% scan success, 60 FPS, arbitrary high-speed tracking or competition timing/scramble compliance is claimed. Optional camera tracking stays experimental and physical stopwatch solvedness stays self-reported.

Rollback/recovery gate: retain a consistent SQLite backup before any future destructive migration, document supported schema rollback/restore and test on temporary copies; preserve original immutable recordings and algorithm/analysis versions. No rollback procedure is certified by this audit. No deployment, publication, tagging or distribution is authorized by a green local test run.

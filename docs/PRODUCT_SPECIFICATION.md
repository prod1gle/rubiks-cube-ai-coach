# Product specification

Authority: `CODEX_MASTER_PROMPT.md` defines the full eight-phase/24-milestone mandate; this file summarizes product boundaries, not a competing roadmap. Current implementation evidence is in [REPOSITORY_AUDIT](REPOSITORY_AUDIT.md); acceptance/integration is in the maintainer ledger.

CubeCue serves an absolute beginner seeking a first physical solve, a casual solver needing trustworthy scan/short guidance, an intermediate learner practicing CFOP, and a competitive solver needing rapid timing and evidence-based review. Primary scope is an ordinary 3×3. Preserve the existing local React/FastAPI/SQLite application and authoritative Python cube engine.

| Capability | Required user outcome | Truth boundary |
| --- | --- | --- |
| Scan and solve | Enter/capture six faces, correct mistakes, validate, choose a supported strategy, follow and recover | Legality is not proof of physical sticker accuracy; every returned solution replays to its goal. |
| Learn | Understand notation/pieces and a coherent beginner method, practice meaningful cases, resume and demonstrate mastery | Watching/completion does not prove independent physical mastery. |
| Coach | Import/reconstruct actual solves, inspect evidence, choose a relevant drill and assess later results | Measured/inferred/unknown remain distinct; optional AI cannot invent facts or core moves. |
| Timer | Start immediately by keyboard/touch; inspect, record penalties/sessions, retain and review results | Monotonic interval measurement; random-move scrambles and practice inspection are labeled honestly. |
| Train | Find verified cases/alternatives, recognize and execute, repeat adaptively | Recognition/execution measurements require separate evidence; valid alternatives accepted by goal. |
| Progress/settings | Inspect real history/trends/goals, export/import/delete, adjust skill and accessibility preferences | No sample performance histories or unsupported skill scores. |

Core installed operation must work without internet, camera or an AI provider. The present application requires its local backend; a packaged offline local runtime is a release deliverable, not current browser-only availability. No new cloud accounts, paid providers, telemetry, smart-cube requirement or native rewrite is authorized by this scope. Optional experimental camera assistance and optional loopback Ollama remain clearly labeled and must fail safely.

Keep first useful actions prominent: first solve/lesson for beginners, timer/drills for returning experts. Skippable onboarding and editable preferences must avoid technical setup. Controls need keyboard names/focus, touch usability, noncolor guidance, reduced motion, recovery and useful empty/error states. Existing navigation can evolve when task evidence supports it; do not introduce parallel navigation systems.

Release means all scoped mathematical, integration, data lifecycle, accessibility/privacy and independent-review gates pass on an exact artifact, with documented supported platforms and actual human/device evidence. Until those gates pass, label the app a development build or explicitly limited prerelease. The 95% scan/60 FPS goals are targets requiring a documented protocol and measured hardware; they are not present claims. See [release checklist](RELEASE_CHECKLIST.md).

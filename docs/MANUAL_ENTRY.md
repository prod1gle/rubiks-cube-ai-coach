# Manual cube entry — P2-M05a

Scope: the camera-free fallback and observation provenance slice of P2-M05.
The parent milestone's detection, perspective, temporal stability, device and
physical accuracy criteria remain open. This slice does not complete P2-M06 or
establish real beginner usability or camera reliability.

## User flow

Open Guided Scan from Cube Explorer or the existing scan navigation. Choose
**Enter colors without a camera**. No camera permission or stream is needed.
The standard six center colors are fixed; the other 48 stickers start unknown.
Look straight at each face, follow the API-supplied adjacent-center directions,
and choose each sticker's named color in row order. Face letters, sticker numbers,
fixed-center labels and color names provide noncolor cues.

Complete all stickers, review every face, then choose **Validate physical cube
state**. The existing canonical `/api/vision/validate` endpoint checks counts,
pieces, orientation and parity. The returned facelets must match the exact
submitted input before transfer becomes available. Reachability cannot establish
that the entered stickers match the physical cube; the user reviews those colors.

Validation errors retain all entries. Correct individual stickers or undo up to
128 edits in the current method. Every edit, undo and method switch invalidates
the prior review and accepted result. Switching methods retains separate camera
and manual drafts on this page, stops the camera and cancels pending work.
Late responses cannot validate a different draft or lend camera observations to
manual input. Drafts are not durable and are lost on page exit/reload; this limit
is displayed in the flow.

**Load entered state in Cube Explorer** transfers the reviewed snapshot. Explorer
submits its facelets to the canonical import endpoint again before adoption.
If browser session storage is unavailable, the validated facelet text remains
copyable, with instructions for Explorer's existing manual import control.
The local API is required for guide/validation/solving; the internet, camera and AI
are not required. Missing guide/API errors retain the draft and offer retry.

## Contracts and reuse

- `StickerEditor.tsx` is the shared camera-review/manual color-entry view. It does
  not implement cube rules, permutations, inference or legality.
- `scanTransfer.ts` owns the tagged transfer contract and observation DTO.
  `manual-entry` contains only `source`, `snapshot` and `reviewed: true`.
  Camera confidence, observations and calibration are absent, not fabricated.
- `camera-scan` retains actual sampled calibration, observations and correction
  metadata. `readCubeEntry()` checks transport shape for both sources;
  `readScan()` returns camera-source entries only, including for camera recovery.
- Source-absent legacy transfers remain readable when they have a valid snapshot,
  six finite three-channel Lab centers, correction indices and valid observation
  metadata. The historically accepted empty observation array is retained only
  for these legacy entries; it creates no confidence values.
- Explicit manual entries containing additional calibration, observations or
  confidence fields are rejected. Tagged camera entries require 54 well-shaped
  observations. This is a workflow/shape distinction, not cryptographic evidence
  that a camera produced session-storage content. The backend still validates
  calibration/state and requires physical-alignment confirmation.
- Camera assistance cannot begin or resynchronize from the manual transfer.
  Existing operator-confirmed manual alignment within a calibrated camera session
  remains available; unknown moves are not invented.

No backend math, API payloads, database schema, dependencies, global stylesheets
or fixtures change. The editor gives unknown stickers an explicit neutral
background, preserving readable numbering without assigning a logical color;
known sticker colors keep the existing palette. Existing camera review,
validation and selective recapture are preserved.

## Verification scope

Focused tests cover unknown/fixed stickers, no-camera and denied-camera fallback,
exact-input validation, invalid parity recovery, undo/review invalidation, response
binding, cancellation/mode switch/unmount, late permission grants, storage failure,
transport provenance/legacy/malformed cases, manual exclusion from camera creation
and resync, and Explorer revalidation. Existing camera/Explorer tests remain.

Frontend tests use controlled wire snapshots for deterministic UI behavior; they
do not independently prove cube mathematics or physical observation accuracy.
The maintainer records actual built-app testing and full regression results in the
execution ledger and independent review record. Real cube/device/human testing is
still required for the broader scan-and-solve release gates.

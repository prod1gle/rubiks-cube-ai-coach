"""Conservative, observable single-face assistance. No automatic move commits."""

from time import perf_counter

import numpy as np

from coach.cube import CubeError, CubeState
from coach.vision.geometry import face_pose, pose_is_uncertain
from coach.vision.scanning import FACES, decode_frame, sample_face

VERSION = "camera-assist-1"
CANDIDATES = (
    "",
    *(f + s for f in FACES for s in ("", "'", "2")),
    *(f + s for f in "xyz" for s in ("", "'", "2")),
)


def calibrated_samples(samples, calibration):
    if set(calibration) != set(FACES) or any(len(v) != 3 for v in calibration.values()):
        raise CubeError(
            "calibration", "A reviewed six-center calibration is required. Rescan the cube."
        )
    centers = np.array([calibration[f] for f in FACES], float)
    if centers.shape != (6, 3) or not np.isfinite(centers).all():
        raise CubeError("calibration", "Calibration must contain six finite Lab centers.")
    distances = np.linalg.norm(centers[:, None] - centers[None, :], axis=2)
    np.fill_diagonal(distances, np.inf)
    if distances.min() < 18:
        raise CubeError("calibration", "Calibration colors overlap. Run guided scanning again.")
    labels, confidence = [], []
    for sample in samples:
        d = np.linalg.norm(centers - np.array(sample["lab"]), axis=1)
        order = np.argsort(d)
        margin = max(0.0, 1 - float(d[order[0]]) / max(float(d[order[1]]), 1e-6))
        confidence.append(float(sample["quality"] * margin * np.exp(-float(d[order[0]]) / 45)))
        labels.append(FACES[order[0]])
    return "".join(labels), confidence


def match_candidates(state, face, visible, confidence):
    if face not in FACES or len(face) != 1 or len(visible) != 9 or len(confidence) != 9:
        raise CubeError("observation", "Choose one visible face with nine classified stickers.")
    if min(confidence) < 0.6:
        return []
    start = FACES.index(face) * 9
    return [
        {"token": token, "after_hash": after.state_hash}
        for token in CANDIDATES
        if (after := state.apply(token)).to_facelets()[start : start + 9] == visible
    ]


def observe(state: CubeState, calibration, face, image, previous=None, at_ms=0):
    started = perf_counter()
    frame = decode_frame(image)
    pose, reason = face_pose(frame)
    result = {
        "version": VERSION,
        "input_hash": state.state_hash,
        "face": face,
        "automatic_commit": False,
        "timing_integrity": "uncertain",
        "matches": [],
        "stable_frames": 0,
        "visible": None,
        "confidence": [],
        "pose": None,
        "requires_confirmation": True,
        "scope": (
            "Single-face, one-action hypotheses only. Hidden turns or "
            "multiple fast turns cannot be excluded."
        ),
    }
    if pose is None:
        result.update(status="suspended", reason=reason)
    else:
        samples = sample_face(pose.pop("warped"))["samples"]
        visible, confidence = calibrated_samples(samples, calibration)
        result.update(visible=visible, confidence=confidence, pose=pose)
        if pose_is_uncertain(pose):
            result.update(
                status="suspended",
                reason=(
                    "Pose or sharpness is uncertain. Stop turns and restore the "
                    "locked face orientation."
                ),
            )
        elif min(confidence) < 0.6:
            result.update(
                status="suspended",
                reason=(
                    "Sticker confidence is low (occlusion, glare, blur or changed "
                    "lighting). Logging suspended."
                ),
            )
        else:
            matches = match_candidates(state, face, visible, confidence)
            same = (
                previous
                and previous.get("visible") == visible
                and previous.get("face") == face
                and previous.get("input_hash") == state.state_hash
                and 0 <= at_ms - previous["at_ms"] <= 1500
            )
            stable = min(3, previous.get("stable_frames", 0) + 1) if same else 1
            result.update(matches=matches, stable_frames=stable)
            if not matches:
                result.update(
                    status="suspended",
                    reason=(
                        "No legal single action matches this view. Multiple/unseen moves "
                        "or orientation drift require confirmation or rescan."
                    ),
                )
            elif stable < 3:
                result.update(
                    status="settling",
                    reason=(
                        "Hold still for three consistent observations before choosing a candidate."
                    ),
                )
            elif any(m["token"] == "" for m in matches):
                result.update(
                    status="visible_unchanged",
                    reason=(
                        "Visible stickers match. Hidden turns remain unobservable; no moves logged."
                    ),
                )
            else:
                result.update(
                    status="awaiting_confirmation",
                    reason=(
                        "Stable legal candidate(s), conditional on a single observed "
                        "action. Confirm exactly what occurred; nothing is auto-logged."
                    ),
                )
    result["processing_ms"] = (perf_counter() - started) * 1000
    return result

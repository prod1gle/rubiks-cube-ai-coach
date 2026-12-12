"""Synthetic optical fixtures exercise OpenCV, without physical accuracy claims."""

import base64
from collections.abc import Iterator

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from test_vision_scan import frame

from coach.api.vision import MAX_DETECTED_BODY_BYTES
from coach.cube import FACES, CubeState
from coach.main import create_app
from coach.vision.geometry import face_pose
from coach.vision.scanning import decode_frame

SIZE = 640
QUAD = ((121, 114), (513, 125), (505, 517), (132, 525))
SAMPLE_PATH = "/api/vision/sample-detected"


def projected(
    colors,
    *,
    shift_x=0,
    quad=QUAD,
    obscure=False,
    blur=0,
    dim=False,
    glare=False,
    misgrid=False,
):
    image = decode_frame(frame(colors))
    lo, hi = round(SIZE * 0.14), round(SIZE * 0.86)
    sticker_face = image[lo:hi, lo:hi].copy()
    face_size = sticker_face.shape[0]
    if obscure:
        a, b = round(face_size / 3), round(2 * face_size / 3)
        sticker_face[a:b, a:b] = 20
    if glare:
        center = face_size // 2
        sticker_face[center - 39 : center + 39, center - 39 : center + 39] = 255
    if misgrid:
        a, b = round(face_size / 3), round(2 * face_size / 3)
        color = sticker_face[(a + b) // 2, (a + b) // 2].copy()
        sticker_face[a:b, a:b] = 20
        sticker_face[a + 4 : b - 4, a + 4 : a + 79] = color
    edge = face_size - 1
    source = np.array(((0, 0), (edge, 0), (edge, edge), (0, edge)), np.float32)
    target = np.array(quad, np.float32) + np.array((shift_x, 0), np.float32)
    transform = cv2.getPerspectiveTransform(source, target)
    warped = cv2.warpPerspective(sticker_face, transform, (SIZE, SIZE), borderValue=(20, 20, 20))
    if blur:
        warped = cv2.GaussianBlur(warped, (0, 0), blur)
    if dim:
        warped = (warped.astype(float) * 0.16).astype(np.uint8)
    ok, data = cv2.imencode(".png", warped)
    assert ok
    return "data:image/png;base64," + base64.b64encode(data).decode("ascii")


def burst(*images, times=(100, 220, 340)):
    return {
        "frames": [
            {"image": image, "at_ms": at_ms} for image, at_ms in zip(images, times, strict=True)
        ]
    }


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path / "detected-scan.sqlite3")) as instance:
        yield instance


def test_detected_six_face_roundtrip_with_real_perspective_optics(client):
    expected = CubeState().apply("F R U2 B' L2")
    facelets = expected.to_facelets()
    detected, aligned = {}, {}
    # A moderately skewed off-center face still lies inside the detection ROI.
    # Its right samples fall outside the legacy fixed-grid target.
    shifted_quad = ((99, 103), (438, 115), (435, 450), (108, 458))
    for index, face in enumerate(FACES):
        letters = facelets[index * 9 : (index + 1) * 9]
        image = projected(letters, quad=shifted_quad)
        moved = projected(letters, quad=shifted_quad, shift_x=2)
        reply = client.post(SAMPLE_PATH, json=burst(image, moved, image))
        assert reply.status_code == 200, reply.text
        payload = reply.json()
        assert payload["capture_method"] == "detected"
        assert payload["stable_frames"] == 3
        assert len(payload["samples"]) == 9 and payload["quality"] >= 0.5
        assert "warped" not in payload and "image" not in payload
        detected[face] = payload
        aligned[face] = client.post("/api/vision/sample", json={"image": image}).json()

    assembled = client.post("/api/vision/assemble", json={"faces": detected})
    assert assembled.status_code == 200, assembled.text
    assert assembled.json()["facelets"] == facelets
    validated = client.post("/api/vision/validate", json={"facelets": assembled.json()["facelets"]})
    assert validated.status_code == 200, validated.text
    assert validated.json()["snapshot"]["state_hash"] == expected.state_hash
    fixed_grid = client.post("/api/vision/assemble", json={"faces": aligned})
    assert fixed_grid.status_code != 200 or fixed_grid.json()["facelets"] != facelets


@pytest.mark.parametrize(
    "times", [(100, 100, 340), (120, 100, 340), (100, 159, 340), (100, 1101, 1200)]
)
def test_timing_rejects_duplicate_old_fast_or_stale_observations(client, times):
    result = client.post(SAMPLE_PATH, json=burst("unused", "unused", "unused", times=times))
    assert result.status_code == 422
    assert result.json()["detail"]["code"] == "scan_timing"


def test_timing_accepts_inclusive_gap_bounds(client):
    image = projected("UFRDLBFUR")
    result = client.post(SAMPLE_PATH, json=burst(image, image, image, times=(0, 60, 1060)))
    assert result.status_code == 200, result.text


@pytest.mark.parametrize("change", ["motion", "color"])
def test_single_unstable_middle_frame_is_not_averaged_away(client, change):
    image = projected("UFRDLBFUR")
    different = projected("RFRDLBFUR") if change == "color" else projected("UFRDLBFUR", shift_x=30)
    result = client.post(SAMPLE_PATH, json=burst(image, different, image))
    assert result.status_code == 422
    assert result.json()["detail"]["code"] == "scan_unstable"
    assert "still" in result.json()["detail"]["message"]


@pytest.mark.parametrize(
    "change",
    [
        {"obscure": True},
        {"blur": 15},
        {"dim": True},
        {"glare": True},
        {"quad": ((70, 114), (455, 125), (450, 517), (66, 525))},
    ],
)
def test_obstructed_blurred_dim_reflective_or_cropped_capture_abstains(client, change):
    clear = projected("UFRDLBFUR")
    changed = projected("UFRDLBFUR", **change)
    result = client.post(SAMPLE_PATH, json=burst(clear, changed, clear))
    assert result.status_code == 422
    assert result.json()["detail"]["code"] in {"scan_detection", "scan_pose", "scan_quality"}


def test_nine_contours_without_nine_covered_patches_are_rejected_for_scan(client):
    image = projected("UFRDLBFUR", misgrid=True)
    tracker_pose, tracker_reason = face_pose(decode_frame(image))
    assert tracker_pose is not None, tracker_reason
    result = client.post(SAMPLE_PATH, json=burst(image, image, image))
    assert result.status_code == 422
    assert result.json()["detail"]["code"] == "scan_detection"
    assert "sticker grid" in result.json()["detail"]["message"]


@pytest.mark.parametrize("times", [(0, "90", 200), (0, None, 200), (0, -90, 200)])
def test_malformed_frame_payload_does_not_echo_incoming_image(client, times):
    marker = "test-camera-payload-that-must-stay-out-of-errors"
    result = client.post(SAMPLE_PATH, json=burst(marker, marker, marker, times=times))
    assert result.status_code == 422
    assert marker not in result.text


@pytest.mark.parametrize("count", [0, 2, 4])
def test_burst_requires_exact_frame_count(client, count):
    result = client.post(SAMPLE_PATH, json={"frames": [{"image": "unused", "at_ms": 0}] * count})
    assert result.status_code == 422
    assert isinstance(result.json()["detail"], list)


def test_detected_route_requires_json_and_bounds_actual_body(client):
    plain = client.post(
        SAMPLE_PATH, content='{"frames":[]}', headers={"Content-Type": "text/plain"}
    )
    assert plain.status_code == 415

    def oversized_body() -> Iterator[bytes]:
        remaining = MAX_DETECTED_BODY_BYTES + 1
        chunk = b" " * 65_536
        while remaining:
            size = min(len(chunk), remaining)
            yield chunk[:size]
            remaining -= size

    oversized = client.post(
        SAMPLE_PATH,
        content=oversized_body(),
        headers={"Content-Type": "application/json"},
    )
    assert oversized.status_code == 413
    assert "too large" in oversized.json()["detail"]

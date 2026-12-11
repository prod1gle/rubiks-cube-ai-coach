"""Real HTTP contracts shared by camera, canonical engine and frontend fixtures.

Frontend fixtures are captured API data, not independent mathematical oracles.
These checks prevent their controller tests from silently using obsolete semantics.
"""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from coach.cube import _STICKERS, FACES
from coach.main import create_app

FIXTURES = Path(__file__).resolve().parents[2] / "src" / "test"
SNAPSHOTS = json.loads((FIXTURES / "cube-fixtures.json").read_text())
PLANS = json.loads((FIXTURES / "cube-plans.json").read_text())
STATES = {row["state_hash"]: row["state"] for row in SNAPSHOTS.values()}
STATES.update(
    (step["snapshot"]["state_hash"], step["snapshot"]["state"])
    for plan in PLANS.values()
    for step in plan["steps"]
)
# Explicit compatibility boundary: v1 fixtures precede the v2 notation extension
# and palette refresh. State schema, hashes, facelets and geometry remain stable.
SEMANTIC_FIELDS = (
    "state", "facelets", "canonical_facelets", "is_solved", "state_hash",
    "position_hash", "faces", "cubies",
)


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path / "contracts.sqlite3")) as connection:
        yield connection


def assert_snapshot_compatible(actual, captured):
    assert actual["engine_version"] == "cube-v2"
    assert captured["engine_version"] == "cube-v1"
    assert set(actual["palette"]) == set(captured["palette"]) == set(FACES)
    for field in SEMANTIC_FIELDS:
        assert actual[field] == captured[field], field


@pytest.mark.parametrize("name", SNAPSHOTS)
def test_frontend_snapshots_remain_compatible_with_real_http(client, name):
    captured = SNAPSHOTS[name]
    # Cubies and current-view facelets must identify the same state and frame.
    by_state = client.post("/api/cube/validate", json={"state": captured["state"]})
    by_facelets = client.post("/api/cube/validate", json={"facelets": captured["facelets"]})
    assert by_state.status_code == by_facelets.status_code == 200
    assert by_state.json() == by_facelets.json()
    assert_snapshot_compatible(by_state.json(), captured)
    sequence = client.post(
        "/api/cube/sequence", json={"sequence": captured["sequence"]["normalized"]}
    )
    assert sequence.status_code == 200
    assert sequence.json() == captured["sequence"]


@pytest.mark.parametrize("name", PLANS)
def test_frontend_playback_plans_match_real_http_transitions(client, name):
    captured = PLANS[name]
    start = STATES[captured["input_hash"]]
    response = client.post(
        "/api/cube/plan",
        json={"state": start, "sequence": captured["sequence"]["normalized"]},
    )
    assert response.status_code == 200
    actual = response.json()
    assert actual["input_hash"] == captured["input_hash"]
    assert actual["sequence"] == captured["sequence"]
    assert len(actual["steps"]) == len(captured["steps"])
    previous_hash = actual["input_hash"]
    for step, saved in zip(actual["steps"], captured["steps"], strict=True):
        assert step["before_hash"] == previous_hash
        for field in (
            "before_hash", "token", "inverse", "htm", "rotation",
            "animation", "inverse_animation",
        ):
            assert step[field] == saved[field], field
        assert step["snapshot"]["sequence"] == saved["snapshot"]["sequence"]
        assert_snapshot_compatible(step["snapshot"], saved["snapshot"])
        previous_hash = step["snapshot"]["state_hash"]
    endpoint = client.post(
        "/api/cube/apply",
        json={"state": start, "sequence": actual["sequence"]["normalized"]},
    )
    assert endpoint.status_code == 200
    assert endpoint.json()["state_hash"] == previous_hash


@pytest.mark.parametrize("face", FACES)
def test_scan_guide_uses_the_canonical_outside_face_geometry(client, face):
    response = client.get("/api/vision/guide")
    assert response.status_code == 200
    guide = response.json()
    assert guide["order"] == FACES
    assert guide["mirrored"] is False
    assert guide["continuous_tracking"] is False
    normals = {
        "U": (0, 1, 0), "R": (1, 0, 0), "F": (0, 0, 1),
        "D": (0, -1, 0), "L": (-1, 0, 0), "B": (0, 0, -1),
    }
    offset = FACES.index(face) * 9
    center = _STICKERS[offset + 4][0]
    # Indices 1 and 5 are top-middle and middle-right in a row-major face.
    for label, index in (("top", 1), ("right", 5)):
        position = _STICKERS[offset + index][0]
        direction = tuple(p - c for p, c in zip(position, center, strict=True))
        assert normals[guide["orientations"][face][label]] == direction


def test_scan_and_manual_import_share_the_exact_state_and_playback_contract(client):
    captured = SNAPSHOTS["moved"]
    scan = client.post("/api/vision/validate", json={"facelets": captured["facelets"]})
    manual = client.post("/api/cube/validate", json={"facelets": captured["facelets"]})
    assert scan.status_code == manual.status_code == 200
    assert scan.json()["verified"] is True
    assert scan.json()["snapshot"] == manual.json()
    plans = [
        client.post("/api/cube/plan", json={"state": snapshot["state"], "sequence": "x R2 U'"})
        for snapshot in (scan.json()["snapshot"], manual.json())
    ]
    assert all(result.status_code == 200 for result in plans)
    assert plans[0].json() == plans[1].json()
    assert plans[0].json()["input_hash"] == captured["state_hash"]

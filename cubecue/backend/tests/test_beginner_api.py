"""Explorer-facing beginner solve contract through real HTTP and worker boundaries."""

import pytest
from fastapi.testclient import TestClient

from coach.api import cube
from coach.beginner.service import STAGES, progress
from coach.cube import CubeState, sequence_info
from coach.main import create_app
from coach.solvers.runtime import worker_slot


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path / "beginner.sqlite3")) as connection:
        yield connection


@pytest.mark.parametrize("sequence", ["x z", "R U R' U'", "y2 F L2 B' x U D2 R z'"])
def test_beginner_replays_from_validated_view_and_preserves_grip(client, sequence):
    state = CubeState().apply(sequence)
    imported = client.post("/api/cube/validate", json={"facelets": state.to_facelets()})
    assert imported.status_code == 200
    response = client.post("/api/cube/beginner", json={"state": imported.json()["state"]})
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["method"] == "beginner" and result["verified"] is True
    assert result["status"] == ("already_solved" if state.is_solved else "solved")
    assert result["optimality"] == "unproven"
    assert result["metric"] == "HTM-outer-v1"
    assert result["search_limits"]["max_plan_htm"] == 256
    plan = result["plan"]
    assert result["input_hash"] == plan["input_hash"] == state.state_hash
    assert plan["sequence"] == sequence_info(result["notation"])
    assert len(plan["steps"]) == result["move_count"] == plan["sequence"]["htm"] <= 256
    cursor = 0
    current = state
    for stage, (key, title, _, goal, protect) in zip(result["stages"], STAGES, strict=True):
        assert (stage["id"], stage["title"], stage["goal"]) == (key, title, goal)
        assert stage["instruction"].strip() and stage["verified"] is True
        assert stage["before_hash"] == current.state_hash and stage["start_step"] == cursor
        assert stage["status"] == ("skipped" if progress(current)[goal] else "performed")
        assert 0 <= stage["move_count"] == stage["end_step"] - cursor <= 128
        steps = plan["steps"][cursor : stage["end_step"]]
        assert stage["notation"] == " ".join(step["token"] for step in steps)
        for step in steps:
            assert step["before_hash"] == current.state_hash
            current = current.apply(step["token"])
            assert current.to_dict() == step["snapshot"]["state"]
            assert current.frame == state.frame
        assert stage["after_hash"] == current.state_hash
        assert progress(current)[goal] and (not protect or progress(current)[protect])
        cursor = stage["end_step"]
    assert cursor == len(plan["steps"])
    assert current.is_solved and current == state.apply(result["notation"])
    assert current.state_hash == result["result_hash"]


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"facelets": "U" * 54},
        {"state": CubeState().to_dict() | {"eo": [1] + [0] * 11}},
        {"facelets": CubeState().to_facelets(), "state": CubeState().to_dict()},
        {"state": CubeState().to_dict(), "verified": True},
    ],
)
def test_invalid_input_never_starts_a_search(client, monkeypatch, body):
    monkeypatch.setattr(cube, "solve_beginner", lambda _: pytest.fail("search started"))
    response = client.post("/api/cube/beginner", json=body)
    assert response.status_code == 422
    assert "plan" not in response.json()


def test_busy_worker_rejects_then_accepts_same_facelets(client):
    body = {"facelets": CubeState().apply("R").to_facelets()}
    with worker_slot:
        response = client.post("/api/cube/beginner", json=body)
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "solver_busy"
    assert "plan" not in response.json()
    retry = client.post("/api/cube/beginner", json=body)
    assert retry.status_code == 200 and retry.json()["verified"] is True

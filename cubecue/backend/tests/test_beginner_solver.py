"""Full beginner solves, finite search coverage and invalid candidate rejection."""

import json
import random
import subprocess
from itertools import combinations
from pathlib import Path
from types import SimpleNamespace

import pytest

from coach.beginner import solver
from coach.beginner.planner import build_candidate, last_routes, piece_routes
from coach.beginner.service import FRAME, STAGES, progress
from coach.cfop.registry import AUFS
from coach.cube import VALID_FRAMES, CubeState, inverse_sequence, sequence_info, simplify_sequence
from coach.solvers.runtime import SolverError

ORACLE = json.loads((Path(__file__).parent / "fixtures/cubejs-1.3.2.json").read_text())
SAMPLES = random.Random(0xC0BE07).sample(ORACLE["arbitrary"], len(VALID_FRAMES))


@pytest.mark.parametrize("frame,case", list(zip(sorted(VALID_FRAMES), SAMPLES, strict=True)))
def test_independent_legal_positions_in_all_grips(frame, case):
    state = CubeState.from_dict(case["state"] | {"frame": frame})
    candidate = build_candidate(state.in_reference(FRAME))
    plan, stages = solver.verify_candidate(state, candidate)
    assert plan["input_hash"] == state.state_hash
    notation = plan["sequence"]["normalized"]
    assert sequence_info(notation)["htm"] == len(plan["steps"]) <= 182
    assert sequence_info(notation)["rotations"] == 0
    current = state
    for row, (_, _, _, goal, protect) in zip(stages, STAGES, strict=True):
        assert row["before_hash"] == current.state_hash
        assert (row["status"] == "skipped") == progress(current)[goal]
        assert row["notation"] == simplify_sequence(row["notation"])
        current = current.apply(row["notation"])
        assert current.frame == frame
        assert row["after_hash"] == current.state_hash
        assert progress(current)[goal] and (not protect or progress(current)[protect])
    assert current == state.apply(notation) == CubeState(frame=frame)


@pytest.mark.parametrize(
    "stage,kind,targets,base,max_htm,prerequisite",
    [
        ("corners", "corner", range(4, 8), 3, 6, "cross"),
        ("middle", "edge", range(8, 12), 2, 17, "first_layer"),
    ],
)
def test_every_insertion_and_protected_subset(stage, kind, targets, base, max_htm, prerequisite):
    for target in targets:
        for n in range(4):
            for locked in combinations([i for i in targets if i != target], n):
                routes = piece_routes(stage, target, locked)
                assert len(routes) == (8 - n) * base
                for coordinate, route in routes.items():
                    word = " ".join(route)
                    assert len(word.split()) <= max_htm
                    # Reconstruct each source with an unrelated last layer.
                    state = CubeState().apply("U2").apply(inverse_sequence(word))
                    assert state.piece_coordinate(kind, target) == coordinate
                    for action in (*route, ""):
                        assert progress(state.in_reference(FRAME))[prerequisite]
                        assert all(state.piece_coordinate(kind, i) == base * i for i in locked)
                        state = state.apply(action)
                    assert state.piece_coordinate(kind, target) == base * target


@pytest.mark.parametrize(
    "stage,count,limit,projection",
    [
        ("yellow-cross", 8, 13, lambda s: s.eo[:4]),
        ("yellow-face", 27, 16, lambda s: s.co[:4]),
        ("yellow-corners", 24, 29, lambda s: s.cp[:4]),
        ("yellow-edges", 48, 23, lambda s: s.cp[:4] + s.ep[:4]),
    ],
)
def test_last_layer_projected_coverage_and_limits(stage, count, limit, projection):
    routes = last_routes(stage)
    assert len(routes) == count
    _, _, _, goal, protect = next(row for row in STAGES if row[0] == stage)
    for key, route in routes.items():
        word = " ".join(route)
        assert len(word.split()) <= limit
        sources = [CubeState().apply(auf).apply(inverse_sequence(word)) for auf in AUFS]
        state = next(s for s in sources if projection(s) == key)
        for action in route:
            assert progress(state.in_reference(FRAME))[protect]
            state = state.apply(action)
        assert progress(state.in_reference(FRAME))[goal]


def test_long_real_worker_plan_is_contiguous_across_algorithm_boundaries():
    # Seed 0xC0BE07, 19th 25-turn sample. This plan exceeds one animation request.
    start = CubeState().apply("F D2 F' D' D F' L2 R2 U' L' L D F' B2 B U B' L2 F2 F' L2 B2 R' L2 B")
    result = solver.solve_beginner(start)
    assert result["search_limits"] == {"max_plan_htm": 256, "timeout_ms": 30000}
    assert 128 < result["move_count"] <= sum(solver.STAGE_LIMITS) == 182
    state = start
    for step in result["plan"]["steps"]:
        assert state.state_hash == step["before_hash"]
        state = state.apply(step["token"])
        assert state.to_dict() == step["snapshot"]["state"]
    assert state.is_solved and state == start.apply(result["notation"])


def test_solved_input_skips_every_stage_without_worker(monkeypatch):
    monkeypatch.setattr(solver, "_search", lambda _: pytest.fail("unnecessary search"))
    result = solver.solve_beginner(CubeState().apply("x z"))
    assert result["status"] == "already_solved"
    assert result["move_count"] == 0 and result["plan"]["steps"] == []
    assert len(result["stages"]) == 8 and all(
        s["status"] == "skipped" and s["before_hash"] == s["after_hash"] for s in result["stages"]
    )


@pytest.mark.parametrize(
    "first",
    [None, "R", [], ["R"] * 9, ["x"], ["Rw"], ["U"], ["R' U'"], [{}]],
)
def test_rejects_bad_order_shape_turns_length_and_unmet_goals(first):
    rows = [first, *[[] for _ in range(7)]]
    with pytest.raises(ValueError):
        solver.verify_candidate(CubeState().apply("R"), rows)


def test_rejects_mislabelled_stage_even_when_combined_notation_solves():
    initial = CubeState().apply("z2 U")
    rows = [[], [], [], [], [], [], ["U'"], []]
    assert initial.apply("U'").is_solved
    with pytest.raises(ValueError):
        solver.verify_candidate(initial, rows)


@pytest.mark.parametrize(
    "outcome,code,status",
    [
        (subprocess.TimeoutExpired("worker", 30), "beginner_timeout", 504),
        (OSError("private path"), "beginner_unavailable", 503),
        (SimpleNamespace(returncode=1), "beginner_worker", 503),
        (SimpleNamespace(returncode=0, stdout="not JSON"), "beginner_verification", 502),
        (SimpleNamespace(returncode=0, stdout="[]"), "beginner_verification", 502),
        (SimpleNamespace(returncode=0, stdout="null"), "beginner_verification", 502),
    ],
)
def test_worker_failures_release_shared_slot(monkeypatch, outcome, code, status):
    def run(*args, **kwargs):
        assert kwargs["timeout"] == 30
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    monkeypatch.setattr(solver.subprocess, "run", run)
    with pytest.raises(SolverError) as caught:
        solver.solve_beginner(CubeState().apply("R"))
    assert (caught.value.code, caught.value.status) == (code, status)
    assert "private path" not in str(caught.value)
    assert solver.solve_beginner(CubeState())["verified"]

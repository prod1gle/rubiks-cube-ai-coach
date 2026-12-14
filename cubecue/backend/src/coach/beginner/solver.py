"""Verify beginner actions, objectives, grip translation and animation boundaries."""

import json
import subprocess
import sys
from time import perf_counter

from coach.beginner.planner import actions
from coach.beginner.service import FRAME, STAGES, progress
from coach.cfop.search import TURNS
from coach.cube import (
    CubeState,
    plan_sequence,
    reference_sequence,
    sequence_info,
    simplify_sequence,
)
from coach.solvers.runtime import SolverError, worker_slot

TIMEOUT_SECONDS = 30
# Exhaustive projected search bounds. Four corner and four edge insertions at most.
STAGE_LIMITS = (8, 4 * 6, 4 * 17, 13, 16, 29, 23, 1)
_INSTRUCTIONS = {
    "cross": "Make a plus around the white center. Match each edge to its side center too.",
    "corners": "Fill the four white corners so each side has a matching first row.",
    "middle": "Fit the four edges without white or yellow between their matching centers.",
    "yellow-cross": "Make a plus around the yellow center. The side colors can wait.",
    "yellow-face": "Turn the four yellow corner stickers toward the yellow center.",
    "yellow-corners": "Put the corners in order. Look for matching corners on each side.",
    "yellow-edges": "Place the last edges between matching corners. Each side row should match.",
    "alignment": "Line up the yellow layer with the side centers to finish.",
}


def _search(state: CubeState) -> str:
    try:
        process = subprocess.run(
            [sys.executable, "-m", "coach.beginner.worker"],
            input=json.dumps({"state": state.in_reference(FRAME).to_dict()}),
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
            check=False,
        )
    except subprocess.TimeoutExpired as error:
        raise SolverError(
            "beginner_timeout", "Beginner search reached 30 seconds. Retry or try Short.", 504
        ) from error
    except OSError as error:
        raise SolverError(
            "beginner_unavailable", "Beginner search could not start. Check the local installation."
        ) from error
    if process.returncode:
        raise SolverError("beginner_worker", "Beginner search failed. No moves were applied.")
    return process.stdout


def verify_candidate(initial: CubeState, rows: list[list[str]]) -> tuple[dict, list[dict]]:
    if not isinstance(rows, list) or len(rows) != len(STAGES):
        raise ValueError("Expected one action list per beginner stage")
    state, reference, before = initial, initial.in_reference(FRAME), progress(initial)
    stages, steps, words = [], [], []
    for (stage, title, _, goal, protect), row, limit in zip(
        STAGES, rows, STAGE_LIMITS, strict=True
    ):
        allowed = TURNS if stage == "cross" else actions(stage)
        if (
            not isinstance(row, list)
            or len(row) > limit
            or any(word not in allowed for word in row)
            or (not row) != before[goal]
        ):
            raise ValueError("Invalid beginner stage actions or skip")
        word = " ".join(row)
        if len(word.split()) > limit:
            raise ValueError("Beginner stage exceeded its bound")
        # Remove redundant turns at action joins, never across learning goals.
        # Replay against the original, unsimplified reference below.
        notation = reference_sequence(simplify_sequence(word), FRAME, initial.frame)
        end = state.apply(notation)
        reference = reference.apply(word)
        after = progress(end)
        if (
            end.in_reference(FRAME) != reference
            or not after[goal]
            or (protect and not (before[protect] and after[protect]))
        ):
            raise ValueError("Beginner goal, protection or grip translation failed")

        # Each algorithm stays within the engine's 128-action limit. Only the
        # complete solution combines these already verified animation plans.
        part = plan_sequence(state, notation)
        count = len(part["steps"])
        stages.append(
            {
                "id": stage,
                "title": title,
                "goal": goal,
                "instruction": _INSTRUCTIONS[stage],
                "status": "performed" if count else "skipped",
                "notation": notation,
                "move_count": count,
                "start_step": len(steps),
                "end_step": len(steps) + count,
                "before_hash": state.state_hash,
                "after_hash": end.state_hash,
                "verified": True,
            }
        )
        words.append(notation)
        steps.extend(part["steps"])
        state, before = end, after
    sequence = sequence_info(" ".join(words))
    if (
        not state.is_solved
        or state.frame != initial.frame
        or initial.apply(sequence["normalized"]) != state
    ):
        raise ValueError("Beginner solution failed final replay")
    return {"input_hash": initial.state_hash, "sequence": sequence, "steps": steps}, stages


def solve_beginner(state: CubeState) -> dict:
    start = perf_counter()
    if not worker_slot.acquire(blocking=False):
        raise SolverError("solver_busy", "A local solve is already running. Wait and retry.")
    try:
        try:
            rows = [[] for _ in STAGES] if state.is_solved else json.loads(_search(state))
            plan, stages = verify_candidate(state, rows)
        except (ValueError, TypeError, RecursionError) as error:
            raise SolverError(
                "beginner_verification",
                "The engine rejected the beginner plan. No moves were applied.",
                502,
            ) from error
        sequence = plan["sequence"]
        return {
            "status": "already_solved" if state.is_solved else "solved",
            "input_hash": state.state_hash,
            "result_hash": stages[-1]["after_hash"],
            "notation": sequence["normalized"],
            "move_count": sequence["htm"],
            "metric": sequence["metric"],
            "elapsed_ms": round((perf_counter() - start) * 1000, 3),
            "method": "beginner",
            "solver": {"name": "cubecue-beginner", "version": "1"},
            "search_limits": {
                "max_plan_htm": 256,
                "timeout_ms": TIMEOUT_SECONDS * 1000,
            },
            "optimality": "unproven",
            "label": "Beginner layer by layer · optimality unproven",
            "verified": True,
            "plan": plan,
            "stages": stages,
        }
    finally:
        worker_slot.release()

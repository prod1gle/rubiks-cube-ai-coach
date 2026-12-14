"""Stateless cube endpoints; these adapters contain no move or reachability logic."""

from typing import Any, Literal

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field

from coach.analysis.service import compare, practice
from coach.beginner.solver import solve_beginner
from coach.cfop.pipeline import recognize
from coach.cfop.registry import manifest
from coach.cfop.service import solve_cfop
from coach.coaching.service import recommend
from coach.cube import (
    MAX_SEQUENCE_LENGTH,
    CubeError,
    CubeState,
    plan_sequence,
    random_scramble,
    sequence_info,
)
from coach.solvers.two_phase import solve_cube

router = APIRouter(prefix="/api/cube", tags=["Cube engine"])


class StateInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    state: dict[str, Any] | None = None
    facelets: str | None = Field(default=None, max_length=MAX_SEQUENCE_LENGTH)

    def to_cube(self) -> CubeState:
        if (self.state is None) == (self.facelets is None):
            raise CubeError("state_input", "Provide exactly one of state or facelets.")
        if self.state is not None:
            return CubeState.from_dict(self.state)
        return CubeState.from_facelets(self.facelets)


class SequenceInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    sequence: str = Field(max_length=MAX_SEQUENCE_LENGTH)


class ApplyInput(StateInput):
    sequence: str = Field(max_length=MAX_SEQUENCE_LENGTH)


class HintContinuation(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    start_state: dict[str, Any]
    candidate_id: str = Field(max_length=64)
    consumed: int = Field(ge=0, le=128)


class CoachingInput(StateInput):
    mode: Literal["short", "cfop"] = "cfop"
    ranking: Literal["htm", "ergonomic"] = "ergonomic"
    allow_rotations: bool = True
    continuation: HintContinuation | None = None


class AnalysisInput(ApplyInput):
    start: int = Field(ge=0, le=1024)
    end: int = Field(ge=1, le=1024)
    objective: Literal["fewest", "cfop", "training"] = "fewest"
    goal: Literal["auto", "position", "cross", "f2l", "oll", "pll", "solve"] = "auto"
    expected_end_hash: str | None = Field(default=None, max_length=64)


class PracticeInput(AnalysisInput):
    attempt: str = Field(max_length=MAX_SEQUENCE_LENGTH)


class SequenceInfo(BaseModel):
    normalized: str
    inverse: str
    htm: int
    metric: str
    face_turns: int
    rotations: int


class FaceView(BaseModel):
    face: str
    center: str
    stickers: str


class CubeReply(BaseModel):
    engine_version: str
    state: dict[str, Any]
    facelets: str
    canonical_facelets: str
    is_solved: bool
    state_hash: str
    position_hash: str
    palette: dict[str, str]
    faces: list[FaceView]
    cubies: list[dict[str, Any]]
    sequence: SequenceInfo


class SolutionReply(BaseModel):
    status: Literal["solved", "already_solved"]
    input_hash: str
    result_hash: str
    notation: str
    move_count: int
    metric: str
    elapsed_ms: float
    method: Literal["kociemba-two-phase"]
    solver: dict[str, str]
    search_limits: dict[str, int]
    optimality: Literal["unproven"]
    label: str
    verified: Literal[True]
    plan: dict[str, Any]


class BeginnerStageReply(BaseModel):
    id: str
    title: str
    goal: str
    instruction: str
    status: Literal["performed", "skipped"]
    notation: str
    move_count: int = Field(ge=0, le=128)
    start_step: int = Field(ge=0, le=256)
    end_step: int = Field(ge=0, le=256)
    before_hash: str
    after_hash: str
    verified: Literal[True]


class BeginnerReply(SolutionReply):
    method: Literal["beginner"]
    stages: list[BeginnerStageReply] = Field(min_length=8, max_length=8)


class AlgorithmAlternativeReply(BaseModel):
    id: str
    notation: str
    source: str
    source_url: str
    metrics: SequenceInfo
    verified: Literal[True]
    input_hash: str


class CFOPStageReply(BaseModel):
    id: str
    kind: Literal["cross", "f2l", "oll", "pll", "auf"]
    slot: str | None
    case_id: str
    status: Literal["performed", "skipped"]
    notation: str
    reference_notation: str
    setup: str
    algorithm: str
    macro_ids: list[str]
    move_count: int
    start_step: int
    end_step: int
    before_hash: str
    after_hash: str
    protected_pairs: list[str]
    progress_after: dict[str, Any]
    algorithm_id: str | None = None
    alternatives: list[AlgorithmAlternativeReply] = Field(default_factory=list, max_length=4)


class CFOPReply(SolutionReply):
    method: Literal["cfop"]
    stages: list[CFOPStageReply]
    initial_progress: dict[str, Any]
    reference: dict[str, str]


@router.get("", response_model=CubeReply)
def solved_cube():
    """A new solved state; there is no global mutable session."""
    return CubeState().snapshot() | {"sequence": sequence_info("")}


@router.post("/validate", response_model=CubeReply)
def validate_cube(request: StateInput):
    """Import and prove legal reachability using the canonical engine."""
    return request.to_cube().snapshot() | {"sequence": sequence_info("")}


@router.post("/apply", response_model=CubeReply)
def apply_sequence(request: ApplyInput):
    """Validate the state and complete sequence before returning a new snapshot."""
    state = request.to_cube()
    info = sequence_info(request.sequence)
    return state.apply(info["normalized"]).snapshot() | {"sequence": info}


@router.post("/sequence", response_model=SequenceInfo)
def inspect_sequence(request: SequenceInput):
    """Parse, invert, and count notation without assuming any starting state."""
    return sequence_info(request.sequence)


@router.post("/plan")
def plan_moves(request: ApplyInput):
    """Verified per-turn states plus renderer-only descriptors, capped at 128 turns."""
    return plan_sequence(request.to_cube(), request.sequence)


@router.post("/scramble")
def scramble(request: StateInput):
    """Plan 20 random legal turns starting at the supplied state."""
    return plan_sequence(request.to_cube(), random_scramble())


@router.post("/solve", response_model=SolutionReply)
def solve(request: StateInput):
    """Validate, search, re-verify, and plan without changing any live cube state."""
    return solve_cube(request.to_cube())


@router.post("/beginner", response_model=BeginnerReply, tags=["Beginner solver"])
def beginner_solve(request: StateInput):
    """Solve the supplied legal state in the learner's grip, one layer at a time."""
    return solve_beginner(request.to_cube())


@router.post("/cfop", response_model=CFOPReply, tags=["CFOP"])
def cfop_solve(request: StateInput):
    """Genuine staged planning, independent of the two-phase full-cube solver."""
    return solve_cfop(request.to_cube())


@router.post("/cfop/recognize", tags=["CFOP"])
def cfop_recognize(request: StateInput):
    """Precise stage predicates and cases, gated on their actual preconditions."""
    return recognize(request.to_cube())


@router.get("/cfop/registry", tags=["CFOP"])
def cfop_registry():
    """Versioned cases, setup conventions, sources, and validated insertion macros."""
    return manifest()


@router.post("/next", tags=["Coaching"])
def next_best_move(request: CoachingInput):
    """State-bound computed alternatives, not a claim of a globally best move."""
    return recommend(
        request.to_cube(),
        request.mode,
        request.ranking,
        request.allow_rotations,
        request.continuation.model_dump() if request.continuation else None,
    )


@router.post("/analysis", tags=["Solve analysis"])
def analyze_segment(request: AnalysisInput):
    """Reconstruct a complete known record and compare one exact segment."""
    return compare(
        request.to_cube(),
        request.sequence,
        request.start,
        request.end,
        request.objective,
        request.goal,
        request.expected_end_hash,
    )


@router.post("/analysis/practice", tags=["Solve analysis"])
def practice_segment(request: PracticeInput):
    """Retry the original case; accept by verified objective, not token equality."""
    return practice(
        request.to_cube(),
        request.sequence,
        request.start,
        request.end,
        request.attempt,
        request.goal,
        request.expected_end_hash,
    )


class TimedMove(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    token: str = Field(max_length=16)
    at_ms: float = Field(ge=0, le=86_400_000, allow_inf_nan=False)
    ack_ms: float = Field(ge=0, le=86_400_000, allow_inf_nan=False)
    before_hash: str = Field(min_length=64, max_length=64)
    after_hash: str = Field(min_length=64, max_length=64)


class PracticePause(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    start_ms: float = Field(ge=0, le=86_400_000, allow_inf_nan=False)
    end_ms: float = Field(ge=0, le=86_400_000, allow_inf_nan=False)


class TimedRecording(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    schema_version: Literal[1]
    source: Literal["manual-virtual"]
    clock_source: Literal["performance.now"]
    clock_id: str = Field(min_length=1, max_length=128)
    started_mono_ms: float = Field(ge=0, allow_inf_nan=False)
    initial_state: dict[str, Any]
    events: list[TimedMove] = Field(max_length=1024)
    pauses: list[PracticePause] = Field(max_length=1024)
    elapsed_ms: float = Field(ge=0, le=86_400_000, allow_inf_nan=False)
    inspection_ms: float = Field(ge=0, le=86_400_000, allow_inf_nan=False)
    status: Literal["complete", "stopped", "interrupted"]
    timing_integrity: Literal["valid", "uncertain"]
    integrity_notes: list[str] = Field(max_length=64)
    expected_end_hash: str = Field(min_length=64, max_length=64)


@router.post("/recordings/analyze", tags=["Timed manual recordings"])
def analyze_recording(request: TimedRecording):
    """Replay every accepted move before calculating deterministic timing/stages."""
    from coach.recordings.analytics import analyze

    return analyze(request.model_dump())

from typing import Annotated

from fastapi import APIRouter, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from starlette.concurrency import run_in_threadpool
from starlette.requests import ClientDisconnect

from coach.vision.scanning import (
    DETECTED_FRAME_COUNT,
    ORIENTATIONS,
    classify,
    sample_detected_frames,
    sample_frame,
    validate_scan,
)

router = APIRouter(prefix="/api/vision", tags=["Guided camera scanning"])
Channel = Annotated[float, Field(ge=0, le=255, allow_inf_nan=False)]
MAX_FRAME_INPUT_CHARS = 2_100_000
MAX_DETECTED_BODY_BYTES = DETECTED_FRAME_COUNT * MAX_FRAME_INPUT_CHARS + 10_000


class FrameInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    image: str = Field(min_length=1, max_length=MAX_FRAME_INPUT_CHARS)


class DetectedFrameInput(FrameInput):
    at_ms: float = Field(ge=0, le=1_000_000_000, allow_inf_nan=False)


class DetectedBurstInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    frames: list[DetectedFrameInput] = Field(
        min_length=DETECTED_FRAME_COUNT, max_length=DETECTED_FRAME_COUNT
    )


class StickerSample(BaseModel):
    model_config = ConfigDict(extra="ignore", strict=True)
    lab: list[Channel] = Field(min_length=3, max_length=3)
    quality: float = Field(ge=0, le=1, allow_inf_nan=False)


class Observation(BaseModel):
    model_config = ConfigDict(extra="ignore", strict=True)
    samples: list[StickerSample] = Field(min_length=9, max_length=9)


class AssembleInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    faces: dict[str, Observation] = Field(min_length=6, max_length=6)


class ScanInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    facelets: str = Field(min_length=54, max_length=54)


@router.get("/guide")
def guide():
    return {
        "orientations": {k: {"top": v[0], "right": v[1]} for k, v in ORIENTATIONS.items()},
        "order": "URFDLB",
        "mirrored": False,
        "continuous_tracking": False,
    }


@router.post("/sample")
def sample(body: FrameInput):
    return sample_frame(body.image)


@router.post("/sample-detected")
async def sample_detected(request: Request):
    """Sample three ordered frames without buffering an oversized request."""
    media_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if media_type != "application/json" and not (
        media_type.startswith("application/") and media_type.endswith("+json")
    ):
        raise HTTPException(415, "Send the camera burst as JSON.")
    raw = bytearray()
    try:
        async for chunk in request.stream():
            if len(raw) + len(chunk) > MAX_DETECTED_BODY_BYTES:
                raise HTTPException(
                    413,
                    "The camera burst was too large. Retry with the standard camera preview.",
                )
            raw.extend(chunk)
    except ClientDisconnect as error:
        raise HTTPException(400, "Capture was interrupted. Try again.") from error
    try:
        body = DetectedBurstInput.model_validate_json(raw)
    except ValidationError as error:
        raise RequestValidationError(error.errors(include_input=False)) from error
    return await run_in_threadpool(
        sample_detected_frames, [(frame.image, frame.at_ms) for frame in body.frames]
    )


@router.post("/assemble")
def assemble(body: AssembleInput):
    return classify({f: obs.model_dump() for f, obs in body.faces.items()})


@router.post("/validate")
def validate(body: ScanInput):
    return validate_scan(body.facelets)

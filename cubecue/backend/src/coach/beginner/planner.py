"""Layer-by-layer search in the Academy's white-down, green-front reference."""

from collections.abc import Callable
from functools import lru_cache
from heapq import heappop, heappush
from itertools import count

from coach.beginner.service import STAGES
from coach.cfop.registry import AUFS, pll_key
from coach.cfop.search import macros, solve_cross
from coach.cube import CubeState, inverse_sequence, piece_coordinate_maps, reference_sequence

_ALGORITHMS = {stage: algorithm for stage, _, algorithm, _, _ in STAGES}
_PIECES = {"corners": ("corner", range(4, 8)), "middle": ("edge", range(8, 12))}
_LAST = {
    "yellow-cross": (lambda s: s.eo[:4], 8),
    "yellow-face": (lambda s: s.co[:4], 27),
    "yellow-corners": (lambda s: s.cp[:4], 24),
    "yellow-edges": (pll_key, 48),
}


@lru_cache(maxsize=8)
def actions(stage: str) -> tuple[str, ...]:
    """Only short triggers, lesson algorithms, their inverses, and U setups."""
    if stage == "corners":
        return tuple(m.notation for m in macros())
    if stage == "alignment":
        return AUFS[1:]
    algorithm = _ALGORITHMS[stage]
    # Reuse the middle insertion at every side without physically changing grip.
    sides = ("", "y", "y2", "y'") if stage == "middle" else ("",)
    words = list(AUFS[1:])
    for side in sides:
        word = reference_sequence(algorithm, CubeState().apply(side).frame, CubeState().frame)
        words.extend((word, inverse_sequence(word)))
    return tuple(dict.fromkeys(words))


type Key = int | tuple[int, ...]
type Route = tuple[str, ...]


def _routes(
    words: tuple[str, ...],
    project: Callable[[CubeState], Key],
    expected: int,
    roots: tuple[str, ...] = ("",),
) -> dict[Key, Route]:
    """Reverse search over just the target coordinate, weighted by outer turns.

    Each projection determines its successor under a fixed action, irrespective
    of the other pieces. The engine supplies every transition in this graph.
    """
    queue, serial = [], count()
    for setup in roots:
        heappush(queue, (0, next(serial), CubeState().apply(setup), ()))
    paths = {}
    reverse = [(inverse_sequence(word), word, len(word.split())) for word in words]
    while queue:
        cost, _, state, path = heappop(queue)
        key = project(state)
        if key in paths:
            continue
        paths[key] = path
        for back, word, length in reverse:
            previous = state.apply(back)
            if project(previous) not in paths:
                heappush(queue, (cost + length, next(serial), previous, (word, *path)))
    if len(paths) != expected:
        raise ValueError("Beginner algorithm coverage failed")
    return paths


@lru_cache(maxsize=64)
def piece_routes(stage: str, target: int, protected: tuple[int, ...]) -> dict[Key, Route]:
    """One insertion with the previous stage and finished slots kept intact."""
    kind, _ = _PIECES[stage]
    index, base = (0, 3) if kind == "corner" else (1, 2)
    allowed = []
    for word in actions(stage):
        transitions = piece_coordinate_maps(word)[index]
        if all(transitions[base * i] == base * i for i in protected):
            allowed.append(word)
    # There are four possible top slots and four layer slots, minus those locked.
    return _routes(
        tuple(allowed),
        lambda s: s.piece_coordinate(kind, target),
        (8 - len(protected)) * base,
    )


def _insert(state: CubeState, stage: str) -> Route:
    kind, pieces = _PIECES[stage]
    words = []
    for target in pieces:
        protected = tuple(
            i
            for i in pieces
            if state.piece_coordinate(kind, i) == CubeState().piece_coordinate(kind, i)
        )
        if target in protected:
            continue
        route = piece_routes(stage, target, protected)[state.piece_coordinate(kind, target)]
        words.extend(route)
        state = state.apply(" ".join(route))
    return tuple(words)


@lru_cache(maxsize=4)
def last_routes(stage: str) -> dict[Key, Route]:
    project, expected = _LAST[stage]
    # Permutation is relative to the other sides until final alignment.
    roots = AUFS if stage in ("yellow-corners", "yellow-edges") else ("",)
    return _routes(actions(stage), project, expected, roots)


def build_candidate(state: CubeState) -> list[list[str]]:
    """Return action groups only. The parent verifies and labels each stage."""
    rows = []
    for stage, *_ in STAGES:
        if stage == "cross":
            route = () if state.layer_progress()["cross"] else tuple(solve_cross(state).split())
        elif stage in _PIECES:
            route = _insert(state, stage)
        elif stage in _LAST:
            project, _ = _LAST[stage]
            route = last_routes(stage)[project(state)]
        else:
            route = tuple(state.layer_progress()["auf"].split())
        state = state.apply(" ".join(route))
        rows.append(list(route))
    return rows

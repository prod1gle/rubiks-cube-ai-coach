"""Seeded legal-coordinate coverage; complements, rather than replaces, oracles.

The cubejs golden corpus and independent sticker matrices remain in test_cube
and test_extended_moves. These properties exercise 3,000 distinct direct legal
positions, including states not obtained by asking the engine for a scramble.
"""

import random

import pytest

from coach import cube
from coach.analysis import service as analysis
from coach.cfop import alternatives
from coach.cube import (
    MAX_MOVES,
    MAX_SEQUENCE_LENGTH,
    VALID_FRAMES,
    CubeError,
    CubeState,
    Move,
    format_sequence,
    htm_count,
    inverse_sequence,
    parse_sequence,
    plan_sequence,
    sequence_info,
    simplify_sequence,
)

SEED = 0xC0BE04
CASE_COUNT = 3000
BASES = (
    "U", "R", "F", "D", "L", "B", "x", "y", "z",
    "Rw", "Lw", "Uw", "Dw", "Fw", "Bw", "M", "E", "S",
)
TOKENS = tuple(base + suffix for base in BASES for suffix in ("", "'", "2"))
FRAMES = tuple(sorted(VALID_FRAMES))


def parity(permutation):
    """Test-side inversion count; does not call the authority's private helper."""
    return sum(a > b for i, a in enumerate(permutation) for b in permutation[i + 1:]) % 2


def legal_coordinates(rng, frame):
    corners, edges = rng.sample(range(8), 8), rng.sample(range(12), 12)
    if parity(corners) != parity(edges):
        edges[0], edges[1] = edges[1], edges[0]
    twists = [rng.randrange(3) for _ in range(7)]
    flips = [rng.randrange(2) for _ in range(11)]
    return CubeState(
        cp=corners, co=[*twists, -sum(twists) % 3],
        ep=edges, eo=[*flips, sum(flips) % 2], frame=frame,
    )


def test_3000_distinct_seeded_legal_states_replay_convert_and_simplify():
    rng = random.Random(SEED)
    positions, frames, actions = set(), set(), set()
    for index in range(CASE_COUNT):
        initial = legal_coordinates(rng, FRAMES[index % len(FRAMES)])
        assert initial.position_hash not in positions, f"duplicate sample {index}, seed {SEED}"
        positions.add(initial.position_hash)
        frames.add(initial.frame)

        # Every supported action occurs, with extra seeded mixed-frame turns.
        first = TOKENS[index % len(TOKENS)]
        tail = [rng.choice(TOKENS) for _ in range(3)]
        word = " ".join([first, inverse_sequence(first), *tail, tail[-1]])
        parsed = parse_sequence(word)
        actions.update(str(move) for move in parsed)
        assert parse_sequence(format_sequence(parsed)) == parsed
        assert inverse_sequence(inverse_sequence(word)) == format_sequence(word)

        final = initial.apply(parsed)
        reduced = simplify_sequence(parsed)
        assert initial.apply(reduced) == final, f"simplification case {index}: {word}"
        assert simplify_sequence(reduced) == reduced
        assert htm_count(reduced) <= htm_count(parsed)
        assert final.apply(inverse_sequence(word)) == initial

        for state in (initial, final):
            assert CubeState.from_json(state.to_json()) == state
            assert CubeState.from_dict(state.to_dict()) == state
            assert CubeState.from_facelets(state.to_facelets()) == state
            canonical = CubeState.from_facelets(state.to_facelets(canonical=True))
            assert canonical.position_hash == state.position_hash
            assert canonical.frame == "URFDLB"
            rotated = state.apply("x")
            assert rotated.position_hash == state.position_hash
            assert rotated.state_hash != state.state_hash

        # Exercise the actual renderer boundary, not only aggregate application.
        plan = plan_sequence(initial, word)
        assert plan["input_hash"] == initial.state_hash
        assert plan["sequence"] == sequence_info(word)
        replay = initial
        for move, step in zip(parsed, plan["steps"], strict=True):
            assert step["before_hash"] == replay.state_hash
            assert step["token"] == str(move)
            replay = replay.apply((move,))
            assert CubeState.from_dict(step["snapshot"]["state"]) == replay
            assert step["snapshot"]["state_hash"] == replay.state_hash
            assert step["snapshot"]["facelets"] == replay.to_facelets()
        assert replay == final

    assert len(positions) == CASE_COUNT
    assert frames == VALID_FRAMES
    assert actions == set(TOKENS)


@pytest.mark.parametrize(
    "word,expected",
    [
        ("", ""),
        ("R R'", ""),
        ("R R R", "R'"),
        ("R2 R2", ""),
        ("R U U' R'", ""),
        ("x x' R R", "R2"),
        ("Rw Rw Rw", "Rw'"),
        ("M M2 M'", "M2"),
        ("r Rw' S S'", ""),
        ("R x R'", "R x R'"),
        ("R L R'", "R L R'"),
        ("(U U) (E E') y’ y", "U2"),
    ],
)
def test_simplification_expected_results_and_compatible_consumers(word, expected):
    assert simplify_sequence(word) == expected
    assert analysis.simplify is simplify_sequence
    assert alternatives.simplify is simplify_sequence
    for frame in FRAMES:
        initial = CubeState(frame=frame).apply("F R U2 B D' L")
        assert initial.apply(word) == initial.apply(expected)


def test_typed_simplification_does_not_mutate_input_or_rewrite_executed_metrics():
    moves = [Move("M"), Move("M", 3), Move("Rw", 2), Move("Rw", 2), Move("x")]
    original = moves.copy()
    info = sequence_info(moves)
    assert simplify_sequence(moves) == simplify_sequence(tuple(moves)) == "x"
    assert moves == original
    assert info == sequence_info(moves)
    assert info["htm"] == 6 and info["face_turns"] == 4 and info["rotations"] == 1
    assert sequence_info(simplify_sequence(moves))["htm"] == 0


@pytest.mark.parametrize(
    "value,code",
    [
        ("R R' Q", "notation_token"),
        ("R R' (U", "notation_group"),
        ("R R' Rw3", "notation_token"),
        (" " * (MAX_SEQUENCE_LENGTH + 1), "notation_limit"),
        ("R " * (MAX_MOVES + 1), "notation_limit"),
        ([Move("R"), "R'"], "notation_type"),
        (None, "notation_type"),
        ({"R": 1}, "notation_type"),
        (b"R R'", "notation_type"),
        ((Move("R"),) * (MAX_MOVES + 1), "notation_limit"),
    ],
)
def test_simplification_validates_full_input_and_original_limits(value, code):
    with pytest.raises(CubeError) as error:
        simplify_sequence(value)
    assert error.value.code == code
    assert str(error.value)


def test_seeded_random_move_scrambles_use_only_legal_outer_actions(monkeypatch):
    # Runtime retains SystemRandom. Inject only its choice dependency for a
    # reproducible test; do not depend on probabilistic uniqueness assertions.
    def generated():
        rng = random.Random(SEED)
        monkeypatch.setattr(cube, "SystemRandom", lambda: rng)
        return [cube.random_scramble() for _ in range(100)]

    words = generated()
    assert words == generated()
    assert len(set(words)) == len(words)
    for word in words:
        moves = parse_sequence(word)
        assert len(moves) == 20
        assert all(move.face in "URFDLB" for move in moves)
        assert all(a.face != b.face for a, b in zip(moves, moves[1:], strict=False))
        assert sequence_info(word)["htm"] == 20
        initial = CubeState().apply("x y R F2")
        scrambled = initial.apply(word)
        assert CubeState.from_facelets(scrambled.to_facelets()) == scrambled
        assert scrambled.apply(inverse_sequence(word)) == initial

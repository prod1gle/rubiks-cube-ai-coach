# Cube engine conventions

Implemented in **`cubecue/backend/src/coach/cube.py`**, the only production implementation of cube rules. The canonical state schema remains version 1; engine `cube-v2` adds the keyboard-requested public wide/slice grammar to the original milestone-1B rules. HTTP adapters and React must call the engine rather than maintain another move model.

## Scope and canonical representation

The model is an ordinary 3×3 with six distinct fixed-center color identities. Historically, milestone 1B excluded center artwork orientation (supercubes), wide turns, slices, custom color schemes, solver search, persistent solve logs, and partial camera observations. That is the 1B scope, not current application status: engine `cube-v2` now supports public wide/slice notation; verified solvers, local recording persistence and uncertain camera observations are separate consumers of this same engine. Supercube center artwork and custom color schemes remain unsupported. Unsupported notation is rejected, never silently ignored. See the [current architecture](ARCHITECTURE.md) for implemented boundaries.

`CubeState` is an immutable, validated Python dataclass containing:

| Field | Meaning |
| --- | --- |
| `cp[8]` | Corner piece ID occupying each canonical corner position. |
| `co[8]` | Orientation of the corner occupying each position, in `{0,1,2}`. |
| `ep[12]` | Edge piece ID occupying each canonical edge position. |
| `eo[12]` | Orientation of the edge occupying each position, in `{0,1}`. |
| `frame` | Six color identities giving the center currently at viewer U, R, F, D, L, B. One of 24 proper rotations. |

Canonical cubies always refer to the original center frame; the frame never changes their identities. All arrays are immutable tuples internally, even if the constructor is given lists. Serialization returns fresh arrays. No facelet array is stored alongside cubies: facelets are derived views, and imports are immediately converted into validated cubies plus frame.

In the default grip, U is up, R right, F front, D down, L left, B back. Color identities are the uppercase characters `URFDLB`, not arbitrary sticker names. The display palette associates U with white, R red, F green, D yellow, L orange, B blue. Validation works on the identity letters, independently of display hex colors. The guided scanner explicitly maps measured colors to these identities using six center samples; this does not change canonical state semantics or prove physical sticker accuracy.

## Coordinates and face orientations

Use a right-handed coordinate system: `+X=R`, `+Y=U`, `+Z=F`. Every face is read by an observer **outside that face, looking toward the cube center**. Row 0 is the top and column 0 the left in that view. The orientation of a face view is fixed by its neighboring faces:

| Viewed face | Above row 0 | To the right | Below row 2 | To the left |
| --- | --- | --- | --- | --- |
| U | B | R | F | L |
| R | U | B | D | F |
| F | U | R | D | L |
| D | F | R | B | L |
| L | U | F | D | B |
| B | U | L | D | R |

This is the net used in the inspector; each face retains the orientation defined above:

```text
        U
    L   F   R   B
        D
```

For local zero-based row `r` and column `c`, sticker coordinates are:

| Face | Sticker position `(X,Y,Z)` | Outward normal |
| --- | --- | --- |
| U | `(c−1, 1, r−1)` | `(0,1,0)` |
| R | `(1, 1−r, 1−c)` | `(1,0,0)` |
| F | `(c−1, 1−r, 1)` | `(0,0,1)` |
| D | `(c−1, −1, 1−r)` | `(0,−1,0)` |
| L | `(−1, 1−r, c−1)` | `(−1,0,0)` |
| B | `(1−c, 1−r, −1)` | `(0,0,−1)` |

The geometry uniquely identifies every sticker by its position and outward normal. Clockwise quarter turns are exact −90° rotations about the outward normal. Integer vector arithmetic generates the six cubie move tables at module load; runtime face turns compose those tables with the canonical cubies. No floating-point geometry or external library determines engine transitions.

## Sticker indexing and interchange

A facelet string has exactly 54 non-whitespace characters in **U, R, F, D, L, B** face order, each face in row-major order:

```text
U                 R                 F
00 01 02          09 10 11          18 19 20
03 04 05          12 13 14          21 22 23
06 07 08          15 16 17          24 25 26

D                 L                 B
27 28 29          36 37 38          45 46 47
30 31 32          39 40 41          48 49 50
33 34 35          42 43 44          51 52 53
```

Zero-based API/Python indices and conventional one-based face labels differ: index 0 is U1, index 8 is U9, index 9 is R1. Centers are at zero-based indices `4,13,22,31,40,49`.

The solved string in the default grip is:

```text
UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB
```

`state.to_facelets()` exports the complete **current grip** view, including rotated centers and sticker positions. `state.to_facelets(canonical=True)` exports the original center frame. `CubeState.from_facelets(text)` accepts whitespace separators, identifies the frame from the six centers, unprojects the complete sticker layout into the canonical frame, recognizes the cubies, and validates reachability. Importing a current-view export recovers the exact frame as well as physical position. The B and D faces are not silently mirrored.

## Cubie indices and orientations

Piece IDs and destination positions share the following order. The listed ordered sticker triples/pairs define orientation; they are not unordered sets.

| Corner ID | Position / home colors | Zero-based sticker indices |
| --- | --- | --- |
| 0 | URF | `(8,9,20)` |
| 1 | UFL | `(6,18,38)` |
| 2 | ULB | `(0,36,47)` |
| 3 | UBR | `(2,45,11)` |
| 4 | DFR | `(29,26,15)` |
| 5 | DLF | `(27,44,24)` |
| 6 | DBL | `(33,53,42)` |
| 7 | DRB | `(35,17,51)` |

| Edge ID | Position / home colors | Zero-based sticker indices |
| --- | --- | --- |
| 0 | UR | `(5,10)` |
| 1 | UF | `(7,19)` |
| 2 | UL | `(3,37)` |
| 3 | UB | `(1,46)` |
| 4 | DR | `(32,16)` |
| 5 | DF | `(28,25)` |
| 6 | DL | `(30,43)` |
| 7 | DB | `(34,52)` |
| 8 | FR | `(23,12)` |
| 9 | FL | `(21,41)` |
| 10 | BL | `(50,39)` |
| 11 | BR | `(48,14)` |

At corner position `p`, home-color sticker `n` of piece `cp[p]` goes to `CORNER_FACELETS[p][(n + co[p]) % 3]`. At an edge, the equivalent expression is `EDGE_FACELETS[p][(n + eo[p]) % 2]`. Thus orientation zero preserves the listed order, not a guessed geometric “up” direction. Corner recognition permits only cyclic orderings, so a mirrored corner is rejected. This follows the established [cubie-level convention](https://kociemba.org/math/cubielevel.htm); sticker views use the corresponding [facelet-level convention](https://kociemba.org/math/faceletlevel.htm).

For a face-turn table with source position `src` at destination `i`, permutation composition reads `new_cp[i] = old_cp[src]`. Corner orientation adds modulo 3; edge orientation adds modulo 2. Fixed centers are not face-turn permutation entries.

## Notation, frame changes, and HTM

Supported base tokens: `U D L R F B x y z`, plus engine-v2 wide and slice actions listed below. A bare token is a clockwise quarter turn; `'` is the inverse quarter turn; `2` is a half turn. Moves apply **left to right**. Concatenation (`RUR'U'`) and whitespace-separated input are both accepted. Typographic primes `’`, `‘`, and `′` normalize to ASCII `'`; `R2'` normalizes to `R2`. Parentheses group without implicit repetition; `()` is the identity.

The parser consumes the entire input before applying anything. Examples of rejected syntax are `R3`, `R'2`, `R''`, uppercase `X`, commas, comments, commutators, and `(R U)3`. Engine v2 accepts wide and slice actions as specified below. Input is limited to 10,000 characters, 2,048 move actions, and 16 nested groups. Errors include a code, readable explanation, and zero-based character offset when applicable. Offsets refer to the original text.

Whole-cube rotations change the grip: `x` follows R, `y` follows U, and `z` follows F. Their prime/double variants behave identically to the corresponding inverse/double rotations. A rotation changes `frame` and the displayed facelets, **not canonical cubie arrays**. The default-frame mappings after one rotation are:

| Rotation | New `frame`, in viewer U R F D L B order |
| --- | --- |
| x | `FRDBLU` |
| y | `UBRDFL` |
| z | `LUFRDB` |

Subsequent face notation is relative to the new grip. For example, `x U x'` has the same canonical result as `F`, `y R y'` as `B`, and `z U z'` as `L`. A face turn leaves the grip fixed. A browser camera orbit, when introduced later, must not emit a cube rotation automatically. Solvedness ignores the grip but requires all canonical cubies to be solved.

`htm_count` and API `sequence.htm` count **executed face actions**: each outer face token costs 1, including `R2`; rotations cost 0. `R R` costs 2, while `R2` costs 1. `R R'` costs 2 despite its identity result. This is neither a shortest-solution distance nor a simplification pass. Inversion reverses token order and inverts every token, including rotations, without changing HTM cost. `sequence.rotations` separately counts rotation actions; `x2` is one rotation action, not two. Algorithm reduction and optimality proofs are not implemented here.

## Validation and legal reachability

Every public `CubeState` construction validates its complete coordinates. Serialized imports reject missing/unknown fields, unsupported schema versions, wrong array sizes, out-of-range values, floats/strings/booleans masquerading as integers, duplicate cubies, and invalid frames.

Facelet import additionally requires exactly nine of each color identity, a proper center frame, eight identifiable handed corners, and twelve identifiable edges. After normalization to fixed centers, all states must satisfy:

1. Every corner and edge identity occurs exactly once.
2. Corner orientations sum to 0 modulo 3.
3. Edge orientations sum to 0 modulo 2.
4. Corner permutation parity equals edge permutation parity.

For an ordinary fixed-center 3×3, these constraints are necessary **and sufficient** for legal reachability; an explicit solving sequence is not required to validate the state. See the state-space construction in [Rokicki’s cube group paper](https://kociemba.org/math/papers/rubik25.pdf). Equal color counts alone do not establish reachability. Examples rejected with specific errors include an isolated edge flip, isolated corner twist, two-edge or two-corner swap, duplicated cubie, mirrored corner, and reflected/incoherent center arrangement. Balanced twists/flips and matching odd permutations are accepted.

## Serialization and hashes

Schema 1 is exactly this object structure (shown solved):

```json
{
  "schema_version": 1,
  "cp": [0,1,2,3,4,5,6,7],
  "co": [0,0,0,0,0,0,0,0],
  "ep": [0,1,2,3,4,5,6,7,8,9,10,11],
  "eo": [0,0,0,0,0,0,0,0,0,0,0,0],
  "frame": "URFDLB"
}
```

`to_json()` uses sorted keys, compact separators, UTF-8-compatible text, and fresh JSON arrays; `from_json()` rejects malformed JSON, duplicate keys, invalid schema/coordinates, and oversized/deeply nested input. `state_hash` is SHA-256 of that exact serialization. `position_hash` uses the same procedure with `frame` omitted. Thus grip changes preserve position hash but change state hash. Hashes are reproducible identifiers, not authentication or evidence of a recorded move history.

## API and frontend ownership

| Endpoint | Behavior |
| --- | --- |
| `GET /api/cube` | Fresh validated solved snapshot. |
| `POST /api/cube/validate` | Import exactly one of `state` (schema object) or `facelets` (current-view string). |
| `POST /api/cube/apply` | The same state input plus `sequence`; return a new validated snapshot and normalized/inverse/count metadata. |
| `POST /api/cube/sequence` | Parse, invert, and count a sequence without assuming a cube state. |

These endpoints are **stateless** pure calculations. There is no shared global mutable cube, persistent session, move log, or WebSocket state stream in 1B. Each submitted state is revalidated. Errors return HTTP 422, with `detail.code`, `detail.message`, and optional `detail.position` for engine errors. Request-schema errors use FastAPI’s structured 422 response.

Snapshots carry the canonical state, current-view/canonical facelets, six rendered face arrays, palette, solvedness, and hashes. React stores and submits the opaque serialized snapshot, paints backend-provided stickers, and displays backend-provided counts and inverse text. It does not permute stickers, infer orientations, validate physical reachability, invert notation, or compute HTM. Pending commands do not optimistically change the cube. A rejected/failed command retains the last accepted snapshot; no state is displayed until one has actually arrived from the engine.

## M1C renderer extension

Snapshots now also derive 26 visible cubie slots and 54 sticker normals/colors from the exact current-view facelets. The canonical schema/hash format is unchanged. `/api/cube/plan` returns up to 128 individually verified transitions with signed local axes, short quarter-turn angles, affected slot IDs, inverse descriptors, and target snapshots. `/api/cube/scramble` creates a 20-turn legal random move walk through the same planner. Renderer geometry and interpolation never define a new logical cube state. History counts sum the engine-provided transition costs. See [M1C implementation and limits](MILESTONE_1C.md).

## Independent verification and fixture regeneration

Pytest runs without Node or external solver dependencies. The committed corpus `cubecue/backend/tests/fixtures/cubejs-1.3.2.json` contains outputs from pinned MIT-licensed [cubejs](https://github.com/ldez/cubejs): 32 named cases, 1,000 deterministic sequences (500 face-only and 500 allowing rotations), and 128 directly sampled legal cubie states with continuations. No solver is initialized. `cubejs` is installed only into ignored local tooling for regeneration and is not a runtime dependency.

Regenerate from the repository root:

```sh
npm install --prefix .tools/cube-oracle --no-save --ignore-scripts cubejs@1.3.2
node cubecue/scripts/generate-cube-fixtures.cjs
```

The generator uses an independent fixed-seed PRNG and imports no application engine code. Tests also freeze a published R-turn cubie state and all sticker index tuples, exercise all 27 move variants and all 24 frames, and check inverses, fourth powers, composition, parser errors, reachability rejection, immutable serialization, and API behavior. The small frontend fixture file is captured from engine snapshots and tests transport/rendering only; it is not an independent mathematical oracle.

## M2B staged-planning extension

The canonical representation, sticker/frame conventions, public parser, metric and existing hashes remain unchanged. New engine helpers implement exact layer predicates, temporary reference rebasing, fixed-grip outer-turn translation, projected piece-transition maps, and registry-only slice/wide compilation. All CFOP search transitions are derived from these helpers and every final stage is verified with full `CubeState` objects. The original 2B checkpoint kept these catalog-only; engine v2 now exposes wide/slice actions as described below. See [CFOP engine v1](CFOP_ENGINE.md) for the white-down reference, precise predicates, case identifiers and counting semantics.

## M2C targeting and grip helpers

Canonical serialization, indices, colors, HTM and hash semantics are unchanged. `reference_piece_views` maps reference piece identities through the engine's frame/color conventions to their actual viewer cubie IDs, positions and physical color identities. `rotation_sequence` searches the 24 valid frames for explicit shortest x/y/z rotation actions; it never changes physical cubie coordinates. These helpers drive coaching highlights and grip prefixes without competing frontend move logic. See [coaching conventions](COACHING.md).

## Engine v2: public wide/slice actions and reference keyboard

Public notation additionally accepts `Rw Lw Uw Dw Fw Bw` and `M E S`, with prime/double variants. Lowercase `r l u d f b` normalize to the corresponding wide token. Each is one history/animation action; expansions never become extra keyboard events. All rules remain inside `coach/cube.py`.

Wide turns rotate two layers clockwise looking at their named face. M follows L, E follows D, S follows F. The canonical implementation reuses outer/frame rules: `Rw=x L`, `Lw=x' R`, `Uw=y D`, `Dw=y' U`, `Fw=z B`, `Bw=z' F`; `M=x' R L'`, `E=y' U D'`, `S=z F' B`. These identities retain the resulting center frame, unlike the registry compiler which deliberately discards final grip when emitting fixed-frame outer algorithms. A slice changes center orientation without rotating every cubie; only explicit x/y/z count as whole-cube rotations.

The canonical representation, schema-1 serialization and hashes are unchanged. Engine version is `cube-v2`, so newly saved derived analysis receives a distinct engine version; previous recordings remain reconstructible. `HTM-outer-v1` retains its outer-equivalent interpretation: an outer or wide action costs 1; M/E/S costs 2 (two outer turns modulo whole-grip changes); primes and doubles cost the same as their quarter-turn counterparts; x/y/z cost 0. `face_turns` is the legacy count of non-whole-grip input actions, not the HTM weight. Ergonomic face penalties still describe explicit outer face tokens; no execution-speed model for wide/slice fingertricks is claimed.

Renderer descriptors rotate 9 visible cubies for an outer face, 17 for a wide turn, 8 for a middle slice, or all 26 for x/y/z. Independent sticker-matrix tests check exact forward/inverse endpoints for every extended token in all 24 grips; React only animates those descriptors and adopts the supplied snapshot once.

The Explorer defaults to the user-supplied physical-QWERTY layout. Shift does not modify its explicit mappings, and the direct quarter/prime/double move buttons are independent. 3/4 decrease/increase left-side layer width; 7/8 increase/decrease right-side width, bounded to 1–2 for 3×3. The affected side keys and displayed labels update together; Space resets widths. These `<`/`>` selectors adjust layers, not camera or playback. Their meaning was checked against the [upstream virtual key-map implementation](https://github.com/cs0x7f/cstimer/blob/master/src/js/twisty/twistynnn.js); binding data comes from the user's image, and no upstream implementation code is incorporated. Face-letter shortcuts remain an explicit alternative.

Shortcuts ignore text/select/contenteditable fields, IME composition, held-key repeats and browser modifier combinations. Ctrl/Command Z and redo work outside editing fields. Physical key positions take precedence over translated characters. Keyboard opt-out does not disable clickable move controls. Layer-selection refs update synchronously before queued key moves; all actual transformations still come from the backend.

## Shared simplification and seeded engine checks (P2-M04)

`coach.cube.simplify_sequence` owns adjacent identical-action cancellation. It accepts
notation strings or lists/tuples of validated `Move` objects, just like the existing
format/inverse/count helpers. Notation input passes the original parser, character
and group limits; typed input retains the existing Move-list validation. Both
enforce the 2,048-action limit before reduction. A cancelling prefix never hides
malformed trailing notation or allows an over-limit input.

Only consecutive tokens with the same normalized action combine modulo four;
cancellations can expose another adjacent pair. This applies to outer, wide,
slice and whole-grip actions. It preserves both physical position and final grip.
It never commutes turns, removes a rotation across a face turn, proves a shortest
sequence, or rewrites recorded events. The former `analysis.service.simplify` and
`cfop.alternatives.simplify` names import this same function for compatibility.

Executed HTM, action and rotation counts still describe the original input.
For example, `M M' Rw2 Rw2 x` executes 6 HTM, four non-grip actions and one grip
rotation even though its simplified equivalent is `x` with 0 HTM. Schema-1
serialization, engine version, hashes, saved records and API results are unchanged.
The scanner imports the engine's face-order constant rather than defining a copy.

The deterministic `tests/test_cube_properties.py` tier uses seed `0xC0BE04` and
3,000 distinct directly sampled legal cubie positions, balanced twists/flips and
matched permutation parity. It covers all 24 frames and all 54 supported action
variants across mixed sequences; checks full-state simplification, inverse,
parser/JSON/facelet conversions, frame-sensitive hashes and exact transition-plan
replay; and checks malformed/programmatic inputs and original limits. A separately
injected seeded RNG tests 100 twenty-turn outer-face scrambles without changing
runtime `SystemRandom` or the honest random-move-walk description.

These properties complement the frozen independent cubejs corpus and sticker-matrix
vectors above. Self-consistent round trips alone do not establish mathematical
correctness, uniform random-state scrambling, solver optimality, camera accuracy,
or human usability. No golden fixtures or existing tests are replaced.

Run from the repository root with the installed backend environment:

```sh
cubecue/backend/.venv/bin/python -m pytest cubecue/backend/tests/test_cube_properties.py -q
```

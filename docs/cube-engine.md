# Cube state and move engine

The cube engine uses a compact text state rather than a collection of rendered
blocks. This makes the same state usable by the validator, solvers, editor, and
3D view. For notation and the fixed technique reference sequences, see
[Notation and algorithms](./notation-and-algorithms.md); for solver behavior and
playback, see [Solver and rendering](./solver-and-rendering.md).

## Facelets: 54 stickers in a fixed order

A state is a 54-character string. Each character names the face colour on one
sticker, using the face letters `U`, `R`, `F`, `D`, `L`, and `B`. The six faces
are concatenated in **URFDLB** order, with nine facelets per face:

| Face | Facelet indices | Center index |
| --- | ---: | ---: |
| U | 0–8 | 4 |
| R | 9–17 | 13 |
| F | 18–26 | 22 |
| D | 27–35 | 31 |
| L | 36–44 | 40 |
| B | 45–53 | 49 |

Within each group of nine, indices are row-major: top row to bottom row, and
left to right as viewed straight onto that face. In code,
`facelet(faceIndex, row, col) = faceIndex * 9 + row * 3 + col`; rows and columns
are zero-based. The solved state is
`UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB`.

The indexing is tied to 3D coordinates, not to an arbitrary net drawing. The
cube axes are `x` right, `y` up, and `z` toward the front. Each face has an
outward normal and face-relative right/up vectors; a sticker at row `r`,
column `c` has position
`normal + (c - 1) * right + (1 - r) * up`. In particular:

| Face | Outward normal | Face-right | Face-up |
| --- | --- | --- | --- |
| U | +y | +x | −z |
| R | +x | −z | +y |
| F | +z | +x | +y |
| D | −y | +x | +z |
| L | −x | +z | +y |
| B | −z | −x | +y |

This convention is shared with the renderer and is why a face's apparent
left-to-right order can differ from another face's in world coordinates.
Definitions live in [`facelets.ts`](../src/core/cube/facelets.ts).

## Cube codes

[`code.ts`](../src/core/cube/code.ts) defines the versioned interchange format:

```text
CC1 + 54 characters from URFDLBX
```

The result is exactly 57 alphanumeric characters. The payload retains the facelet
order above and the painted sticker identities, including centre assignments.
`X` encodes a `?` sticker so even an incomplete starting painter has a shareable
representation, although incomplete codes cannot be imported. For example, solved is:

```text
CC1UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB
```

Encoding checks the representation, not physical solvability. Decoding trims surrounding
whitespace, accepts lowercase, checks the version/alphabet/length, and reuses exact-target
validation for physical legality (including corner chirality). Success returns both the
exact painted state and its centre-normalized equivalent. Solver and custom challenges
preserve the exact state; a challenge's solved goal follows its own centre identities.
Bundled challenge data requires standard centre identities. Invalid codes report format versus state errors.
No solver search, checksum, compression, encryption or appearance metadata is involved.

## How moves change a state

The engine builds a permutation of the 54 sticker positions for each move.
`perm[j]` identifies the old facelet whose colour lands at destination `j`;
`applyMove` reads those characters into a new string. A quarter turn is
calculated by rotating both a sticker's cubie position and its outward normal
around the relevant axis. The result is cached by face and turn amount. Applying
an algorithm is simply applying its moves in sequence.

The face turns `U R F D L B` affect the outer layer in the positive direction of
that face's outward normal. `M` selects the middle layer (`dot(position, axis) =
0`) using L's outward normal as its axis, so its clockwise direction follows
L. `x` rotates all stickers around R's outward normal. Both `M` and `x` are
implemented by the same geometric permutation machinery as face turns. Their
notation and parser limits are described in [Notation and algorithms](./notation-and-algorithms.md).

The independent permutation test compares random face-turn algorithms against
`cubejs`; other tests check inverse sequences and the M/x cases. These are unit
tests of the state engine, not a claim that a browser renderer or native build
was exercised.

## Validating a cube

[`validateFacelets`](../src/core/validation/validate.ts) checks that the input
has exactly 54 characters, uses only the six face letters, and has nine of each
letter. The six center stickers must be distinct. Their observed colours then
define a mapping back to standard face letters, allowing a cube whose colour
names have been renamed to normalize to a standard URFDLB state.

After normalization, the validator groups stickers by their 3D cubie positions
and checks that every edge and corner is a known piece with no duplicates. It
also checks the global cube constraints: edge-flip sum is even, corner-twist
sum is divisible by three, and edge and corner permutation parity agree. An
invalid result contains issue codes and the relevant facelet indices for
highlighting. A valid result includes `normalized`.

Target validation adds a corner-chirality round-trip check using `cubejs`:
mirrored corner arrangements that the general piece-colour-set checks alone
cannot represent are rejected as `invalid_piece`. This extra check is visible
in [`targetState.ts`](../src/core/solver/targetState.ts) and its target tests.

## Exact and partial targets

A target is also a 54-character facelet string, but may use `?` for an
unspecified sticker. A question mark means “any colour is acceptable here”; it
is not a seventh colour. All other characters must be face letters. A target
must have the same 54-character shape, may not specify more than nine stickers
of one colour, and may not specify a centre that disagrees with the start
cube's centre colour.

Validation normalizes the specified colours using the start state's centre
mapping, then looks for a legal reachable completion. It assigns real edge and
corner pieces and orientations to target slots while enforcing unique pieces,
orientation sums, and matching corner/edge parity. If several completions are
possible, it prefers a legal completion with fewer sticker differences from
the start state; this is a convenient completion, not a promise that it is the
nearest target under move distance. If the start already matches the mask, the
start itself is returned as the completion. An impossible partial target
returns `target_no_completion`.

The target matcher compares all non-`?` positions only. This distinction
matters for solving: the optimal solver searches the wildcard mask itself,
whereas the other methods solve via one valid completion. See
[target solving and guarantees](./solver-and-rendering.md#targets-and-what-a-solution-guarantees).

## Source and test references

- [Facelet ordering and coordinate geometry](../src/core/cube/facelets.ts)
- [Move permutations and parser](../src/core/cube/moves.ts)
- [Cube legality checks](../src/core/validation/validate.ts)
- [Target completion and matching](../src/core/solver/targetState.ts)
- [Cube engine tests](../tests/unit/cube.test.ts)
- [Validation tests](../tests/unit/validate.test.ts)
- [Target-state tests](../tests/unit/targetState.test.ts)

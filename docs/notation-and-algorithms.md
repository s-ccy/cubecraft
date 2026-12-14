# Move notation and algorithm references

Algorithms are stored as move sequences and interpreted by the same facelet
engine used by the solvers. This page first explains the notation accepted by
the parser, then separates the project's fixed teaching references from the
solver's search-generated sequences.

For the 54-character state and coordinate convention, see
[Cube state and move engine](./cube-engine.md). For solver stages, targets,
workers, and playback, see [Solver and rendering](./solver-and-rendering.md).

## The parser's move alphabet

The move parser accepts one whitespace-separated token per move. The token is
one of the six face letters (`U R F D L B`), the middle slice `M`, or the whole
cube rotation `x`, optionally followed by `2` or `'`.

| Suffix | Meaning | Internal amount |
| --- | --- | ---: |
| none | Clockwise quarter turn as viewed from that face | 1 |
| `2` | Half turn | 2 |
| `'` | Counter-clockwise quarter turn | 3 |

Examples: `R`, `U2`, `F'`, `M`, and `x'`. An algorithm such as
`R U R' U'` parses to four `{ face, amount }` moves. The parser trims leading
and trailing whitespace; an empty or whitespace-only string gives an empty
sequence. A malformed token throws `AlgorithmParseError`, with the offending
token and its zero-based token position.

This is deliberately a small grammar. It does **not** parse parenthesized
groups, repetition counts, comments, commas, wide turns such as `Rw`, or the
other slice letters `E` and `S`. `x` is the only supported whole-cube
rotation. `M` turns the center layer parallel to L/R, in L's direction.

`formatMove` and `formatAlgorithm` emit the same compact syntax. Inversion
reverses move order and swaps clockwise with counter-clockwise; a half-turn is
its own inverse. The implementation is in
[`moves.ts`](../src/core/cube/moves.ts). Parser tests cover formatting,
invalid-token positions, algorithm/inverse round trips, and comparison with
`cubejs`; [Roux move tests](../tests/unit/rouxSolver.test.ts) exercise `M` and
`x`.

## Fixed reference algorithms

The technique data contains **nine fixed algorithms**: 2 basics, 3 OLL, and 4
PLL. These are the project's actual stored sequences, not claims that one of
the staged solvers uses those sequences internally.

| ID | Category | Stored sequence |
| --- | --- | --- |
| `sexy` | Basics | `R U R' U'` |
| `sledgehammer` | Basics | `R' F R F'` |
| `sune` | OLL | `R U R' U R U2 R'` |
| `antisune` | OLL | `R U2 R' U' R U' R'` |
| `oll33` | OLL | `F R U R' U' F'` |
| `tperm` | PLL | `R U R' U' R' F R2 U' R' U' R U R' F'` |
| `yperm` | PLL | `F R U' R' U' R U R' F' R U R' U' R' F R F'` |
| `uaperm` | PLL | `R U' R U R U R U' R' U' R2` |
| `jbperm` | PLL | `R U R' F' R U R' U' R' F R2 U' R' U'` |

Names and descriptions are localized elsewhere; the algorithms themselves are
the data in [`techniques.ts`](../src/data/techniques.ts). The test suite parses
each sequence, checks that it changes solved, and verifies that applying its
inverse restores solved.

The demo data is generated from each stored sequence rather than listing more
fixed algorithms. It creates four variants: standard, inverse, mirrored, and
upside-down. Each demo's start state is obtained by applying the inverse of
that variant to solved, so playing the demo sequence returns to solved. Thus
nine stored references yield 36 generated demonstrations; the latter count is
derived from the four variants per technique, not 36 separately authored
sequences. See [`techniqueDemos.ts`](../src/data/techniqueDemos.ts) and
[`techniques.test.ts`](../tests/unit/techniques.test.ts).

## Stored algorithms versus solver output

The words “beginner,” “CFOP,” and “Roux” describe stage goals in the current
solver implementation, not a fixed sequence catalog. Their moves are generated
by search from the input state. For example, the beginner solver searches
cross, first-layer, middle-layer, orientation, and final-permutation goals;
CFOP searches cross/F2L/OLL/PLL goals; Roux searches its blocks, CMLL, and an
M/U-only LSE goal. Stage boundaries and constraints are code-defined, while
the actual turns can vary with the state. The `optimal` and `two-phase`
methods also generate sequences rather than selecting a table entry from the
technique library.

Consequently, do not copy solver output into this reference list as though it
were a universal human algorithm, and do not infer that the staged methods
execute the nine stored examples. See [the solver-method
overview](./solver-and-rendering.md#five-methods-two-kinds-of-output).

## Source and test references

- [Parser, formatting, inversion, and move application](../src/core/cube/moves.ts)
- [Nine stored technique algorithms](../src/data/techniques.ts)
- [Generated technique demo variants](../src/data/techniqueDemos.ts)
- [Parser and move-engine tests](../tests/unit/cube.test.ts)
- [Reference algorithm and demo tests](../tests/unit/techniques.test.ts)
- [Slice and rotation move tests](../tests/unit/rouxSolver.test.ts)

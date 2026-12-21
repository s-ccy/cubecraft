# Solving, viewing, and playback

CubeCraft has five solver choices, but they do not all mean “the same solver
with a different label.” Some return a general-purpose two-phase solution;
others search for named human-style stages; and the optimal method searches
for a shortest face-turn solution. The app can show these move sequences in a
3D view, but the view is a presentation of the facelet state, not the source of
truth.

For the state format and legality rules, begin with [Cube state and move
engine](./cube-engine.md). For the exact parser grammar and the nine stored
reference algorithms, see [Notation and algorithms](./notation-and-algorithms.md).

## Five methods, two kinds of output

The method identifiers are `two-phase`, `optimal`, `beginner`, `cfop`, and
`roux`. A `MethodSolution` contains a flat move sequence and, where available,
named stages. Each stage's moves concatenate to the full sequence.

| Method | What the implementation does | Stage shape |
| --- | --- | --- |
| **Two-phase** | Validates and centre-normalizes the state, then asks `cubejs` for a Kociemba-style two-phase solution. The result is checked by applying it with CubeCraft's own move engine. It is not promised move-optimal. | One flat sequence; no named stages. |
| **Optimal** | Runs an IDA* face-turn search guided by corner and edge pattern databases. It minimizes the half-turn metric (HTM): every face quarter-turn, inverse turn, or half-turn costs one. | An `optimal` stage when moves are needed; no stage for an already-matching state. |
| **Beginner** | Searches a sequence of layer goals: cross, first layer, middle layer, last-layer orientation, and final permutation. | `cross`, `first-layer`, `middle-layer`, `last-layer-orientation`, `last-layer-permutation`. |
| **CFOP** | Searches cross, a combined first-two-layers goal, last-layer orientation, and full permutation. | `cross`, `f2l`, `oll`, `pll`. |
| **Roux** | Searches first block, second block, CMLL (all corners plus the block edges), then solves LSE in the `M`/`U` move set. | `first-block`, `second-block`, `cmll`, `lse`. |

Beginner, CFOP, and Roux are **search-generated stages**, not fixed human
algorithms. For each stage the code sets cubie constraints and searches for
moves that reach them; solved pieces are included in later goals when they
must remain solved. Roux's LSE is constrained to `M` and `U`. Stage sequences
are optimized stage by stage under the search's move-cost metric, not as one
globally shortest solution across the complete named method. They should not be
presented as memorized algorithm sequences. The stored human-reference
sequences are a separate set of nine algorithms listed in
[Notation and algorithms](./notation-and-algorithms.md).

The stage names correspond to these concrete goals in the current code:

- Beginner and CFOP build the D cross (`DR`, `DF`, `DL`, `DB`), then the four D
  corners (`DFR`, `DLF`, `DBL`, `DRB`) and four middle edges (`FR`, `FL`, `BL`,
  `BR`). Beginner names the first layer and middle layer separately; CFOP
  combines those goals as F2L. OLL or last-layer orientation keeps the lower
  layers solved and makes all nine U facelets `U`; PLL then requires the full
  solved state.
- Roux's first block uses `DLF`, `DBL`, `DL`, `FL`, and `BL`; the second adds
  `DFR`, `DRB`, `DR`, `FR`, and `BR`. CMLL solves all eight corners and the six
  block edges (`DL`, `FL`, `BL`, `DR`, `FR`, `BR`); LSE solves the full cube
  using only `M` and `U`.

The two-phase solver initializes `cubejs`'s lookup tables once; its source
documents roughly three seconds for that initialization. The optimal and
staged solvers also build and cache search tables as needed. No solver page
guarantees a completion time for arbitrary input.

## Targets and what a solution guarantees

A target can specify a complete state or a partial facelet mask using `?`.
Target validation first finds a legal reachable completion, as described in
[the target-state guide](./cube-engine.md#exact-and-partial-targets).

For `optimal`, a complete target is solved as a relative state: the search is
transformed from “start to solved” into “start to this target.” For a partial
target, the pattern databases are seeded with all compatible abstract states,
so the search can finish at any state matching the mask. It does **not** limit
itself to the one preferred completion returned by validation. In both cases,
the search uses only the 18 face turns (`U R F D L B`, each with quarter,
half, and inverse turns), with each move costing one HTM unit.

The implementation increases the IDA* bound and uses admissible pattern
database distances. There is no configured depth or time cutoff. Thus, for a
valid normalized input, when it returns, the optimal method's result is a
shortest solution in this face-turn HTM search space, including the shortest
path to any matching partial-target state. It does not claim optimality in a
metric that counts a half-turn as two quarter-turns, nor among algorithms with
slices or whole-cube rotations. Exact search can take substantial time and
memory; absence of a code-level limit is not a browser-performance guarantee.

For `two-phase`, `beginner`, `cfop`, and `roux`, a target is handled by solving
the start to solved, then appending the inverse of a two-phase solution from a
chosen valid target completion to solved. That last segment is named `target`.
This constructs a path to the target, but does not optimize the total path to
the target. If the input already matches the target mask, all methods return
zero moves. The comparison result reports `goalMode: 'standard'` for optimal
and `goalMode: 'constructed'` for the completion-based methods.

### Solver request and progress flow

The comparison worker accepts a facelet state, method, and optional target. It
posts progress updates (`stage`, `depth`, `nodes`) and then a result or error.
The UI client starts one worker for a comparison job and exposes a `cancel`
function. Cancellation terminates that worker and rejects the job; it is not a
cooperative cancellation message inside the search.

```mermaid
sequenceDiagram
    participant UI as Solver UI
    participant Client as solveMethodInWorker
    participant Worker as comparison.worker
    participant Dispatch as solveWithMethod
    participant Search as selected solver

    UI->>Client: facelets, method, optional target
    Client->>Worker: postMessage(request)
    Worker->>Dispatch: validate and dispatch
    Dispatch->>Search: solve with progress callback
    loop During search / table setup
        Search-->>Worker: {stage?, depth, nodes}
        Worker-->>Client: progress
        Client-->>UI: onProgress(progress)
    end
    Search-->>Dispatch: solution or validation result
    Dispatch-->>Worker: ComparisonResult
    Worker-->>Client: result
    Client->>Worker: terminate after settlement
    Client-->>UI: resolve promise
```

The older standard solve client has a different protocol: it uses a shared
worker and correlates `{id, facelets}` requests with `{id, result}` or
`{id, error}` responses. It has no progress or per-request cancellation API.
These protocols are implemented in
[`comparisonClient.ts`](../src/core/solver/comparisonClient.ts),
[`comparison.worker.ts`](../src/core/solver/comparison.worker.ts),
[`solveClient.ts`](../src/core/solver/solveClient.ts), and
[`solver.worker.ts`](../src/core/solver/solver.worker.ts).

The unit tests use a fake worker to verify messages, progress forwarding,
termination, and cancellation behavior. They do not establish that workers
start successfully in every browser or native WebView environment.

## How a facelet state becomes a 3D cube

`CubeView` owns the renderer lifecycle and passes facelet, appearance, and
highlight updates to `CubeRenderer`. The renderer creates 26 cubie groups and
54 sticker meshes. Each sticker keeps a `homeLetter`, used to keep highlights
attached to the sticker's solved face identity as it moves. For displayed
colours, the renderer locates each mesh by its current cubie position and
normal, looks up the corresponding facelet index, and applies the character
from the current 54-character state. The state string therefore remains the
colour authority, while sticker geometry preserves identity.

The default palette is shared by the renderer and the CSS-based facelet editor:
U white (`#ffffff`), R red (`#c41e3a`), F green (`#009e60`), D yellow
(`#ffd500`), L orange (`#ff5800`), and B blue (`#0051ba`). Users can instead
select patterns, numbers, words, drawings, or images; these are rendered as
canvas textures. The palette and appearance settings are defined in
[`faceColors.ts`](../src/shared/faceColors.ts) and
[`settingsStore.ts`](../src/app/settingsStore.ts).
Newer textile-inspired patterns share SVG artwork between the painter and 3D textures.
[`displayNames.ts`](../src/shared/displayNames.ts) resolves paint identity names for
validation and tooltips, including localised automatic names and saved custom names.

A move animation temporarily attaches the affected layer's cubies to a pivot,
rotates the pivot, then rounds cubie positions back to the grid. A half-turn
takes twice the supplied quarter-turn duration. Facelet or appearance updates
arriving mid-turn are held until the cubies are back in place. Camera controls
are separate from cube turns: the buttons orbit by 15 degrees, zoom by a factor
of 1.25, or reset the saved camera view; OrbitControls also supports mouse and
touch dragging, with panning disabled. If renderer construction fails, the
view shows its unavailable notice. These behaviors are read from source; this
documentation does not claim that WebGL, canvas textures, pointer controls, or
native rendering were exercised in an integration test.

## Playback state and controls

### Interactive Challenges

[ChallengesPage](../src/features/challenges/ChallengesPage.tsx) reuses the same
`CubeView.animateMove` imperative API for user-selected turns rather than autoplay.
It updates logical facelets and the attempt's move history before starting each
animation, locks the move grid until that promise settles, and recognises completion
after the final animation. Attempt generations discard stale callbacks after give-up
or restart. Resetting an attempt remounts its view so an old animation cannot affect
the new cube.

`CubeView` accepts `controlsDisabled` and `masked`. These disable both camera buttons
and OrbitControls pointer/wheel input; masking also hides the cube and overlays
**Paused**. Existing solver/lesson/technique viewers keep their enabled defaults.
Pausing freezes accumulated elapsed time immediately, including mid-animation; a
solving turn that finishes under the mask is recorded on resume. Elapsed time is
derived from monotonic timestamps, not the number of interval ticks, so hidden-page
timer throttling does not discard time.

[catalogClient.ts](../src/features/challenges/catalogClient.ts) loads individual JSON
files from [data/challenges](../src/data/challenges) at startup. Each contains a stable
numeric ID, starting cube code and precomputed solution; no catalogue worker or runtime
generation remains. The loader validates states and solutions, then sorts by solution
length (PAR) and stable ID before numbering and pagination.

Custom imports use `solveMethodInWorker` with `two-phase` once. The verified solution
and starting code are stored with a stable custom ID and manual list order. Loading,
reordering or reopening saved custom challenges does not solve them again.
PAR describes the saved solution length, not an optimal-distance guarantee.
See the [Challenges user guide](user-guide.md#challenges-section) for record and
navigation behaviour, and the [persistence architecture](architecture.md#persistence-architecture)
for storage keys.

### Sequence playback

[`useCubePlayback`](../src/app/useCubePlayback.ts) is the stateful bridge
between a move sequence and a `CubeView` ref. Its public state includes the
current 54-character `state`, the `moves`, an `index` counting moves already
applied, `playing`, and `busy` (one animation in flight).

- `load(start, moves)` replaces the sequence, returns the index to zero, and
  invalidates an older auto-play loop.
- `play` and `reverse` apply moves forward or backward until the sequence end,
  start, pause, or replacement. Reverse applies the inverse of the preceding
  move.
- `stepForward` and `stepBack` apply one move when idle. State and index are
  committed before asking the view to animate, so the renderer receives the
  target facelet state for that turn.
- `pause` prevents another move after the in-flight animation completes.
- `rewind` restores the saved starting state and keeps the loaded sequence; it
  does not animate the return.

Refs mirror the React state so asynchronous loops see current values. Animation
duration follows the saved slow/normal/fast/very-fast setting (800/400/150/33 ms for quarter
turns); half-turns are twice that duration. `PlaybackControls` disables
forward/back/step actions at the sequence boundaries or while playing/busy.
The player can be used by solver, lesson, and technique screens.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> SingleStep: stepForward / stepBack
    SingleStep --> Idle: animation done
    Idle --> ForwardBetweenMoves: play
    ForwardBetweenMoves --> ForwardAnimating: apply next move
    ForwardAnimating --> ForwardBetweenMoves: animation done; more moves
    ForwardBetweenMoves --> Idle: pause / end / replacement
    ForwardAnimating --> PausedFinishing: pause
    ForwardAnimating --> PausedFinishing: replacement
    PausedFinishing --> Idle: in-flight animation done
    Idle --> BackwardBetweenMoves: reverse
    BackwardBetweenMoves --> BackwardAnimating: apply inverse move
    BackwardAnimating --> BackwardBetweenMoves: animation done; more moves
    BackwardBetweenMoves --> Idle: pause / start / replacement
    BackwardAnimating --> PausedFinishing: pause
    BackwardAnimating --> PausedFinishing: replacement
    Idle --> Idle: rewind or load
```

`SingleStep` has `busy=true`; the between-moves autoplay states have
`playing=true` and `busy=false`; the autoplay animation states have both
`playing=true` and `busy=true`. `PausedFinishing` has `playing=false` while
`busy=true`, because pause allows the current animation to finish. These are
logical states of the hook; the diagram does not imply that React renders every
transition synchronously.

```mermaid
flowchart LR
    Facelets["54-character facelet state"] --> Client["solveMethodInWorker"]
    Client --> Worker["comparison.worker"]
    Worker --> Method["solveWithMethod"]
    Method --> Validate["validateFacelets / normalize"]
    Validate --> Methods["two-phase / optimal / beginner / CFOP / Roux"]
    Methods --> Worker
    Worker --> Client
    Client --> Playback["useCubePlayback: state + moves + index"]
    Controls["PlaybackControls"] --> Playback
    Playback --> View["CubeView"]
    View --> Renderer["CubeRenderer"]
    Settings["appearance + animation settings"] --> View
    Renderer --> Canvas["WebGL canvas and sticker materials"]
    Appearance["faceColors + patterns / labels / artwork"] --> Renderer
```

## Source and test references

- [Method selection and target reconstruction](../src/core/solver/compareMethods.ts)
- [Two-phase solver](../src/core/solver/solver.ts)
- [Optimal search](../src/core/solver/optimalSolver.ts)
- [Beginner and CFOP stages](../src/core/solver/humanSolvers.ts)
- [Roux stages](../src/core/solver/rouxSolver.ts)
- [Target validation and matching](../src/core/solver/targetState.ts)
- [Comparison worker client tests](../tests/unit/comparisonClient.test.ts)
- [Optimal search and guarantee examples](../tests/unit/optimalSolver.test.ts)
- [Target solving tests](../tests/unit/targetSolving.test.ts)
- [Human-stage tests](../tests/unit/humanSolvers.test.ts)
- [Roux move/stage tests](../tests/unit/rouxSolver.test.ts)

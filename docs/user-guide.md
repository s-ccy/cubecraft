# Using CubeCraft

[Documentation home](README.md) · [Getting started](getting-started.md) · [Notation reference](notation-and-algorithms.md)

The navigation bar opens Dashboard, Learn, Techniques, Challenges, Solver and Settings.
A footer on every page links to the **Privacy policy** and About.
Examples below use the English interface labels; other languages have equivalent controls.
There is no sign-in, cloud account or saved library of solves.

## Main dashboard

The dashboard introduces the application and links to Learn, Techniques, Challenges,
Solver, Settings and About. The top navigation remains available on every page.
Unknown application routes return to the dashboard.

Bookmarks use hash routes, for example `#/learn`, `#/techniques` and `#/solver`.
On a repository-hosted site, the URL can be `/cubecraft/#/solver`.

## Learning section

The Learn overview lists **50 lessons in nine modules**. You can follow them in order or
open any lesson directly.

| Module | What it covers |
| --- | --- |
| 1 — Getting Started | Faces, colours, centres/edges/corners, piece movement, orientation and handling. |
| 2 — Cube Notation | Face letters, prime/double turns and sequences. |
| 3 — Basic Concepts | Types of turns, orientation versus permutation, centres and states. |
| 4 — Beginner Solving Method | Layers, white cross/corners, middle edges and last-layer stages. |
| 5 — Last-Layer Methods: OLL and PLL | Orientation, permutation, two-look methods and recognition/alignment. |
| 6 — Speed-Solving Techniques | CFOP, F2L, advanced pair setups, efficient cross, lookahead, finger tricks and practice. |
| 7 — Alternative Solving Methods | Roux, ZZ, Petrus and other established approaches. |
| 8 — Advanced Concepts | Commutators, conjugates, cancellations, rotations, efficiency, optimisation and recognition. |
| 9 — Guided Case Studies | Sledgehammer, Sune, Antisune, OLL 33 and T/Y/Ua/Jb PLL examples. |

**OLL** means Orientation of the Last Layer: making the last-layer stickers face the
right direction. **PLL** means Permutation of the Last Layer: moving those oriented
pieces to the right places. One-colour top stickers alone do not mean the cube is solved;
the side colours must also match their centres.

### Reading a lesson

Each lesson has a title, summary and explanatory sections. Navigation at the top and
bottom provides **Previous lesson**, **Next lesson**, **Back to Learn overview** and
**Back to dashboard**. The lesson count/progress bar shows your **position in the course**.
It is not a completion score and does not save which lessons you have finished.

Not every lesson has an animation. Some demonstrate a static highlighted cube; others
teach through text alone. In particular, Module 5's current lessons are textual.

### Visual and text demonstrations

- **Visual demo** shows the 3D cube, the sequence and shared playback controls.
- **Text explanation** lists turns in words, such as turning the Right face clockwise.
  It does not provide the visual playback controls.
- Glowing stickers identify highlighted face-colour groups; they are teaching aids,
  not a statement that every glowing piece is already solved.

Some beginner demos start solved to show a move's effect. Demos marked as cases are
created by reversing their displayed sequence and then playing it back to solved.
Pause before switching views if you want to inspect a stable step.

## Techniques section

Search by the **translated technique name or algorithm text**, not by all explanatory prose.
Category buttons filter **All**, **Basics**, **OLL** and **PLL**. Choose a result to see:

- its description and intended use;
- a tip and a watch-out;
- the current demonstration variant and move sequence;
- the 3D demo and playback controls.

Filtering the list does not automatically clear the selected detail panel: a previously
selected technique can remain visible even when it is not in the filtered results.

### Four demonstration variants

| Variant | What changes |
| --- | --- |
| Technique | Uses the listed sequence; its inverse generates the starting case. |
| Inverse | Reverses move order and turn direction; the original sequence generates its case. |
| Mirrored | Reflects left/right: R and L swap and turn directions reverse. |
| Upside down | Adapts the grip by swapping U/D and R/L while keeping turn amounts. |

All technique demonstrations are constructed to finish solved when all moves are played.
That does **not** mean the sequence solves any arbitrary physical scramble.
Match the described case, centres and viewing orientation before applying an algorithm.
See [Notation and algorithms](notation-and-algorithms.md) for the actual library reference.

## Challenges section

Open **Challenges** (`#/challenges`) between Techniques and Solver. There are many
near-solved cases, constructed using one to six face turns. The app loads their
starting states and precomputed, verified solutions from bundled data files at startup;
it does not generate or solve this catalogue at runtime. Each solution's move count is
that case's **PAR**; it is not guaranteed to be the shortest possible solution.
The paginated table is sorted by increasing PAR (easiest first), with 12 challenges per
page, and shows the challenge number, PAR, your fewest moves and your best time.
A dash means no saved record.

1. Open a challenge to see its starting cube, PAR and personal records. Before starting,
   the cube is visible from a fixed angle; rotating, zooming and face moves are disabled.
2. Select **Start** to begin the timer and unlock the view controls and move grid.
   Each row offers a face's clockwise, inverse and half-turn moves. Moves use the
   cube's original U/R/F/D/L/B reference, regardless of camera angle.
3. Move buttons are disabled until the current animation finishes. Each button press
   counts as one move, including a half-turn (`2`); redundant moves are not removed.
4. **Pause** stops the timer and hides the cube behind **Paused**, disabling camera,
   zoom and move controls. **Unpause** resumes. If paused during a turn, that animation
   can finish behind the mask; a final solving turn is recognised on unpause.
5. **Give up** ends the attempt and resets the cube, time and move count without saving
   a result. Finish or give up before returning to the list to select another challenge.
6. Completing the cube stops the timer when the final animation finishes. Time and move
   records are compared **independently**: a faster solve can keep an older shorter
   solution, and a shorter solve can keep an older faster time. Equal records are retained.

**Reveal my shortest solution** and **Reveal PAR solution** independently show/hide their
move sequences at any time, including before or during attempts. Revealing a solution
does not invalidate a result. The personal sequence is the saved shortest completion,
not necessarily the fastest attempt. **Clear this challenge's records** asks for
confirmation, then deletes both personal records for only that challenge.

Navigating to another app page keeps the selected challenge and attempt alive in the
background. A running timer continues; a paused timer stays paused. Reloading or closing
the app discards the active attempt, but saved records remain in this device's local
storage. There is no cloud sync. Clearing site/app data removes the records; resetting
the cube display does not. Storage errors are shown explicitly; a failed completion
save can be retried before starting another attempt or leaving the challenge detail.

### Sharing and custom challenges

Each challenge detail shows its starting **Current cube code**, even while the attempt
is in progress. Choose **Copy cube code**, or select the read-only field and copy
manually if clipboard access is blocked.

Under **Custom challenges**, paste a valid code and choose **Add custom challenge**.
The cube must be complete, physically possible and not already solved. A local
two-phase worker calculates its PAR once; the state, solution and list position are
then saved. Reloading uses the stored solution without solving it again. Custom
challenges use the same timed-attempt controls and independent personal records.
Codes with reassigned centre identities retain their exact painted identities in both
custom challenges and Solver. Completing a custom challenge means matching its own
six centre colours, not replacing them with the default scheme.

Custom challenges have their own paginated list. Use the up/down arrows to move an
entry one position, including across page boundaries. Its records follow its stable
identity, not its displayed position. **Delete custom challenge** asks for confirmation
and removes that entry and its personal records; it does not affect built-in cases.
The built-in list always stays sorted by PAR. Custom challenges and their order remain
local to this browser/app profile; clearing site/app data removes them.

### Cube code format

Codes contain only letters and digits: `CC1` followed by 54 sticker letters in the
standard URFDLB, row-major facelet order. `X` represents an unknown `?` sticker.
They encode state, not a solution, camera angle, display colours/artwork, time or record.
Case-insensitive input and surrounding whitespace are accepted. Unknown versions,
wrong lengths and impossible/incomplete states are rejected on import. The code is
plain state data, not encryption or a checksum. See [Cube engine](cube-engine.md#cube-codes)
for the exact format.

## Cube Solver

The Solver has a starting-state editor, optional desired end-state editor, Solve/Cancel
controls and a comparison/output area. A newly opened Solver starts with a solved cube.

```mermaid
flowchart TD
    Start["Enter starting state"] --> Goal["Optionally enter desired end state"]
    Goal --> Validate["Validate both states when solving"]
    Validate -->|invalid| Correct["Read issues and correct input"]
    Correct --> Start
    Validate -->|valid| Search["Run five method searches"]
    Search --> Ready["Keep completed verified solutions"]
    Search --> Cancel["Cancel individual or remaining searches"]
    Ready --> View["Choose a solution and inspect playback/stages"]
```

### Manual cube input

The unfolded cube net is arranged as follows. Each letter represents a **3×3 face**,
not one sticker; the net stays in this physical orientation even in Arabic RTL mode.

```text
        U
    L   F   R   B
        D
```

U/R/F/D/L/B mean Up/Right/Front/Down/Left/Back in your chosen reference grip.
For side faces, keep the original Up edge at the top. The Up face is viewed with its Back
edge at the top; the Down face with its Front edge at the top. The camera orientation
table below gives all four neighbouring edges for every face.

1. Select a face identity from the palette.
2. Click a sticker, or press and drag across stickers with a mouse/touch pointer.
3. Repeat for all faces. Keyboard activation of sticker buttons also paints them.
4. Use **Check** to see whether the state is physically legal.
5. Correct any reported issues before solving.

The read-only **Current cube code** always follows the starting painter, including
clear, scramble, camera input and invalid/incomplete painting. Its validity indicator
does not hide the code when the state is invalid. To load a shared state, paste into
**Enter a cube code** and select **Load code into painter** (or press Enter).
A valid import replaces the starting painter exactly and clears existing solve results,
playback and validation, cancelling active searches just like a manual edit. It does
not modify an explicitly painted desired end state. Invalid imports report an error
and leave the starting paint untouched. Only complete, physically valid states can be imported.

The painter follows the appearance chosen in Settings: Numbers paints number identities,
Patterns paints pattern identities, and so on. Changing display mode does not change cube
mathematics. Colours are just one way of showing the six persistent sticker identities.
Palette and sticker tooltips, and validation messages, use the display names for the
selected mode. Automatic colour names and default artwork names use the current language;
custom names remain exactly as entered. Similar colours use shade names and, if needed,
hex codes or face directions to distinguish them. Solution playback retains the
entered sticker identities even when the centre colours have been reassigned.

**Centres are editable.** Enter six distinct centre identities to match your cube's
reference configuration. Centres define the mapping used to interpret the entered state.
Do not change them merely to hide a wrongly captured face.

Starting controls:

- **Clear** restores the default solved input, including its default centre identities;
  it is not a blank/unknown-sticker canvas.
- **Random scramble** applies 20 randomly selected face turns to solved. Adjacent turns
  can cancel/combine; this is not a WCA/uniform-random-state scramble generator.
- **Check** reports validation issues. Solve also validates automatically.

Changing either input cancels active searches, clears previous results and resets playback.
Input states/results stay active while navigating between app pages, but are not saved
across reloading or closing the app.

### Desired end state

Enable **Specify a different end state** below the starting painter.
The additional palette choice is a grey **?**:

- a normal face identity must match that final sticker;
- `?` permits any colour at that position;
- the complete final cube must still be physically legal.

Specified target centres must agree with the starting centres in the same reference
orientation. Start-state validity is checked first; target validity means that at least
one legal cube can fill the unspecified positions.

Target controls:

- **Clear to perfect state:** restores a one-colour-per-face target based on the starting
  centres; the target option remains enabled.
- **Copy starting state:** copies the complete current start into the target.
- **Reverse start and end:** swaps both strings exactly.
- **Check end state:** validates the start and the requested target.

If a reversal moves `?` into the starting input, paint its actual identity before solving.
The starting palette does not gain a `?` brush. An incomplete-start message replaces
the 3D view until those stickers are entered.

Examples:

| Goal | How to express it |
| --- | --- |
| Solve normally | Leave the optional target disabled. |
| Return to a particular legal pattern | Paint all target stickers in the same reference grip. |
| Match only selected stickers | Paint those stickers and use `?` elsewhere. |
| Check an already-matching goal | Copy starting state; the matching solution can have zero moves. |

Partial targets can be broad, but shortest search still has to prove that no shorter
matching result exists. Do not assume every target is cheap.

### Camera-based cube input

Camera capture is optional and **colour-based**, even when app stickers display numbers,
words or images. It does not recognise printed numbers, text or drawings.

1. Select **Use camera to scan cube**.
2. Choose a camera if more than one is listed. Device names may be unavailable before permission.
3. Select **Start camera** and respond to the browser/OS permission request.
4. Choose/remember a reference grip: Front faces the camera and Up is above it.
5. Fit the selected physical face squarely within the 3×3 overlay.
6. Use **Capture face**. The default capture order is U, R, F, D, L, B; the face dropdown
   lets you select or recapture another face.
7. After all six faces are captured, review the complete detected net.
8. Correct mistakes with the review painter, or **Rescan** to discard all six captures.
9. Use the captured state, then Check/Solve in the main editor to validate it.

There is no live machine-learning sticker detector or individual-face confirmation wizard.
Capture samples a fixed aligned grid, and recognition runs after all six centre samples
are available. Those centres calibrate the six identities; it does not classify against
the custom hex values in Settings. The appearance settings affect the displayed result.

**Rotation guide:** every instruction starts from the original reference grip, not from
the preceding captured face. Rotate the **whole cube**, not its layers.

| Face toward camera | Above | Right | Below | Left |
| --- | --- | --- | --- | --- |
| U | B | R | F | L |
| R | U | B | D | F |
| F | U | R | D | L |
| D | F | R | B | L |
| L | U | F | D | B |
| B | U | L | D | R |

For side faces, turn the whole cube about its vertical axis while keeping original Up
above. For Up/Down, tilt from the reference grip and check the top edge in the table.
The in-app diagram labels **neighbouring faces**, not the colours on scrambled stickers.

#### Capture tips and camera lifecycle

- Use soft, even room lighting; avoid hand/phone shadows and direct sunlight.
- Avoid glossy reflections and keep fingers off the stickers.
- Turn off flash/torch/phone flashlight, especially close to the cube.
- Move farther away if blurry; wait for focus/exposure and then realign the whole face.
- Keep all nine stickers visible and square to the grid.
- Review every sticker. Uncertainty/poor-light warnings are hints, not proof of correctness.

**Stop camera** ends the current feed. Confirming the captured state, closing the scanner
or leaving its component also stops the tracks. The review stage can keep the feed active
until you stop/confirm/close it. Rescan clears captured faces but does not by itself stop
an already-running stream.

Switching an active camera replaces its stream. Permission denial, another app using
the camera, disconnection or unsupported APIs produce messages. Use manual input when
capture is unavailable; platform-specific restrictions are in the build guide.

Captured samples are held in memory, not uploaded or saved as a photo collection.
Using the captured state replaces the starting painter's current input; corrections
made outside the review painter before that confirmation can therefore be overwritten.

### Algorithms and methods used in comparisons

| Method | Goal and interpretation |
| --- | --- |
| Two-phase search | Practical cubejs-based search through a restricted intermediate group; not a shortest-solution guarantee. |
| Layer-by-layer | Search-generated moves reaching beginner-style stage goals. |
| CFOP | Search-generated Cross, F2L, OLL and PLL stages; not a speedcuber's chosen finger-trick algorithm set. |
| Roux | Block building, corner stage and last-six-edge work, including M/U behaviour. |
| Guaranteed shortest | Exhaustive search with admissible lower bounds; only a completed result proves minimum HTM length. |

The app does not run ZZ or Petrus solver implementations: those are learning topics.
See [Solver and rendering design](solver-and-rendering.md) for how the implemented searches work.

**HTM** counts outer face quarter/half turns as one. The reported HTM equivalent of M is
two outer face turns; the ordinary turn count treats M as one. Whole-cube rotations are
reported separately and cost zero in these displayed counts. Fewer HTM moves do not
automatically mean faster finger execution.

Every completed sequence is checked. Cards show moves, counts, elapsed time and, where
available, stages/search progress. A difference from the shortest solution appears only
once the optimal result is ready. A running search is not a verified answer.

For custom goals, non-optimal methods first solve and then construct one legal target
completion; their cards explain this. They do not promise the closest wildcard completion.
The optimal method searches the specified full or partial goal and proves the shortest
matching route when it completes.

Cancel an individual search or **Cancel remaining searches** without losing completed
cards. Shortest and human-stage searches have no timeout approximation and can be very
slow or memory-intensive on difficult inputs. Errors are shown per method.

### Playback and view controls

Choose **View this solution** to load a completed result.
Shared controls provide Play, Reverse, Pause, Step back, Step forward and Reset.
The move index shows how far through the loaded sequence you are; stage descriptions
help explain what the moves are trying to achieve.

View arrows, zoom and view reset change your viewpoint, not the input cube or algorithm.
Always keep a physical cube in the reference grip while following the written moves.
Playback moves the displayed logical cube; it does not edit the starting painter.

## Settings

Settings apply across lesson demos, technique demos, solver views and painters, and are
saved locally in this browser/WebView. No Save button or cloud synchronisation is required.

### Theme, language and animation

- **System / Light / Dark:** System follows the OS colour-scheme preference.
- **Slow / Normal / Fast / Very fast:** quarter-turn durations are 800 / 400 / 150 / 33 milliseconds;
  half-turn animations take twice that time.
- **Automatic language:** resolves supported browser language preferences; unsupported
  preferences fall back to English.
- **Explicit language:** selects one of ten available languages regardless of the browser.
- **Arabic:** text/layout uses RTL, but cube nets, move notation and physical orientation
  diagrams intentionally remain LTR.

There is no dedicated automatic reduced-motion preference setting. Use Pause, single-step
controls and a comfortable speed. This is not a claim of audited WCAG conformance.

### Advanced features

**Enable cube codes and custom challenges** is off by default. Turn it on to show the
custom-challenge tools, state-code display/copy controls in challenge details, and
state-code display/copy/import controls in Solver. Disabling it hides these tools but
does not delete saved custom challenges or their records.

### Cube appearance customisation

Choose a mode and then the face to edit.

| Mode | Controls and behaviour |
| --- | --- |
| Colours | Native colour picker plus six-digit `#RRGGBB` input. Invalid drafts are not saved and revert on blur. Each face can use an automatic localised name or a non-empty custom name; switch back to Automatic to regenerate it. |
| Patterns | Stripes, dots, checkerboard, crosshatch, hearts, diamonds, houndstooth, plaid, paisley, botanical, chevron, damask or Greek key; edit base/ink colours. Assigning an already-used pattern swaps faces to preserve distinct patterns. The botanical and damask motifs are stylised original patterns. |
| Numbers | Fixed identities: U=1, R=2, F=3, D=4, L=5, B=6. Numbers are not renumbered when stickers move. |
| Words | Custom text per face with no length limit. Long text wraps and is cropped to fit a sticker. Defaults are Top, Right, Front, Bottom, Left and Back. Custom text is not automatically translated. |
| Drawings | Name each face, then draw on a 256×256 bitmap canvas; mouse/touch brush, eraser, colour, clear and brush size 2–36 in steps of 2. Strokes save when finished. |
| Images | Name each face, then choose BMP/GIF/PNG/JPEG files; maximum 10 MiB, centre-cropped/scaled to a 256×256 PNG. GIF becomes static. Preview/remove per face. |

The default face colours are white, red, green, yellow, orange and blue for U/R/F/D/L/B.
For a base colour in Words/Drawings/Images/Numbers, temporarily use Colours to edit it,
then switch back. Mode changes retain the per-face configuration.
Drawing and image names are separate. Their defaults, such as “Top face”, follow the
language; custom names do not translate. Empty or whitespace-only name edits are rejected
and revert to the last saved name on blur.

Choose short, distinct labels and high-contrast patterns. The image editor does not offer
interactive crop handles, rotation, undo or arbitrary URLs. The drawing eraser paints
with the face background colour; it is not a layered/vector editor.

There is **one active appearance configuration**, not an import/export system or named
profile library. Browser storage can fill up, especially with artwork; there is no quota
management or backup UI. Clearing site data loses settings/artwork.

### Resetting the cube display

**Reset cube display**, at the end of the Cube display section, restores every
appearance setting to its default: display mode (Colours), all six face colours,
patterns, pattern ink colours, words and custom names. It also deletes every drawing and uploaded
image. Because this cannot be undone, the button first asks for confirmation; choose
**Yes, reset** to continue or **Cancel** to keep everything. A status message announces
when the reset is complete.

The reset also removes the saved cube display data from this device's storage, so
drawings and images are no longer kept in the browser or app storage. Theme, animation
speed and language are not changed.

## About page

About lists CubeCraft, `s-ccy@github.com`, the version from package metadata, the project
description, features, technology/library credits and copyright/licence information.
The source link points to the public GitHub repository.
No project licence has been specified.

Expand third-party notices to read their original legal text. Interface labels are
localised; licence identifiers, project names and original English legal text are preserved.

**Downloads and build artefacts** explains where built installers and app packages can be
found. Each workflow run lists its files under **Artifacts** on the
[All workflows](https://github.com/s-ccy/cubecraft/actions) page. Downloading them needs a
GitHub sign-in, and they expire. Tagged releases such as `v1.0.0` publish their downloads on the
[Releases](https://github.com/s-ccy/cubecraft/releases) page. See
[Build and deployment](build-and-deployment.md) for the details.

**Code signing policy** states that CubeCraft intends to use the
[SignPath Foundation](https://signpath.org) to code-sign Windows releases. This is **planned and not
yet active**: no workflow integrates SignPath, and current builds are not signed through it. The
section also lists the team roles and a privacy statement that SignPath's policy requires,
with a link to the Privacy policy.

**Return to main dashboard** navigates back to the application's home screen.

## Privacy policy

Open **Privacy policy** from the footer, the About page or the camera panel's privacy note
(`#/privacy`). It applies to the web, desktop and Android versions and explains, in every
interface language:

- CubeCraft collects no personal information: no accounts, analytics, advertising, tracking or cookies.
- The camera is optional and video-only. Each capture keeps nine average colours and a
  brightness value; frames are never saved to disk, kept in storage or sent anywhere, and the
  camera stops when you confirm, close or leave.
- What is stored locally (theme, animation speed, language, appearance, drawings,
  re-encoded 256 × 256 face images, custom challenges/order, and challenge time/shortest-solution records) and
  how to delete it.
- Network facts: GitHub Pages/GitHub downloads, the Windows WebView2 bootstrapper, the
  Android framework's Internet permission and external links.
- Device permissions, children's privacy, security, policy changes and contact via GitHub Issues.

The "Last updated" date comes from `PRIVACY_POLICY_UPDATED` in
[PrivacyPage.tsx](../src/features/privacy/PrivacyPage.tsx).

## Frequently asked questions

**Does a valid state mean it is solved?** No. It means the input checks passed for the
standard cube model, not that the pieces match the requested goal. Solving also verifies
the completed sequence and can report further errors; see the validation caveats in
[Known limitations](reference.md#known-limitations).

**Why can I edit centres?** Your physical colour configuration/reference grip may differ.
Six distinct centres establish the input's face mapping.

**Can I solve a 2×2, 4×4 or a cube with modified pieces?** No; the model and validation
target a standard 3×3×3 cube.

**Why does a demo solve but not solve my cube?** A demo starts from a deliberately
constructed case. Algorithms require their matching cases and orientation.

**Does the camera identify my custom numbered stickers?** No; it measures colours.
Numbers/patterns/words are app display alternatives.

**Why does camera confirmation still produce an invalid state?** Confirmation is your
review action, not physical proof. Recheck orientation and recognition errors.

**Can I stop optimal search without losing another result?** Yes. Cancel that method or
the remaining searches; finished cards remain selectable.

**Are my lessons and previous solves saved?** Settings/appearance and each challenge's
best time/shortest solution are saved locally. Solver history and lesson completion
are not saved. The course bar is position, not stored completion.

**Is there an offline PWA or automatic update service?** No. Native shells bundle assets,
but there is no implemented service-worker installation/offline PWA or updater.

**Does the app send camera images to a server?** The recognition implementation processes
samples locally. It has no upload endpoint; still treat imported artwork/site storage as local data.

**Why did settings change on another deployment?** Storage is origin-scoped, not
path-scoped; two CubeCraft sites on the same origin can share the same storage key.

For development questions, see the [Developer guide](developer-guide.md); for dependency,
privacy and platform caveats, see [Reference](reference.md).

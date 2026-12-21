# Reference, credits and limitations

[Documentation home](README.md) · [Notation and algorithms](notation-and-algorithms.md) · [Build configuration](build-configuration.md)

## Project identity

| Item | Current source information |
| --- | --- |
| Application | CubeCraft |
| Supplied author credit | `s-ccy@github.com` |
| Source repository | `https://github.com/s-ccy/cubecraft` — public |
| Version | `package.json` is authoritative; the current source is `0.1.0`. About imports it. |
| Android version code | Current value `1`; advances independently of semantic version. |
| Native application identifier | `io.github.sccy.cubecraft` |
| Project licence | **No project licence specified.** |
| Copyright display | About displays the runtime calendar year and `s-ccy`; third parties retain their own rights. |

These are source metadata, not evidence of a public release or repository.
`private: true` in the npm manifest prevents npm publishing; it does not choose a
project licence or GitHub visibility.

## Glossary

| Term | Meaning |
| --- | --- |
| Face / facelet | A side of the cube / one sticker position on a face. |
| Centre | One-sticker piece establishing that face's colour reference. |
| Edge / corner | A two-sticker / three-sticker piece. |
| Orientation | Whether a piece's stickers face the required directions. |
| Permutation | Which positions contain which pieces. |
| Algorithm | A move sequence; useful only under its stated case/setup assumptions. |
| Case / recognition | A particular arrangement / identifying it before choosing moves. |
| CFOP | Cross, First Two Layers, Orientation of the Last Layer, Permutation of the Last Layer. |
| F2L | First Two Layers; commonly solved as corner-edge pairs after a cross. |
| OLL / PLL | Last-layer orientation / permutation. These are not interchangeable. |
| Roux | Block-building method followed by corners and last six edges. |
| CMLL / LSE | Roux's corner stage / Last Six Edges. |
| ZZ / Petrus | Established alternative methods discussed in Learn, not current Solver implementations. |
| Lookahead | Tracking upcoming pieces while executing the current step. |
| Finger tricks | Controlled finger movements reducing regrips; not merely fewer moves. |
| Commutator | Conceptually `A B A' B'`, where the prime means inverse sequence. |
| Conjugate | Conceptually `A B A'`: setup, action, undo setup. |
| Cancellation | Adjacent moves on the same face combine or disappear. |
| HTM | Half-turn metric: an outer-face quarter/inverse/half turn costs one. |
| IDA* | Iterative-deepening A*: repeat a depth-first search with increasing cost bounds. |
| Pattern database | Precomputed lower bounds on simplified cube states used to guide search. |
| Target mask | Desired facelet state with `?` in positions that can be any identity. |
| Web Worker | A separate local JavaScript execution context used for solver work. |
| WebView | Browser engine embedded in a native application window. |
| LocalStorage | Origin-scoped browser/WebView string storage, not encrypted cloud storage. |
| Asset base / hash route | URL prefix for files / application route after `#`. |
| SemVer / version code | `MAJOR.MINOR.PATCH` / Android's separate increasing integer. |
| Signing / notarisation | Publisher signature / Apple's additional distribution review and ticket process. |

`A`/`B` in conceptual commutators represent sequences, not parser face tokens.
Bracket expressions and `y`/`z` rotations are conventional cubing notation, but are not
accepted by this project's current parser. Expand only supported sequences explicitly.

## Notation and algorithm reference

See [Notation and algorithms](notation-and-algorithms.md) for the accepted U/R/F/D/L/B,
M/x grammar, modifiers, inversion and all nine stored reference sequences.
See [Cube engine](cube-engine.md) for facelet indices, solved state and validity.
See [Solver and rendering](solver-and-rendering.md) for method stages and target guarantees.

The teaching library is not the complete 57-case OLL or 21-case PLL catalogue. Generated
inverse/mirror/upside-down demos are variants, not additional independent verified algorithms.
Search-generated beginner/CFOP/Roux moves are not a memorised human algorithm catalogue.

## Settings configuration

Source: [settingsStore.ts](../src/app/settingsStore.ts).

| Setting | Allowed values / default |
| --- | --- |
| `theme` | `system`, `light`, `dark`; default `system`. |
| `animationSpeed` | `slow`, `normal`, `fast`, `veryFast`; default `normal`. |
| Quarter-turn animation | 800 / 400 / 150 / 33 ms; half-turns take twice these durations. |
| `language` | `auto` or a supported code; default `auto`, fallback English. |
| `codeFeatureEnabled` | Boolean; default `false`. Controls visibility of custom challenges and cube-code tools. |
| `cubeAppearance.mode` | `colors`, `patterns`, `numbers`, `words`, `drawings`, `images`; default `colors`. |
| `faceColors` | Six `#RRGGBB` strings. |
| `faceColorNames` | Six nullable custom names; null uses a localised generated name. |
| `facePatterns` | Six pattern assignments; duplicates swap through the UI helper. |
| `patternColors` | Six pattern ink colours. |
| `faceLabels` | Six custom strings; long text wraps and is cropped on stickers. |
| `faceDrawings` / `faceImages` | Six nullable PNG data URLs per record. |
| `faceDrawingNames` / `faceImageNames` | Separate nullable custom names; null uses a localised face name. |
| Storage key | `cubecraft-settings`; Zustand persist middleware. `cubeAppearance` is omitted while it equals the defaults. |
| Reset | Settings → **Reset cube display** (`resetCubeAppearance`) restores all appearance defaults and removes the stored appearance; theme, speed and language stay. |

All appearance records are keyed by U/R/F/D/L/B:

| Face | Default colour | Number | Word | Pattern | Ink |
| --- | --- | ---: | --- | --- | --- |
| U | `#ffffff` | 1 | Top | stripes | `#111111` |
| R | `#c41e3a` | 2 | Right | dots | `#ffffff` |
| F | `#009e60` | 3 | Front | checkerboard | `#111111` |
| D | `#ffd500` | 4 | Bottom | crosshatch | `#111111` |
| L | `#ff5800` | 5 | Left | hearts | `#111111` |
| B | `#0051ba` | 6 | Back | diamonds | `#ffffff` |

Drawings/images and custom names default to null. Hydration fills missing name fields in
older stored appearances while retaining existing choices. There is no import/export,
named preset collection or quota UI. General Solver solves, scans and completed lessons
are not stored. Challenges separately saves each case's best time and shortest move
sequence under `cubecraft-challenge-v1-<id>`; clear those from the challenge detail.
Custom states, saved PAR solutions and their user-selected order are stored separately
in `cubecraft-custom-challenges-v1`. Delete individual custom challenges from their list.
Cube codes use the [57-character CC1 format](cube-engine.md#cube-codes).

### Localisation codes

| Code | Language | Document direction |
| --- | --- | --- |
| `en` | English | LTR |
| `es` | Spanish | LTR |
| `zh-TW` | Traditional Chinese | LTR |
| `zh-CN` | Simplified Chinese | LTR |
| `fr` | French | LTR |
| `de` | German | LTR |
| `ru` | Russian | LTR |
| `ja` | Japanese | LTR |
| `ko` | Korean | LTR |
| `ar` | Arabic | RTL, with physical controls/notation isolated LTR |

Custom labels and original legal notices remain unmodified content. The Markdown
documentation itself is currently English.

### Editor and recognition limits

| Item | Implemented value / behaviour |
| --- | --- |
| Cube / target length | 54 facelets; target may contain `?`, start may not when solving. |
| Unspecified brush | Grey `#808080` with `?`, target palette only. |
| Random scramble | 20 random face turns; not WCA/random-state sampling. |
| Drawing bitmap | 256×256; default brush 12, allowed 2–36 in steps of 2. |
| Drawing initial ink | `#111111`; eraser paints face background. |
| Image types | BMP/GIF/PNG/JPEG, including allowed MIME aliases/unknown-type extension fallback. |
| Image size | At most `10 * 1024 * 1024` bytes; decode must still succeed. |
| Image processing | Centre cover-crop to 256×256 PNG; animated GIF becomes a static bitmap. |
| Capture input | Six manually aligned faces, with nine RGB samples each. |
| Calibration | Six physical captured centres, not the configured hex palette. |
| Recognition thresholds | Lab distance >24 or second-best gap <7 warns; average face luminance <35 warns. |

Embedded PNG pixels do not automatically change colour when the base palette changes.
The image byte limit is not a decoded-pixel/memory limit, and there is no interactive crop UI.

## Configuration files and environment variables

[Build configuration](build-configuration.md) is the complete build-specific reference:
Vite base, package scripts, native SDK/permissions, workflow inputs, signing secret **names**,
application metadata and release filenames.

`VITE_BASE_PATH` is the primary frontend deployment input; native builds set it to `./`.
There are no API URL, database credential, analytics or cloud-sync configuration inputs in
the application. Never put a secret in a `VITE_` variable: such values can be bundled into
client-side code.

### Application icons

[src/assets/favicon.ico](../src/assets/favicon.ico) is the source artwork;
[public/favicon.ico](../public/favicon.ico) is its byte-identical public copy.
PNG variants provide browser/Apple shortcut, Android and Windows tile artwork;
HTML icon links respect the Vite asset base. Tauri and Android use source-derived assets.
The source is only 64 pixels, so larger variants are upscaled rather than new high-resolution art.

[site.webmanifest](../public/site.webmanifest) supplies shortcut metadata, not an offline
PWA. Older Safari pinned-tab masks would need a separate monochrome SVG.
When replacing artwork, regenerate public and native assets consistently.
[android-icon-manifest.json](../scripts/android-icon-manifest.json) records Android
generation settings. Generate into a temporary folder and copy only the intended Android
resources; do not replace the native project's source/configuration with generated output.

## Third-party dependencies and technology credits

The manifest and lockfile are authoritative:
[package.json](../package.json), [package-lock.json](../package-lock.json).
The following describes roles, not a complete transitive software bill of materials.

| Direct runtime dependency | Role | Acknowledged licence |
| --- | --- | --- |
| React / React DOM | Components and browser rendering | MIT |
| React Router | Hash navigation and page routing | MIT |
| Three.js | 3D scene, textures, camera and turn animation | MIT |
| cubejs | Cubie representation/two-phase solving foundation | MIT |
| Zustand | Preference store and persistence middleware | MIT |
| i18next / react-i18next | Translation resolution and React integration | MIT |
| Capacitor Core / Android | Android WebView packaging and platform integration | MIT |

Developer/build credits:

| Tool | Role | About-page acknowledgement |
| --- | --- | --- |
| TypeScript | Static checking | Apache-2.0 |
| Vite | Development server/production bundler | MIT |
| Vitest | Unit tests | MIT |
| Oxlint | Linting | MIT |
| Tauri / Tauri CLI | Desktop shell/build tooling | Apache-2.0 OR MIT |

The React Vite plugin, Testing Library packages, jsdom, type packages and native CLIs add
further development dependencies. `vite-plugin-pwa` is installed but **not configured**:
its presence is not an implemented service worker or offline PWA.
Native builds add Rust, GTK/WebKitGTK and Android platform dependencies with their own notices.

### Licences, copyright and notices

CubeCraft itself has **no specified project licence**. Availability of a source folder or
planned public repository does not grant redistribution/modification rights. Do not add an
MIT badge or describe the application as open-source licensed until the owner chooses a licence.

[AboutPage.tsx](../src/features/about/AboutPage.tsx) displays technology acknowledgements
and original raw notices from the installed packages, including Tauri's two licence choices.
React names/license identifiers and original legal text are intentionally not translated.
Each dependency retains its own copyright; the CubeCraft author credit does not replace it.

The About notices are not a complete native/transitive licence inventory. Before distribution,
review the actual resolved npm/Rust/Gradle dependencies, preserve required notices and verify
licence compatibility. Build tooling's bundled third-party notices can have additional terms.
Do not infer a project licence from a framework licence.

### Dependency review

The inherited cubejs tree has reported npm advisories; upgrading it can affect solving and
build behaviour. Recheck the installed lockfile rather than treating old advisory counts as
permanent facts.

`npm ls --all` prints the installed dependency tree. `npm audit` reports registry advisory
results and may exit nonzero; it contacts the npm registry and can send dependency metadata,
so follow your organisation's network policy. Neither command modifies source/dependencies:

```sh
npm ls --all
npm audit
```

Do not automatically force a dependency update. Compare the audit's impact, maintainers'
fixes and licence changes, then run the relevant tests/builds after an intentional update.

## Known limitations

### Learning and solving

- Only standard 3×3×3 states are supported; no bigger/smaller-cube solver.
- Course progress is position, not persisted completion; no saved solve history.
- Nine fixed techniques are a small reference library, not full OLL/PLL coverage.
- Lesson demos may show effects from solved; case demos explicitly start from inverses.
- Only a completed optimal face-turn HTM search proves shortest length.
- Human-stage searches are not finger-trick-aware or globally shortest complete methods.
- Completion-based custom targets can take a detour through solved.
- Five concurrent workers and search tables can use substantial CPU/memory; no instant-solve guarantee.
- Parser supports face turns, M and x only; not full conventional notation.
- General input validation and target validation differ: target completion adds a
  corner-chirality round-trip check. A passed input check is not a universal certification
  of every malformed sticker arrangement; heed later solver/verification errors.

### Input and accessibility

- Camera recognition requires manual alignment, six captures, stable lighting and correction.
- It measures colour, not custom printed patterns/numbers/words/images.
- It is neither live object detection nor a guarantee of physical legality.
- Review may keep the feed active; rescan alone need not stop it.
- Uploaded images have no interactive crop/rotation/undo; drawings have no vector layers/undo.
- Drawing has no equivalent full keyboard painting editor.
- No automatic reduced-motion integration or audited WCAG conformance is claimed.
- Persistent artwork can hit storage limits; no backup, migration or quota-management UI.

### Platforms and release status

- The repository is public, but Pages/download URLs only exist after the corresponding workflows succeed.
- Native configuration does not prove installer/APK compilation, signing or camera behaviour.
- macOS testing builds without notarisation are not unrestricted distribution-ready.
- Windows WebView2 bootstrapper can require internet; signatures do not guarantee reputation.
- Linux AppImages still have host distribution/FUSE/WebKit/media dependencies.
- Android debug signing is not production signing; no Play Store AAB workflow.
- No iOS packaging, PWA/service worker/offline web installer or auto-updater.
- No checked-in Cargo lockfile currently freezes transitive Rust dependencies.
- Icon sources are 64 pixels and larger platform icons are upscaled.
- There is no project licence specified and no completed security certification.

See [Build and deployment](build-and-deployment.md) for practical platform/signing troubleshooting.
These limitations should be revised when implementation and verification genuinely change.

## Further reading

- [Git book](https://git-scm.com/book/en/v2), [GitHub documentation](https://docs.github.com/)
- [Node.js](https://nodejs.org/en/learn), [npm documentation](https://docs.npmjs.com/)
- [React learning guide](https://react.dev/learn), [React Router](https://reactrouter.com/)
- [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [Vite guide](https://vite.dev/guide/)
- [Three.js manual](https://threejs.org/manual/), [Zustand](https://zustand.docs.pmnd.rs/)
- [i18next](https://www.i18next.com/), [react-i18next](https://react.i18next.com/)
- [Tauri](https://v2.tauri.app/), [Capacitor](https://capacitorjs.com/docs)
- [World Cube Association notation/regulations](https://www.worldcubeassociation.org/regulations/)

External references explain their technologies/conventions; the implementation and supported
features of CubeCraft remain the source-backed contracts documented here.

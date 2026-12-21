# Architecture and design

[Documentation home](README.md) · [Developer guide](developer-guide.md) · [Solver and rendering](solver-and-rendering.md)

This describes the implementation in the source tree, not an idealised future system.
Native permission/build configuration exists, but native compilation and real-device
behaviour have not been established by documentation inspection.

## System architecture

CubeCraft is a client application with one React frontend. A browser, Tauri WebView or
Capacitor Android WebView hosts it. There is no application backend, database server,
authentication service or camera-upload endpoint.

```mermaid
flowchart LR
    User["Person learning or solving"] --> Host["Active host: browser / Tauri / Capacitor"]
    Host --> React["Shared React application"]
    React --> Workers["Local solving Web Workers"]
    React --> Graphics["Three.js / WebGL / canvas"]
    React --> Media["Browser media APIs"]
    Media --> Camera["Device camera and OS permissions"]
    React --> Storage["Origin-scoped localStorage"]
    Build["Vite production build"] --> Host
```

The build arrow represents distributing assets, not a runtime network request. Static
web hosting serves files; native packages embed them. OS WebView/runtime installation,
external project links and build tools can need network access independently.

## Application component hierarchy

```mermaid
flowchart TD
    Main["main.tsx: createRoot / StrictMode"] --> App["App / HashRouter"]
    App --> Layout["Layout: theme + navigation + Outlet"]
    Layout --> Dashboard["DashboardPage"]
    Layout --> Learn["LearnPage"]
    Layout --> Lesson["LessonPage"]
    Layout --> Techniques["TechniquesPage"]
    Layout --> Challenges["ChallengesPage (kept mounted)"]
    Layout --> Solver["SolverPage"]
    Layout --> Settings["SettingsPage"]
    Layout --> About["AboutPage"]
    Layout --> Privacy["PrivacyPage"]
    Lesson --> Demo["LessonDemo"]
    Demo --> Playback["useCubePlayback / PlaybackControls / CubeView"]
    Techniques --> Playback
    Solver --> Playback
    Solver --> Painter["FaceletPainter"]
    Solver --> Scanner["CameraScanner"]
    Scanner --> Review["FaceletPainter: review"]
    Settings --> Drawing["FaceDrawingEditor"]
    Solver --> Client["comparisonClient"]
    Client --> Worker["comparison.worker"]
    Playback --> Renderer["CubeRenderer"]
```

The shared Layout keeps SolverPage and ChallengesPage mounted, hiding their containers
on other routes. Their local state therefore survives in-app navigation; running
challenge timers continue. Other routed demo screens can lose local state on navigation.
Challenges loads the bundled JSON catalogue and persisted custom list at app startup;
the built-in catalogue requires no solving worker.
The About page imports raw legal notices at build time; it is not fetching licences from
external services while a user reads them.

## Responsibilities and dependency boundaries

| Layer | Responsibility | Important boundary |
| --- | --- | --- |
| [core/cube](../src/core/cube) | Coordinates, facelet state and permutations | No React or renderer is needed to apply a move. |
| [core/validation](../src/core/validation) | Physical legality and centre normalisation | Appearance colours do not change legality. |
| [core/solver](../src/core/solver) | Targets, method dispatch/search, worker protocols | A completed algorithm is checked against logical state. |
| [data](../src/data) and [locales](../src/locales) | Teaching structure and text | IDs bind structure, demos and translated descriptions. |
| [features](../src/features) | Interaction, review, selection, notifications | UI state is not automatically persisted. |
| [app](../src/app) | Preferences, language instance and playback coordination | Persisted preferences differ from transient solve state. |
| [three](../src/three) | Geometry, materials, camera and turn animation | The renderer visualises state; it is not the solver. |
| Native shells/build scripts | Bundling and platform permissions | A configured package is not proof of tested hardware behaviour. |

The two-phase foundation is the external cubejs library; the app also supplies its own
geometric movement engine, validity checks and other search logic. Shared state strings
allow independent verification rather than trusting rendered geometry.

## Cube and solving data

A cube is a 54-character string in URFDLB face order. Each nine-character face is
row-major in its defined reference view; letters encode sticker identities, not RGB values.
`?` is allowed only in requested target masks, not in a solveable starting state.

Validation normalises face identities using starting centres. Searches operate on that
normalised reference. Displayed solutions therefore use the normalised cube frame; keep
the physical cube aligned to the described centres and notation.
Detailed geometry, legality and target completion rules are in [Cube engine](cube-engine.md).

SolverPage starts five independent comparison jobs, updates progress/results by method,
and rejects stale results using a request generation plus job identity. Input changes
cancel active jobs and clear old results. Cancelling remaining searches keeps already
completed cards; worker termination is the cancellation mechanism.

The comparison worker protocol is separate from the older single-solver shared-worker
client. The current Solver UI uses comparisons. Do not document the old client as the
current page's cancellation architecture.

See [Solver and rendering](solver-and-rendering.md) for the actual IDA*/stage/two-phase
algorithms, target reconstruction, guarantees and sequence/state diagrams.

## 3D rendering and animation state

CubeView manages the imperative renderer through a ref and React lifecycle. The renderer
keeps cubie/sticker meshes, materials and view controls, while the playback hook owns
logical state, moves, applied index and playing/busy flags.

During a turn the renderer rotates a temporary pivot group. Logical state and animation
must remain coordinated; replacing a sequence or pausing is not permission to apply
stale asynchronous work to the next sequence. View rotation/zoom does not edit facelets.

Quarter-turn timings come from settings (800/400/150/33 ms); half-turn animation takes twice
that duration. Appearance changes use the same sticker identity across all demos/painters.
The hook's animation state diagram and lifecycle/disposal details are in the renderer guide.

## Camera recognition and permission flow

The camera implementation is deliberately divided into orchestration and recognition:

- [CameraScanner](../src/features/solver/camera/CameraScanner.tsx) owns device selection,
  stream lifetime, selected face, six captured samples, review state and errors.
- [sampleFaceGrid](../src/features/solver/camera/colorRecognition.ts) reads an aligned frame.
- `recognizeFaceScans` classifies samples against the six captured centres and returns
  facelets plus uncertainty/poor-light hints.
- The main Solver accepts the reviewed state and validates it when checked/solved.

```mermaid
sequenceDiagram
    participant Person as User
    participant UI as CameraScanner
    participant API as MediaDevices
    participant Video as Video / Canvas
    participant Recognizer as Colour recognition
    participant Solver as SolverPage
    UI->>API: enumerateDevices (no capture request)
    Person->>UI: Start camera
    UI->>API: getUserMedia(video, audio=false)
    API-->>UI: stream or permission/device error
    UI->>Video: attach stream and play
    loop Each of six reference faces
        Person->>UI: Capture face
        UI->>Video: sampleFaceGrid
        Video-->>UI: nine RGB samples and luminance
    end
    UI->>Recognizer: all six captured faces
    Recognizer-->>UI: facelets and warning hints
    Person->>UI: correct review / use captured state
    UI->>API: stop stream tracks
    UI->>Solver: reviewed facelet string
    Person->>Solver: Check or Solve
    Solver->>Solver: physical state validation
```

Review does not automatically stop the feed. Stop, confirm, close and unmount do;
rescan clears samples without necessarily stopping an existing stream.
Requests use generation IDs: a late permission result is stopped rather than attached
after the user has closed/switched the camera. Device-change and track-ended handling
report disconnection and remove the active stream.

### Actual recognition calculations

1. Crop the video's central square to 88% of its smaller dimension, matching the preview's
   6% inset on each edge, and resample to 300×300.
2. Divide into nine 100×100 cells. Sample the interior from offsets 18 to less than 82,
   stepping by 4 pixels; ignore alpha below 220.
3. Sort each cell's samples by luminance, trim 15% at each end and average the remaining RGB.
4. Use cell index 4 of each captured face as its centre prototype.
5. Convert sticker/prototype RGB to Lab and choose the nearest prototype.
6. Force centre labels to the captured face identity; flag a non-centre when nearest
   distance exceeds 24 or the gap to second-best is below 7.
7. Flag faces whose average RGB luminance is below 35.

These constants are heuristics, not certified colour accuracy or lighting guarantees.
There is no learned model, face detector, OCR, server or recognition worker. The configured
hex palette does not enter classification. Six-centre calibration assumes stable lighting,
correct face naming and sufficiently distinguishable physical colours.

Sampling/classification currently runs synchronously in the UI thread after explicit
captures. Poorly positioned faces, glare, shadows, blur and similar colours can still fail.
The confirmation/manual correction boundary must remain if the algorithm is replaced.

Native permission restrictions are different from browser APIs. Linux permits only eligible
video requests from the bundled origin with a dialog; macOS defers camera to system default
without a request-origin callback; Windows uses secure-origin WebView2 handling; Android
uses Capacitor's trusted-origin bridge. See [Build configuration](build-configuration.md).

## Localisation architecture

[locales/index.ts](../src/locales/index.ts) groups eager JSON imports by language.
`translation.json` contributes top-level keys; another filename such as `learn.json`
becomes that named section. `LANGUAGES` controls supported/visible choices.

[app/i18n.ts](../src/app/i18n.ts) initialises i18next with persisted preference/browser
language resolution, English fallback and React integration. It updates the document's
`lang`/`dir` and subscribes to settings changes.

```mermaid
flowchart LR
    JSON["Locale JSON files"] --> Registry["import.meta.glob / resources"]
    Preference["Saved language or automatic"] --> Resolve["resolveLanguage + navigator.languages"]
    Registry --> I18n["i18next"]
    Resolve --> I18n
    I18n --> Components["useTranslation / Trans"]
    I18n --> Document["html lang and dir"]
    Settings["Settings language change"] --> Preference
```

Arabic is RTL, but CSS/`bdi` preserve physical coordinate diagrams, algorithms, view controls,
identifiers and original legal text. Custom face words remain user content and are not
automatically translated. All locale trees are tested against English keys/interpolations.

## Persistence architecture

```mermaid
flowchart LR
    Controls["Settings controls"] --> Store["Zustand useSettings"]
    Store --> UI["Themes, language, painters and demos"]
    Store --> Persist["persist middleware: cubecraft-settings"]
    Persist --> Local["localStorage JSON"]
    Local --> Persist
    Persist --> Store
    Session["Inputs, search jobs, scans and lesson position"] --> ReactState["Local React state / refs"]
```

Preferences (including the default-off code-feature toggle)/appearance, custom
challenges/order and per-challenge best records are persistent. There is no lesson
completion tracker, general solve history, cloud synchronisation or backup/export interface.
Hydration fills missing name
records in older saved appearances without overwriting existing choices.
Data is origin-scoped rather than URL-path-scoped: multiple CubeCraft sites on the same
origin share the key. Native WebView storage belongs to the relevant app/profile.

Drawings/images are local PNG data URLs; files are decoded and resized before saving.
The persist `partialize` step drops `cubeAppearance` when it matches the defaults, so the
Settings **Reset cube display** action removes custom appearance data (including artwork)
from storage without touching theme, speed or language.
The UI caps image file bytes, not every possible decoded dimension. Storage quotas,
blocked storage or older/tampered state are not covered by a robust migration/quota UI.

Challenges uses separate versioned `cubecraft-challenge-v1-<id>` keys. Each record stores
`bestTimeMs` and `bestMoves`, independently improved on a completed solve. Reads validate
the record and verify that the move sequence solves the associated starting state.
Read/write/delete errors are reported in the UI, and failed completion saves can be retried.
Stable authored IDs are independent of the PAR-sorted display numbers. Existing IDs and
states are preserved from the original catalogue; never reuse an ID for a different state.
The built-in JSON files are bundled eagerly, then checked for valid starting codes,
unique IDs and solutions that actually solve their cases.

`cubecraft-custom-challenges-v1` stores an ordered array of custom IDs, codes and PAR
solutions. Custom IDs use `custom-<UUID>` so records do not collide with built-in IDs.
Only importing a new custom case invokes the two-phase worker; subsequent app starts
load its saved solution. Updates write storage before committing the visible list,
and storage errors are surfaced without overwriting an unreadable saved list.
Deleting removes the custom entry and its record key; a record-cleanup failure is
reported with a retry control. Active attempts remain memory-only.

## Deployment architecture

Vite produces one frontend, with a deployment-specific asset base. Pages uses its
configured repository/domain path. Native bundles use relative URLs, and native jobs
reuse the same checked frontend artifact during release-all.

Version tags freeze a source commit; publication waits for all native outputs, validates
ten download patterns and consistent signing labels, writes checksums/notes and publishes
only after draft uploads succeed. This is configured automation, not a deployed service.
See the [build diagram and workflow map](build-and-deployment.md#workflow-map).

## Security and privacy considerations

- No microphone or broad storage permission is added for Android camera capture.
- User permission, confirmation and manual fallback are mandatory boundaries.
- Camera samples are not uploaded; artwork remains in local site/app storage.
  `sampleFaceGrid` draws one frame to a temporary 2D canvas and keeps only nine averaged
  RGB samples plus luminance; scans and the reviewed state live in React memory only.
  The user-facing statement of these facts is
  [PrivacyPage.tsx](../src/features/privacy/PrivacyPage.tsx) (`privacy.*` locale keys);
  update it, and `PRIVACY_POLICY_UPDATED`, whenever data handling changes.
- Same-origin scripts can read localStorage; it is not encrypted secure storage.
- Third-party links navigate to external projects, separate from local recognition.
- Native CSP/capabilities are deliberately narrow, but macOS permission-origin limitations
  and actual WebView behaviour still require real-device review.
- User words render as React text; selected image files become PNG data URLs. New external
  JSON/URL import paths would require additional validation, not just type assertions.
- Signing secrets stay in secure storage/Actions secrets; signatures/checksums do not
  certify the application's security or create Windows reputation.
- cubejs's inherited npm tree has known advisories. Dependency and licence review is
  required before a production-security claim.

This is a source-backed design description, not a completed security audit.

## Performance considerations

Five search workers can run concurrently, each with its own tables/memory. Exact and
staged searches can dominate memory/CPU, especially on phones. Cancellation terminates
the chosen job but does not preserve its in-progress table cache for a later request.

The bundle eagerly includes all translations and the About page's licence texts; current
production builds warn about a large main chunk. No route-level code splitting is configured.
Appearance texture changes and artwork decoding consume memory; renderer lifecycle and
disposal matter. Recognition uses a small fixed sample grid, but video/image decoding can
still be costly. There is no benchmark-backed hardware minimum.

## Future extension points — not current features

| Possible extension | Existing seam | Invariants to preserve |
| --- | --- | --- |
| Better recognition/worker offload | Sampling and recognition module | Review/errors, centre reference, capture-grid geometry, stream cleanup. |
| Additional search method | Method types, dispatcher and worker protocol | Honest guarantees, physical validation, verification, cancellation and localisation. |
| More teaching content | Lesson/technique registries and locale data | Stable IDs, verified algorithms, accurate case assumptions. |
| Named/importable appearance presets | `CubeAppearance` and settings | Distinct identities, data validation, safe image sources, renderer/painter consistency. |
| Persisted completion/solve history | New explicit data model | Migration, privacy, storage limits and honest UI semantics. |
| Lazy translations/notices/routes | Eager imports and route components | Offline/native asset loading, fallback text and deployment-base behaviour. |
| More native packaging/updater support | Build shells/workflows | Signing trust, limited permissions and real-platform tests. |

These are architectural opportunities, not claims that such capabilities have been implemented.

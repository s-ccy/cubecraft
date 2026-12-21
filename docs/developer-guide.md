# Developing CubeCraft

[Documentation home](README.md) · [Architecture](architecture.md) · [Content authoring](content-authoring.md)

This guide starts with the tools and then follows a change through the application.
For cube mathematics and searches, continue to [Cube engine](cube-engine.md) and
[Solver and rendering](solver-and-rendering.md). For shipping, use [Build and deployment](build-and-deployment.md).

## Git and GitHub: source history versus hosting

**Git** records local snapshots called commits. A **branch** is a movable name for a
line of work. A **diff** shows changes between snapshots or the working folder.
**GitHub** hosts Git repositories and adds pull requests, issue tracking and Actions.
A commit stays local until pushed to a remote.

The repository `https://github.com/s-ccy/cubecraft` is published with public visibility.
Clone it with `git clone https://github.com/s-ccy/cubecraft.git`; pushing requires write access.
Public source still does not give CubeCraft an open-source licence.

These read-only commands show whether you are in a Git repository and what has changed.
`--no-pager` avoids an interactive pager; `--short` condenses the status.

```sh
git status --short
git --no-pager diff
```

For a folder without Git history, `git init -b main` creates a local repository with a
`main` branch. Do not run it as a substitute for preserving an existing repository's
history. Review [.gitignore](../.gitignore), credentials and generated outputs first.

```sh
git init -b main
```

Git commits require your configured name/email; use your own public commit identity or
GitHub-provided private commit address, not someone else's identity or a credential.

After Git is set up, this example creates a documentation branch, stages only documentation,
shows the staged diff and records it locally. None of these commands uploads files.
`git diff --cached` is the review step before committing.

```sh
git switch -c docs/improve-guides
git add README.md docs
git --no-pager diff --cached
git commit -m "Improve project documentation"
```

For a whole-project initial commit, separately review all source/config/native files and
stage them intentionally; do not stage keys, SDK paths, `node_modules` or build products.
Once the intended GitHub repository exists, add it as a remote only if `origin` is not
already configured. The following read-only command lists configured remotes:

```sh
git remote -v
```

Push a reviewed branch and open a pull request to propose changes; Actions then runs CI.
Use GitHub's supported authentication flow (for example `gh auth login`) rather than
embedding access tokens in remote URLs. A pull request is a discussion/review of a diff;
passing checks is necessary, not a guarantee of correctness.

## Node.js and npm

Node.js runs the development/build/test tools outside the browser. npm installs packages
and runs scripts defined in [package.json](../package.json). Application users do not
need Node.js to open a hosted site or an installed native package.

Use Node.js 24 or 26; CI selects 24 from [.node-version](../.node-version).
Install it from [nodejs.org](https://nodejs.org/en/download), or use a version manager you
already trust. Reopen the terminal after installation and confirm `node --version`
and `npm --version`. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

In the project root, `npm ci` replaces `node_modules` with the locked dependency tree.
`npm run dev` starts Vite and stays running until Ctrl+C. No database setup is needed.

```sh
npm ci
npm run dev
```

Useful npm distinctions:

| Command | Meaning |
| --- | --- |
| `npm ci` | Reproduce the lockfile, normally for fresh installs and CI. |
| `npm install` | Resolve/install dependencies and potentially update the lockfile; use when deliberately changing dependencies. |
| `npm run <name>` | Execute a project script. |
| `npm test -- <options>` | Run the test script and forward options to Vitest. |
| `npm exec -- <tool> ...` | Run an installed CLI such as Capacitor. |

The manifest's ranges are not the exact installed versions; consult
[package-lock.json](../package-lock.json). Review dependency updates for security,
licence compatibility, maintenance and solver behaviour. Do not blindly use
`npm audit fix --force` on the inherited cubejs dependency tree.

## Understand the frontend tools

### React: components, props and state

A React component is a function describing part of the interface. CubeCraft components
return JSX in `.tsx` files. **Props** are inputs supplied by a parent; **state** is data
that changes while a component is mounted. A render is a fresh description of the UI,
not an instruction to mutate every DOM node by hand.

For example, [FaceletPainter](../src/features/solver/FaceletPainter.tsx) receives an input
string and `onChange` callback. It owns the selected paint identity, while SolverPage owns
the full input string. Its callback returns a replacement string rather than mutating
the parent's state.

Hooks such as `useState`, `useMemo`, `useRef` and `useEffect` manage state, derived work,
stable mutable references and external resources. Call hooks consistently at component
top level. Effects that start resources need cleanup: camera streams, workers, animation
loops and WebGL objects cannot be treated as ordinary text state.

[main.tsx](../src/main.tsx) renders `App` inside `StrictMode`. Development mode can repeat
effect setup/cleanup to expose mistakes. Do not “fix” that by removing cleanup or granting
camera access at startup.

### Vite: development server and production bundler

Vite serves/transforms modules during development. Its production build bundles the
frontend, CSS, imported raw notices, assets and worker entry points into `dist`.
The React plugin is configured in [vite.config.ts](../vite.config.ts).

`import.meta.glob` eagerly assembles localisation files at build time. A new language
must still be registered in `LANGUAGES`; adding a random folder alone does not make it
selectable. Worker modules and `?raw` licence imports use Vite's module processing.

The configured `base` controls asset URLs, not application route selection. Web builds
default to `/`, repository deployments need their subpath, and native builds use `./`.
Do not edit generated bundles to repair the base path.

### TypeScript: make contracts explicit

TypeScript checks the shapes passed between components and modules. It does not make
untrusted strings valid cube states at runtime. Cube validation and camera/file errors
still need real checks.

Follow the current source conventions:

- Named exported React functions and clear feature-oriented files.
- Interfaces/unions for contracts such as `CubeAppearance`, `LessonDef` and solver methods.
- `import type` for type-only imports under `verbatimModuleSyntax`.
- Object/array replacement for state updates; avoid mutating shared default records.
- Existing camelCase identifiers and CSS class conventions.
- Guards for unknown values and explicit error messages instead of unnecessary unsafe casts.
- Localised user-facing text rather than hard-coded English inside feature components.

[tsconfig.app.json](../tsconfig.app.json) checks `src`, uses bundler resolution, permits
JSON imports, emits no JS and checks unused locals/parameters and switch fallthrough.
[tsconfig.node.json](../tsconfig.node.json) checks the Vite configuration with Node types.
`npm run build` runs `tsc -b` before Vite; it does not separately type-check every test
or release `.mjs` script as part of those two projects.

### Three.js: a scene, not the cube's authority

Three.js manages a scene of objects, a camera, materials and a renderer. CubeCraft's
rendered cubies/stickers are visual objects; the logical 54-character facelet string is
the cube state. View orbit/zoom changes the camera, not the algorithm.

[CubeView](../src/three/CubeView.tsx) bridges React and
[CubeRenderer](../src/three/CubeRenderer.ts). Read the renderer guide before changing
geometry, texture disposal or turn animation; do not infer state from screen pixels.

## Project structure

| Path | Responsibility |
| --- | --- |
| [src/main.tsx](../src/main.tsx), [src/App.tsx](../src/App.tsx) | App startup, hash routes, shared layout and theme resolution. |
| [src/app](../src/app) | Settings/persistence, i18n instance and shared playback hook. |
| [src/core/cube](../src/core/cube) | Facelet coordinates and move permutations/parser. |
| [src/core/validation](../src/core/validation) | Physical cube validity. |
| [src/core/solver](../src/core/solver) | Worker clients, five solving methods, target completion and matching. |
| [src/features](../src/features) | Dashboard, lessons, techniques, solver/painters/camera, settings and About UI. |
| [src/data](../src/data) | Course structure, fixed techniques and generated case variants. |
| [src/locales](../src/locales) | Language registry and translated application/course data. |
| [src/shared/faceColors.ts](../src/shared/faceColors.ts) | Default six-colour palette. |
| [src/three](../src/three) | Three.js lifecycle, controls, materials and animation. |
| [tests/unit](../tests/unit) | Vitest engine, worker, UI, localisation, recognition and release tests. |
| [public](../public), [src/assets](../src/assets) | Public icons/manifest and source artwork. |
| [scripts](../scripts), [.github/workflows](../.github/workflows) | Build/version/release scripts and CI workflows. |
| [src-tauri](../src-tauri), [android](../android) | Native shells around the same frontend. |
| [docs](.) | Usage, design, development, deployment and references. |

`dist`, `node_modules`, native targets and copied Android web assets are outputs/dependencies,
not a second frontend source tree. The `config` folder currently contains no configuration files.

## Routing and page ownership

[App.tsx](../src/App.tsx) uses `HashRouter`, a shared Layout and an Outlet.
Routes are `/`, `/learn`, `/learn/:lessonId`, `/techniques`, `/challenges`, `/solver`,
`/code`, `/settings`, `/about`, `/privacy`.
Unknown routes redirect home; unknown lesson IDs redirect to `/learn`.
Use `Link`/`NavLink` for internal navigation so subpath/native hosting keeps working.

Feature state is generally local:

- Solver owns starting/target inputs, camera visibility, comparison entries and selection.
- Techniques owns search/category/selected technique/variant.
- Lesson demos own visual/text mode and share the playback hook.
- Settings reads/writes Zustand's persisted preferences.

For state and component diagrams, see [Architecture](architecture.md).

### Hidden Cube Code utility

Open the internal `/code` route directly: `http://localhost:5173/#/code` during
development, or `<deployment-base>/#/code` on a hosted/native build. It is intentionally
absent from navigation, dashboard cards and links on other application pages.
The route is available only when **Settings → Advanced features → Enable cube codes and
custom challenges** is on (off by default). This is a visibility control, not an
authentication or access-control boundary; the utility remains unlisted.

[CubeCodePage](../src/features/code/CubeCodePage.tsx) provides two independent states:

1. **Input painter** starts solved and uses the same palette, editable centres,
   click/drag painting and appearance settings as Solver. **Clear** resets only this input.
2. **Validate painted state** optionally checks physical legality, including corner
   chirality, and displays a valid/invalid result. Editing clears the old result.
   Validation does not modify the input and is not required for mapping.
3. **Map painter to renderer** copies the exact painted state to the 3D cube, preserving
   centre identities. Painting alone does not update the renderer. Invalid states are
   deliberately allowed for development; their generated codes are marked invalid.
4. The renderer has orbit/zoom controls and the same 18-button face-turn grid as
   Challenges. A move changes only the renderer state, not the painter. Move buttons
   and mapping are disabled during an animation to prevent overlapping updates.
   Animation speed follows Settings; a failed move restores the previous state and
   reports the error.
5. **Current cube code** is a read-only, live representation of the renderer, not the
   painter. **Copy cube code** copies it; select the field and copy manually if browser
   clipboard access is blocked.

Use the resulting [CC1 code](cube-engine.md#cube-codes) when
[authoring challenge data](content-authoring.md#add-built-in-challenges) or loading a
state into Solver. A code can represent invalid painting, but importing into Solver
or custom challenges still requires a physically valid state.

The utility does not create challenge records, run a solver or persist either state.
Leaving its route (or reloading) discards the working states and returns to solved on
the next visit; Solver and Challenges retain their separate background sessions.

## Local persistence and appearance

[settingsStore.ts](../src/app/settingsStore.ts) uses Zustand's `persist` middleware with
key `cubecraft-settings`. It stores theme, animation speed, language preference, the
`codeFeatureEnabled` preference (default `false`) and one `CubeAppearance` record.
A `partialize` option omits `cubeAppearance` from storage
whenever it equals `DEFAULT_CUBE_APPEARANCE` (checked by `isDefaultCubeAppearance`).
`resetCubeAppearance` sets a fresh copy from `createDefaultCubeAppearance()`, so the
next write erases custom colours, words, drawings and images from storage while keeping
the other preferences. On rehydration, a missing `cubeAppearance` keeps the in-memory
defaults. Solves, scan samples, lesson completion and technique selection
are not persisted.

Appearance maps six face identities to colours, patterns, labels, nullable custom names
and PNG data URLs. Mode changes presentation, not validation/search. Hydration fills
missing name records in older saved appearances. Defaults are shared with the renderer
and painter; `assignFacePattern` swaps a used pattern to retain six distinct assignments.
Generated colour and default artwork names follow the locale; custom names are not translated.

There is no named-profile registry, export/import UI, cloud sync or quota
handling. If adding an import mechanism, validate the entire data shape and allowed image
sources; a TypeScript interface does not validate localStorage or external JSON.

## Camera recognition implementation

[CameraScanner](../src/features/solver/camera/CameraScanner.tsx) owns device discovery,
permissions, stream replacement, capture order, review and cleanup.
[colorRecognition.ts](../src/features/solver/camera/colorRecognition.ts) separates sampling
from colour classification. It measures a fixed 3×3 grid, trims luminance extremes and
compares each sticker to the six captured centre colours in Lab colour space.

It is not machine learning, face detection, OCR or continuous live classification.
Changing appearance hex values does not retrain it. See
[camera architecture](architecture.md#camera-recognition-and-permission-flow) for the numeric
thresholds and lifetime guards. Improve the algorithm independently without bypassing
confirmation, error messages or stream cleanup.

## Adding content and languages

Read [Content authoring](content-authoring.md) for tutorials, techniques, language registration
and appearance configuration. Source data and translations must stay in agreement.
Do not turn illustrative/search-generated sequences into claims of established algorithms.

## Local testing and debugging

Use the smallest suite covering a change. This command combines course/technique/translation
checks in one Vitest run; it does not alter source files:

```sh
npm test -- tests/unit/learn.test.ts tests/unit/techniques.test.ts tests/unit/i18n.test.ts
```

After behaviour changes, the existing full test command limits worker processes to two and
allows slower solver tests 30 seconds each. Lint runs Oxlint; build checks TypeScript and bundles:

```sh
npm test -- --maxWorkers=2 --testTimeout=30000
npm run lint
npm run build
```

Most core tests run without a browser; UI test files opt into jsdom. Recognition tests use
synthetic samples/canvas mocks; worker tests use fake workers. These tests cannot prove
real camera permissions, WebGL rendering or native installation. No dedicated end-to-end
browser test suite is configured.

For interactive debugging:

1. Use the browser Console for runtime errors, not only the terminal's build output.
2. Inspect the selected hash route and state before assuming a routing bug.
3. Inspect Workers when a comparison stalls; check for per-method errors and cancellation.
4. Use small/solved states to isolate behaviour before expensive optimal searches.
5. Test camera denial, disconnection, late permission results and cleanup on hardware.
6. Test narrow layouts, Arabic RTL, patterns/numbers and keyboard navigation.
7. Preview a production/subpath build, since dev-server success does not verify deployment.

## Build and deployment overview

Build the shared frontend first; web hosting consumes `dist`, Tauri bundles it, and
Capacitor synchronises it into Android. Native platform prerequisites and signatures are
separate from React development. See [Build and deployment](build-and-deployment.md) and
[Build configuration](build-configuration.md) for all workflows and variables.

Documentation updates are part of implementation changes. Follow
[Keeping documentation current](documentation-maintenance.md) in the same review, rather
than leaving user instructions or diagrams to drift.

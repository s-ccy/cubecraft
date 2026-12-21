# CubeCraft

CubeCraft is an interactive companion for learning and solving the standard 3×3×3
Rubik's Cube. Read approachable lessons, explore animated technique cases, enter your
physical cube and compare how different searches reach a solution.

One React/Vite frontend is shared by the web application, Tauri 2 desktop shells and
Capacitor Android packaging.

## Main features

- **Learn:** 50 lessons in nine modules, from faces/notation and beginner layers to OLL,
  PLL, CFOP/F2L, alternative methods, advanced concepts and guided case studies.
- **Techniques:** nine reference algorithms with explanations, uses, tips, watch-outs
  and standard, inverse, mirrored and upside-down case demonstrations.
- **Challenges:** Data-file-backed near-solved cubes with precomputed solutions,
  pagination, animated moves, pause/resume and independent time/move records.
  Import shareable cube codes as persistent custom challenges and arrange or delete them.
- **Solver:** drag-paint input with editable centres, optional camera capture and review,
  physical state validation and five independently cancellable method comparisons.
- **Custom goals:** optional desired end states, including `?` stickers that may be any colour.
- **Cube codes:** copy challenge starting states, import codes into the Solver painter,
  and view a live read-only code and validity indicator for the current painted state.
- **Playback:** play, pause, reverse, single-step and inspect the cube from different viewpoints.
- **Accessibility/customisation:** themes, animation speed and colours, patterns, numbers,
  custom words, bitmap drawings or uploaded images for the six sticker identities.
- **Languages:** English, Spanish, Traditional/Simplified Chinese, French, German,
  Russian, Japanese, Korean and Arabic, including RTL interface support.
- **Build automation:** CI, GitHub Pages, Windows MSI/NSIS, macOS app/DMG, Linux
  AppImage/deb and Android APK workflows with version-tag release orchestration.

Camera recognition is an aid, not guaranteed accuracy. Only a completed optimal search
proves shortest face-turn HTM length; difficult searches can use substantial time/memory.

## Install and run from source

Use Node.js **24** (CI baseline) or **26**, with npm. Open a terminal in the folder
containing [package.json](package.json).

`npm ci` installs the locked dependencies, replacing `node_modules`.
`npm run dev` starts the local Vite server; open the printed URL, normally
`http://localhost:5173`. Stop it with Ctrl+C. No database/account/API server is required.

```sh
npm ci
npm run dev
```

On Windows, use `npm.cmd` instead of `npm` if PowerShell blocks `npm.ps1`.
Hosted-site and installed-native users do not need Node.js.

### Checks and production preview

Run these separately from the running dev server. Lint checks source; the test flags
limit Vitest to two workers and allow 30 seconds per test. Build checks TypeScript and
writes production assets to `dist`; preview serves that existing build locally, not as
a production hosting service.

```sh
npm run lint
npm test -- --maxWorkers=2 --testTimeout=30000
npm run build
npm run preview
```

For deployment below a repository path, configure Vite's asset base. Hash routes such
as `/cubecraft/#/solver` work without server-side route rewrites.
[Build and deployment](docs/build-and-deployment.md) explains Pages and native builds,
prerequisites, permissions, signing, version preparation and all seven workflows.

## Documentation

Start at the **[documentation hub](docs/README.md)** or choose a guide:

| Guide | Contents |
| --- | --- |
| [Getting started](docs/getting-started.md) | Requirements, installation, running and troubleshooting. |
| [User guide](docs/user-guide.md) | Every major page, manual/camera input, targets, comparisons and settings. |
| [Developer guide](docs/developer-guide.md) | Tools/fundamentals, setup, structure, testing and debugging. |
| [Content authoring](docs/content-authoring.md) | Tutorials, verified techniques, languages and appearance configuration. |
| [Architecture](docs/architecture.md) | Components, data flows, camera, localisation, persistence and design constraints. |
| [Cube engine](docs/cube-engine.md) / [Solver and rendering](docs/solver-and-rendering.md) | Representation, legality, searches, worker cancellation and animation. |
| [Build and deployment](docs/build-and-deployment.md) | Web/desktop/Android, workflows, releases and signing. |
| [Reference](docs/reference.md) | Glossary, configuration, dependencies, licences and limitations. |

Update relevant documentation alongside implementation changes using the
[maintenance checklist](docs/documentation-maintenance.md).

## Project information and current boundaries

- **Author credit:** `s-ccy@github.com`.
- **Version:** [package.json](package.json) is authoritative; About displays it.
- **Source repository:** [s-ccy/cubecraft](https://github.com/s-ccy/cubecraft) (public).
  Pages sites, releases and downloads exist only after the corresponding workflows succeed.
- **Licence:** **No project licence specified.** Third-party licences do not license
  CubeCraft itself. About includes original dependency notices; see
  [credits and licence information](docs/reference.md#licences-copyright-and-notices).
- **Native status:** configuration is present, but installer/APK compilation,
  signing/notarisation, installation and device-camera behaviour need platform verification.
  Unsigned/ad-hoc/debug testing packages are not production-trust claims.
- **Privacy:** CubeCraft collects no personal information; camera frames are reduced to
  colour samples on the device and never stored or sent. See the in-app **Privacy policy**
  page (`#/privacy`) and [Using CubeCraft](docs/user-guide.md#privacy-policy). Settings/artwork
  are stored locally. No cloud sync,
  saved lesson completion, offline PWA/service worker or auto-updater is implemented.
- **Dependencies:** the inherited cubejs tree has reported advisories; review the actual
  dependency tree before distribution. No security certification is claimed.

[Known limitations](docs/reference.md#known-limitations) and the build guides preserve
the practical platform, icon, permission and release caveats.

# Getting started

[Documentation home](README.md) · Next: [User guide](user-guide.md)

## What CubeCraft is for

CubeCraft is an interactive learning and solving application for the standard 3×3×3
Rubik's Cube. It combines explanations, animated demonstrations, a sticker editor and
several solution searches. Use it to understand a method, investigate a case or compare
how different approaches solve the same entered cube.

It is not a camera-only product or a guarantee of instant solutions. Manual input always
remains an option, and proving the shortest solution can be expensive.

### Features at a glance

- **Learn:** 50 lessons in nine modules, from faces and notation to advanced concepts.
- **Techniques:** searchable algorithms with uses, tips, cautions and four demonstration variants.
- **Solver:** manual painting, camera capture, state validation, five method comparisons,
  playback and optional target states with unspecified stickers.
- **Settings:** themes, animation speed, ten languages and six accessible sticker display modes.
- **About:** application version, author, planned source link, credits and original licence notices.
- **Packaging:** one React frontend with GitHub Pages, Tauri desktop and Capacitor Android workflows.

The interface supports English, Spanish, Traditional Chinese, Simplified Chinese, French,
German, Russian, Japanese, Korean and Arabic. These documentation pages are currently in English.

## Choose how to run it

| Situation | Start here |
| --- | --- |
| You have a working hosted application URL | Open it in an up-to-date browser; Node.js is not needed. |
| You have an installer/APK from a successful build | Follow the platform instructions in [Build and deployment](build-and-deployment.md). |
| You have this source folder | Install Node.js and run the development steps below. |
| You want to publish or package the application | Read the developer setup first, then the build guide. |

The source repository `https://github.com/s-ccy/cubecraft` is public. Hosted Pages and
release downloads exist only after the corresponding workflows have run successfully.
Native installation, signing and device-camera behaviour still require platform verification.
CubeCraft has **no project licence specified**; third-party licences are separate.

## System requirements

### For application users

- A current browser/WebView with JavaScript, WebGL, canvas and Web Worker support.
- Enough memory for a 3D view and solver searches; there is no measured universal minimum.
- Camera capture additionally needs a usable camera, permission and a secure context
  such as HTTPS or localhost. A supported browser API does not guarantee support in a native shell.
- Browser storage is needed to retain settings. Private browsing, cleared site data or
  storage restrictions may prevent persistence.

The frontend syntax targets Chrome/Edge 111, Firefox 114 and Safari 16.4. Prefer newer
engines: syntax transformation does not supply missing browser APIs or fix WebView bugs.
Android targets a minimum of Android 8/API 26; macOS packaging declares macOS 13.3.
See the build guide for Windows WebView2 and Linux WebKitGTK requirements.

### For source development

- Node.js **24** (CI baseline) or **26**, as permitted by [package.json](../package.json).
- npm, normally included with Node.js.
- A terminal and editor. Git is needed for version control, not to run an existing folder copy.
- Rust/native platform SDKs only if you want native builds.

Download Node.js from [nodejs.org](https://nodejs.org/en/download), install a supported
version and reopen your terminal so its executable is on `PATH`.
These read-only commands print the installed versions:

```sh
node --version
npm --version
```

## Install and start from source

Open a terminal in the folder containing [package.json](../package.json).
For example, `Set-Location C:\work\cubecraft` in PowerShell changes to that example path;
replace it with your actual folder.

`npm ci` installs the dependency versions in the lockfile and replaces an existing
`node_modules` installation. It does not deploy or publish anything.
`npm run dev` starts Vite's local development server. Leave that terminal running and
open the URL it prints, normally `http://localhost:5173`.

```sh
npm ci
npm run dev
```

Stop the development server with **Ctrl+C** in its terminal. You do not need a database,
an application account or a separately running API server.

On Windows, if PowerShell blocks `npm.ps1`, invoke `npm.cmd` instead of weakening your
machine's execution policy:

```powershell
npm.cmd ci
npm.cmd run dev
```

## First five minutes

1. Open **Settings** and choose a comfortable theme and animation speed.
2. Choose **Numbers** or **Patterns** if colours alone are hard to distinguish.
3. Open **Learn**, then the introduction and notation lessons.
4. In a visual demo, use **Step forward** before playing the complete sequence.
5. Open **Techniques**, choose a technique and compare its standard and inverse cases.
6. In **Solver**, first try the already-solved state. Five zero-move results demonstrate
   the comparison interface without starting an expensive scrambled-cube search.

For your physical cube, read [manual input](user-guide.md#manual-cube-input) and
[camera input](user-guide.md#camera-based-cube-input) before entering a scramble.

## Try a production build locally

`npm run build` checks application/Vite TypeScript and writes production assets to `dist`.
`npm run preview` serves that existing build locally for checking; it is not a production
hosting service and does not rebuild changed source.

```sh
npm run build
npm run preview
```

Open the preview URL printed by Vite. Do not double-click `dist/index.html`: browser module
and origin restrictions can prevent the application from working through `file://`.
Deployment and native asset paths are explained in [Build and deployment](build-and-deployment.md).

## Basic troubleshooting

| Symptom | What to check |
| --- | --- |
| `node` or `npm` is not found | Install a supported Node.js version, reopen the terminal and check `PATH`. |
| npm cannot find `package.json` | Change to the project root, not a parent folder or `src`. |
| `npm ci` reports an engine mismatch | Use Node.js 24 or 26, not an unsupported major version. |
| Port 5173 is occupied | Stop your own server or choose another port; Vite uses a strict port instead of silently switching. |
| Blank/failed 3D view | Enable WebGL/hardware acceleration where supported; inspect browser errors and try an updated browser. |
| Camera permission is denied | Change the site's/OS's camera permission, close other camera apps or use manual input. |
| State is reported invalid | Recheck face orientation, centres and stickers; a visually plausible net may be physically impossible. |
| Search is still running | Cancel the slow method; keep completed solutions. Shortest search has no timeout approximation. |
| Settings disappear | Check site-data permissions/private mode; settings are local to the origin and are not cloud-synced. |
| Uploaded image fails | Use a decodable BMP/GIF/PNG/JPEG no larger than 10 MiB; reduce oversized pictures. |
| Native build fails before compiling | Install the correct Rust/C++/Java/SDK tools; see the platform build troubleshooting. |

To choose a different development port, this command passes `--port 5174` to Vite.
It starts a local server only:

```sh
npm run dev -- --port 5174
```

For testing/debugging guidance, continue to the [Developer guide](developer-guide.md).

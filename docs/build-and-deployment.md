# Build and deployment

This guide covers the source-backed web, desktop, Android, Pages, and release
paths. It describes configured workflows and commands; it does not claim that
native compilation, installation, signing, notarization, or camera behavior has
been exercised on every platform.

## Before you build

The project is a React/Vite application packaged for the web, Tauri 2 desktop,
and Capacitor Android. Its application ID is `io.github.sccy.cubecraft`.
Install the JavaScript dependencies from the committed npm lockfile before
building. The project requires Node.js `^24.0.0 || ^26.0.0`; CI reads Node 24
from `.node-version`.

The following commands install locked dependencies, run lint and tests with
the CI worker/timeout limits, and build the type-checked production web site
into `dist/`. `npm ci` replaces `node_modules`; the build writes generated
assets into the ignored `dist/` directory.

```powershell
npm ci
npm run lint
npm test -- --maxWorkers=2 --testTimeout=30000
npm run build
```

```sh
npm ci
npm run lint
npm test -- --maxWorkers=2 --testTimeout=30000
npm run build
```

To start the local Vite development server, run this separately; it remains
running until stopped.

```powershell
npm run dev
```

```sh
npm run dev
```

`npm run build:native` sets `VITE_BASE_PATH=./` for a bundle-relative build.
Tauri invokes this script as its configured `beforeBuildCommand`; `npm run
android:sync` runs it and then `cap sync android`, copying the built frontend to
the Android project. Standard web builds use `/` unless `VITE_BASE_PATH` is
set. The Vite target list is Chrome/Edge 111, Firefox 114, and Safari 16.4;
syntax targeting does not polyfill every browser API.

## Local production and native builds

### Static web site

For deployment at a URL subpath, set `VITE_BASE_PATH` to the path with leading
and trailing slashes before `npm run build`. For the planned project URL,
`https://github.com/s-ccy/cubecraft` (the repository does **not** yet exist),
that would be `/cubecraft/` after the repository is created and Pages is
configured. A site at a domain root uses `/`. The app uses `HashRouter`, so a
route such as `/cubecraft/#/solver` is selected after the hash; the web server
does not need to provide an SPA fallback for route paths.

These commands produce a local subpath build and serve the generated `dist/`
directory for inspection. Keep `VITE_BASE_PATH` set for both build and preview:
Vite reads it when starting the preview server too. `vite preview` is a local
preview server, not a production hosting service.

```powershell
$env:VITE_BASE_PATH = '/cubecraft/'
npm run build
npm run preview
```

```sh
export VITE_BASE_PATH=/cubecraft/
npm run build
npm run preview
```

In PowerShell the environment variable remains set for that shell after these
commands. To switch back to a root-path build/preview, remove only
`VITE_BASE_PATH`; in Unix shells, unset only that variable. Vite then uses its
default `/` base.

```powershell
Remove-Item Env:VITE_BASE_PATH
```

```sh
unset VITE_BASE_PATH
```

The route component uses React Router's `HashRouter` in
[`src/App.tsx`](../src/App.tsx); Vite's base path is configured in
[`vite.config.ts`](../vite.config.ts).

### Tauri desktop

Install Rust's stable toolchain and the host platform's Tauri prerequisites
before using the commands below. Windows needs MSVC C++ Build Tools, the Windows
SDK, and WebView2; Linux needs the GTK/WebKitGTK and packaging libraries listed
in [Build configuration](build-configuration.md#native-platform-settings);
macOS needs Xcode command-line tools. The desktop dev command starts Vite on
port 1420 and opens the Tauri shell; it stays running until stopped.

```powershell
npm run desktop:dev
```

```sh
npm run desktop:dev
```

The desktop build command runs Tauri's configured relative-asset frontend
build, then creates the platform's configured release bundles under
`src-tauri/target/`. On Windows, the command below requests both MSI and NSIS
installers; it does not configure Authenticode signing. Local macOS/Linux builds
likewise do not by themselves establish a trusted signature or notarization;
the release workflows implement the optional platform signing paths described
below. The `--` forwards `--bundles` to the Tauri CLI; the bundle list selects
the requested installer formats.

```powershell
npm run desktop:build -- --bundles msi,nsis
```

```sh
npm run desktop:build -- --bundles msi,nsis
```

Use the platform's target and bundle names when building on macOS or Linux
(for example, app and DMG on macOS, AppImage and Debian package on Linux). A
local native build is for the host architecture; the CI macOS workflow
separately builds Apple Silicon and Intel. On macOS, this command requests an
application bundle and DMG:

```sh
npm run desktop:build -- --bundles app,dmg
```

On Linux, this command requests an AppImage and Debian package:

```sh
npm run desktop:build -- --bundles appimage,deb
```

### Android

The checked-in Android wrapper downloads Gradle 9.8.2. A local build also needs
Java 21, Android SDK platform 37 (sdkmanager package `platforms;android-37.0`)
and build-tools 37.0.0, accepted SDK licences,
and an SDK location through `ANDROID_HOME`, `ANDROID_SDK_ROOT`, or the
untracked `android/local.properties`. The sync command builds the frontend and
copies it into the Android project. Run the wrapper from `android/`: the debug
APK is signed with Android's debug key and is for testing, not production
distribution.

These commands synchronize the native project and produce a debug APK. The
PowerShell form explicitly changes into the Android directory; on macOS/Linux,
use `./gradlew` instead of `gradlew.bat`. `--no-daemon` prevents reuse of a
persistent Gradle daemon for the build.

```powershell
npm run android:sync
Set-Location android
.\gradlew.bat --no-daemon assembleDebug
```

```sh
npm run android:sync
cd android
./gradlew --no-daemon assembleDebug
```

For a signed local release APK, configure all four Gradle environment inputs
(`ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`,
`ANDROID_KEY_PASSWORD`) from secure local storage, then run `assembleRelease`
instead. Gradle rejects partial configuration. Do not put keystore passwords
in shell history, source control, or command-line arguments. Keep the same
release key backed up for future updates. A signed APK is not a Play Store
release workflow: Play distribution generally needs an Android App Bundle and
store-specific setup, neither of which is configured here. After the four
environment variables are securely available in the shell, these commands
build the minified release APK; the generated file is
`android/app/build/outputs/apk/release/app-release.apk`.

```powershell
Set-Location android
.\gradlew.bat --no-daemon assembleRelease
```

```sh
cd android
./gradlew --no-daemon assembleRelease
```

## GitHub Pages

Enable **Settings → Pages → Build and deployment → Source: GitHub Actions** and
allow deployments through the `github-pages` environment. The
[`deploy-pages.yml`](../.github/workflows/deploy-pages.yml) workflow
is triggered by pushes to any branch and by manual dispatch, but its first job
continues only when `github.ref_name` equals the repository's actual
`default_branch`. The checkout's current default branch name is not hard-coded:
the `configure-pages` action computes the site base path, then the workflow
appends `/` and passes it as `VITE_BASE_PATH` into the reusable CI build.
Consequently, a project site gets its repository subpath, a user/organization
site or configured custom domain gets the root path as appropriate, and
assets point to that same base. The generated static artifact is uploaded to
Pages and deployed; the hash route follows `#` in the URL and needs no server
rewrite.

Pages deployment requires the `github-pages` environment and the workflow's
`pages: write` and `id-token: write` permissions. Lint, test, metadata, or
build failures stop the deploy. Camera access in the browser still requires a
secure context (HTTPS or localhost) and user permission. Pages does not build
or publish a native app.

## Workflow map

The repository defines seven workflows. Actions are referenced by commit SHA
with version comments; keep those pins reviewed and update them deliberately.
Build/test workflows use read-only repository permissions. Windows, macOS, and
Android signing jobs use the `native-release` environment; Linux has no signing
environment. Only Pages deployment and final release publication receive
write permissions needed for their operations.

```mermaid
flowchart TD
  CI["ci.yml: direct push/PR/manual CI"]
  PAGES["deploy-pages.yml: push/manual trigger"]
  CONFIG["Default-branch gate + configure-pages"]
  PAGECI["Reusable ci.yml call: Pages-base build"]
  UPLOAD["Upload Pages artifact"]
  DEPLOY["Deploy Pages"]
  TAG["release-all.yml: validate tag and freeze commit"]
  CHECK["CI at frozen commit: relative-base web artifact"]
  WIN["Windows: x64 MSI + NSIS"]
  MAC["macOS matrix: arm64 + x64 app archive + DMG"]
  LNX["Linux: x64 AppImage + .deb"]
  AND["Android: universal APK"]
  PUB["Publish: verify tag/assets, checksums, notes, draft then publish"]

  PAGES --> CONFIG --> PAGECI --> UPLOAD --> DEPLOY
  TAG --> CHECK
  CHECK --> WIN
  CHECK --> MAC
  CHECK --> LNX
  CHECK --> AND
  TAG --> PUB
  CHECK --> PUB
  WIN --> PUB
  MAC --> PUB
  LNX --> PUB
  AND --> PUB
```

| Workflow | Trigger, purpose, and important steps |
| --- | --- |
| [`ci.yml`](../.github/workflows/ci.yml) | Branch pushes, pull requests, manual run, and reusable call. Checks out the requested ref, uses `.node-version`, runs `npm ci`, `release:check`, lint, Vitest (`--maxWorkers=2 --testTimeout=30000`), then Vite with the supplied base path. Uploads `dist/` as a named artifact for 7 days. |
| [`deploy-pages.yml`](../.github/workflows/deploy-pages.yml) | Pushes to any branch or manual run; a `github.ref_name == github.event.repository.default_branch` condition gates the workflow. Runs `configure-pages`, calls CI with its base path plus `/`, uploads the Pages artifact, then deploys in `github-pages`. |
| [`release-windows.yml`](../.github/workflows/release-windows.yml) | Manual run or reusable call. If no web artifact was supplied, first calls CI for a relative-base web build. On `windows-latest`, installs Node/npm and stable Rust for `x86_64-pc-windows-msvc`, downloads the frontend, configures optional Authenticode signing, builds MSI and NSIS, verifies both outputs/signatures when signed, uploads a 14-day artifact, and removes temporary certificate material. |
| [`release-macos.yml`](../.github/workflows/release-macos.yml) | Manual run or reusable call; optional standalone CI preparation. Matrix builds `aarch64-apple-darwin` on `macos-15` and `x86_64-apple-darwin` on `macos-15-intel`. It builds `.app` and DMG packages, optionally signs/notarizes and validates tickets, creates `.app.tar.gz` archives, uploads each architecture for 14 days, and removes the temporary keychain/files. |
| [`release-linux.yml`](../.github/workflows/release-linux.yml) | Manual run or reusable call; optional standalone CI preparation. On `ubuntu-22.04`, installs WebKitGTK 4.1 and package prerequisites, stable Rust, builds AppImage and Debian package, checks that exactly one of each exists, and uploads them for 14 days. It does not sign packages. |
| [`release-android.yml`](../.github/workflows/release-android.yml) | Manual run or reusable call; optional standalone CI preparation. On `ubuntu-24.04`, uses Java 21, SDK platform 37 (`platforms;android-37.0`)/build-tools 37.0.0 and Gradle wrapper, syncs the frontend, then builds a signed release APK only when all four keystore secrets exist; otherwise it emits an explicitly debug-signed test APK. It verifies APK signing and removes temporary keystore material. Artifact retention is 14 days. |
| [`release-all.yml`](../.github/workflows/release-all.yml) | On `v*.*.*` tag push or manual dispatch with an existing tag. Validates package/Cargo/tag versions and freezes the tag commit SHA; CI checks that same commit and creates the relative-base web artifact. All platform workflows consume that artifact and same SHA. Publication waits for every job, then verifies the tag still points to the frozen SHA, validates the complete download set, writes checksums and notes, and publishes the release. |

Manual standalone platform builds upload Actions artifacts and do not create a
public GitHub Release. Release-all's manual input is an existing version tag,
not a branch or new version proposal. The detailed reusable-workflow inputs
and settings are in [Build configuration](build-configuration.md#github-actions).

## Workflow maintenance

When changing this build pipeline, keep source-controlled versions, workflow
inputs, artifacts, and the release validator aligned:

* **Action pins:** Review each pinned Actions commit SHA deliberately; update
  the SHA and its version comment together, then verify changed inputs,
  permissions, and outputs against the action release. Do not replace reviewed
  SHAs with floating tags.
* **Node/npm:** Keep [`.node-version`](../.node-version), the Node range in
  [`package.json`](../package.json), and [`package-lock.json`](../package-lock.json)
  compatible. CI uses `npm ci`; review lockfile changes and verify they remain
  installable with the selected Node/npm toolchain.
* **Rust:** Workflows request the floating `stable` toolchain, while direct
  crate dependencies are specified in [`Cargo.toml`](../src-tauri/Cargo.toml).
  Decide whether to pin Rust; once a Rust toolchain is available, generate and
  commit a `Cargo.lock` if reproducible transitive resolution is required, and
  refresh/check it after version preparation.
* **Android toolchain:** Keep Java 21, SDK platform/build-tools 37, Gradle
  wrapper 9.8.2, Android Gradle Plugin 9.4.1, and Capacitor 9.2.0 aligned across
  [`release-android.yml`](../.github/workflows/release-android.yml),
  [`android/gradle/wrapper/gradle-wrapper.properties`](../android/gradle/wrapper/gradle-wrapper.properties),
  [`android/build.gradle`](../android/build.gradle), and package metadata.
  Update the CI SDK installation and local prerequisites when changing these.
* **Release assets:** The filenames collected by the platform workflows are
  coupled to the exact ten asset patterns in
  [`release-version.mjs`](../scripts/release-version.mjs) and the publisher in
  [`publish-release.mjs`](../scripts/publish-release.mjs). Change builders,
  validator patterns, release notes, and this guide together if a file or
  signing label changes; preserve the all-artifact validation.
* **Permissions and protections:** Keep build jobs read-only and scope
  publication/deployment permissions to their jobs. Protect `v*` tags from
  unauthorized movement/deletion and configure reviewer/deployment rules for
  `native-release`, `release`, and `github-pages`.
* **Native verification:** After toolchain or permission changes, build,
  install, and smoke-test each supported native target on its platform.
  Verify frontend worker/solver behavior, installer/APK startup, camera allow
  and deny paths, manual-entry fallback, orientation on Android, and signing
  or notarization as applicable. CI source definitions and web tests are not
  substitutes for native installation or hardware checks.

## Version preparation and release

`package.json` is the version source of truth; `src-tauri/Cargo.toml` must
match it. Versions are stable `MAJOR.MINOR.PATCH`, with no leading zeroes or
prerelease suffix. The MSI version representation limits major and minor to
255 and patch to 65535. Android uses a distinct positive
`androidVersionCode` (maximum 2,100,000,000) and it must advance independently
on each release.

The preparation command updates the npm version and lockfile without making a
Git commit/tag, updates the Cargo version, and increments
`androidVersionCode` by one. It requires the next version to be greater than
the current version and stops before native metadata changes if `npm version`
fails. Review its diff and commit the resulting metadata before tagging.
`release:check` only validates metadata (and, in CI, the release tag when
provided); it makes no changes.

```powershell
npm run release:prepare -- 0.2.0
npm run release:check
```

```sh
npm run release:prepare -- 0.2.0
npm run release:check
```

After committing, make an annotated tag that matches the package version and
push it. The push triggers release-all; Git tags are not created by the npm
preparation script. These commands create/push only the tag, not uncommitted
working-tree changes.

```powershell
git tag -a v0.2.0 -m "CubeCraft 0.2.0"
git push origin v0.2.0
```

```sh
git tag -a v0.2.0 -m "CubeCraft 0.2.0"
git push origin v0.2.0
```

The release is frozen to the tag's resolved commit SHA. `release:check` verifies
tag/version consistency; after all builds, the publish script checks the tag
still resolves to that exact SHA. A tag move between validation and publish
therefore blocks publication. Protect `v*` tags from unauthorized edits and
deletions; use review rules for the `native-release` and `release` environments.

Before publication, release-all requires exactly these ten version-matched
files: Windows MSI and NSIS installer; macOS arm64 app archive and DMG; macOS
x64 app archive and DMG; Linux AppImage and `.deb`; one Android universal APK;
and a portable web ZIP. Signing labels must be internally consistent within
each Windows/macOS platform. The publisher creates `SHA256SUMS.txt`, combines
`.github/release-notes.md` with GitHub-generated notes, creates or updates a
draft, uploads all files with clobber enabled, then clears the draft flag only
after uploads succeed. A failed upload leaves a draft for inspection/retry.
Retry works only when existing draft asset names are a subset of the expected
names; remove differently named stale assets before retrying. It refuses to
overwrite an already published release—publish a new version instead.

Build artifacts from standalone platform workflows expire after 14 days; CI
web artifacts expire after 7 days. Releases require GitHub Actions and a
repository configured to allow the workflows. Public distribution requires a
public repository; access to releases from a private repository remains
restricted. The repository `https://github.com/s-ccy/cubecraft` is public, so
successful tag releases are publicly downloadable; Actions artifacts still
require a GitHub sign-in.

## Installers, permissions, signatures, and limitations

### Windows

The workflow builds x64 MSI and NSIS installers. WebView2 is configured as a
silent download bootstrapper if the runtime is missing, so first install may
need internet access. With no signing secrets, the workflow labels both
installers `unsigned`; Windows SmartScreen or Smart App Control may warn or
block them. Authenticode signing does not instantly create SmartScreen
reputation.

Configure both `WINDOWS_CERTIFICATE` (base64 PFX) and
`WINDOWS_CERTIFICATE_PASSWORD` together for signing, plus
`WINDOWS_TIMESTAMP_URL` as a GitHub Actions variable for an RFC 3161 timestamp
service. Partial secrets or a missing/invalid timestamp URL fail the job. The
workflow imports the PFX to a temporary certificate store, signs/verifies the
installers, then deletes the temporary PFX and certificate.

**SignPath Foundation (planned).** The project intends to obtain free open-source
code signing through the [SignPath Foundation](https://signpath.org), and the About
page publishes the code signing policy that SignPath requires. This is not
implemented: no workflow calls SignPath, and the Authenticode secrets above are
the only signing path today. Before applying, note SignPath's
[conditions](https://signpath.org/terms). The main one is an OSI-approved
open-source licence, which this project does not yet have. Integrating it would
mean submitting the unsigned installer artifact to SignPath from
`release-windows.yml` and attaching the signed result, not using the PFX secrets.

The Tauri config enables the HTTPS scheme for the desktop WebView. Windows has
no application-defined Tauri permission callback in this source; do not infer
that a browser's camera prompt behavior proves Windows WebView2 device
permission works. Verify approval and denial in an installed build on real
hardware. Manual cube entry remains available.

### macOS

The minimum configured macOS version is 13.3. CI produces separate Apple
Silicon and Intel `.app.tar.gz` archives and DMGs. The archive contains
`CubeCraft.app`; extract it while preserving executable permissions and
symlinks. Partial Apple signing configuration fails. No signing secrets means
ad-hoc-signed, unnotarized testing packages—not unrestricted public
distribution. Do not tell users to disable Gatekeeper.

For signing and notarization, provide all six secrets:
`APPLE_CERTIFICATE` (base64 P12), `APPLE_CERTIFICATE_PASSWORD`,
`APPLE_SIGNING_IDENTITY` (Developer ID Application), `APPLE_ID`,
`APPLE_PASSWORD` (app-specific password), and `APPLE_TEAM_ID`. CI creates a
temporary keychain, signs/notarizes the app through Tauri, verifies it, signs
and submits the DMG for notarization, staples and validates the ticket, then
removes the keychain and temporary files.

`Info.plist` contains `NSCameraUsageDescription`, and the app has the camera
entitlement. The Tauri permission callback returns the system default for
camera requests from the `main` window and denies other permission kinds.
That callback does not receive/check the requesting origin. The system prompt
is therefore not a general origin-based embedded-browser permission policy.
Actual WKWebView camera permission behavior still needs real-device
verification; manual input is the fallback.

### Linux

CI builds on Ubuntu 22.04 for a less aggressive glibc baseline and produces an
x64 AppImage and Debian package. Debian installation uses declared package
dependencies. The AppImage still requires a compatible distribution,
graphical session and current WebKitGTK; FUSE 2 is normally needed
(`libfuse2`, or `libfuse2t64` on some newer systems). After checking the
checksum, make the downloaded AppImage executable before launching it. An
AppImage is not universal across Linux distributions.

The Rust permission handler permits only video camera requests from the
bundled `tauri://localhost` origin, after an Allow/Deny dialog and a
same-page-origin check when the response arrives. It rejects audio, display
capture, remote/development origins, and other permission requests. The custom
scheme is configured as secure by Wry. Camera use also depends on device
access and available GStreamer media components. Keep manual entry available.

### Android

The universal APK targets ARM64, ARMv7, x86_64 and x86; minimum SDK is 26
(Android 8), target/compile SDK 37. Android declares the camera permission,
but marks camera hardware optional. It requests camera permission only when
video capture is selected; microphone and broad storage permissions are not
declared. Capacitor's WebView runs the bundled app at `https://localhost`;
cleartext/mixed content and production WebView debugging are disabled.
Capacitor's trusted-origin WebView handling connects web camera capture to
Android runtime camera permission. Keep Android System WebView current.

With all four Android signing secrets, CI writes the keystore temporarily,
builds `assembleRelease`, verifies the APK, and removes the keystore. With
none configured, it runs `assembleDebug` and clearly labels the APK
`debug`—not a production signing profile. Moving between debug and production
signatures can require uninstalling the previous app and can discard local
settings. `fullUser` orientation follows the user's rotation preference;
large-screen platform behavior can adapt orientation rules. After the four
environment variables are securely available in the shell, `assembleRelease`
uses the configured release signing profile; `--no-daemon` avoids reusing a
persistent Gradle daemon.

### Shared limits and scope

Camera processing is local. Permission denial, missing devices, unsupported
WebViews, or recognition mistakes must not block manual input/correction.
Native bundles contain their frontend and need no app server after install,
but this project does not promise a PWA, offline web installation, automatic
updates, or an iOS app. The web manifest is shortcut metadata, not an offline
PWA guarantee.

Guaranteed-shortest solver searches can take a long time and use substantial
memory; low-memory phones or WebViews may terminate workers. Use cancellation
or faster comparison methods when needed. The inherited `cubejs` dependency
has an older transitive dependency tree with reported advisories; audit it
separately rather than assuming these builds are security-certified. Review
third-party licenses before distribution.

The project has no specified project license. Third-party license notices do
not license CubeCraft itself. The icon source `src/assets/favicon.ico` and
`public/favicon.ico` are byte-identical; each is a 64-pixel source image, so
larger public and platform icon variants are upscaled. The source does not
include a separate monochrome SVG for older Safari pinned-tab masks. If artwork
changes, regenerate the public and native assets; Android generation settings
are in [`scripts/android-icon-manifest.json`](../scripts/android-icon-manifest.json).
[`public/site.webmanifest`](../public/site.webmanifest) provides shortcut
metadata, but [`vite.config.ts`](../vite.config.ts) does not configure PWA
service-worker generation; there is no offline PWA guarantee.

## Build and release troubleshooting

| Symptom | Check and action |
| --- | --- |
| Tauri reports Cargo/Rust missing, or Windows native linking fails | Install the stable Rust toolchain and required target for the host. On Windows, install MSVC C++ Build Tools and the Windows SDK, then reopen the build shell and confirm `cargo --version` and the MSVC compiler are available. The configured CI target is `x86_64-pc-windows-msvc`; Tauri settings are in [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json). |
| `sdkmanager` reports `Failed to find package 'platforms;android-37'` | Since API 36.1, Google publishes SDK platforms with `major.minor` package names. Install `platforms;android-37.0` (API 37) instead. `compileSdk`/`targetSdk` stay `37` in [`android/variables.gradle`](../android/variables.gradle). Run `sdkmanager --list` to see the exact names available. |
| Android build cannot locate Java/SDK, or Gradle/AGP reports an unsupported version | Use Java 21 and install Android SDK platform 37 (`platforms;android-37.0`) plus build-tools 37.0.0; accept SDK licences and set `ANDROID_HOME` or `ANDROID_SDK_ROOT` (or `android/local.properties`). Use the checked-in Gradle 9.8.2 wrapper and Android Gradle Plugin 9.4.1 rather than substituting an unrelated global Gradle. Check [`release-android.yml`](../.github/workflows/release-android.yml), [`gradle-wrapper.properties`](../android/gradle/wrapper/gradle-wrapper.properties), and [`android/build.gradle`](../android/build.gradle) together. |
| Linux compilation fails to find GTK/WebKit libraries, or AppImage will not launch | For compilation, install the WebKitGTK 4.1 and packaging dependencies listed in [Build configuration](build-configuration.md#native-platform-settings). At runtime, check WebKitGTK/glibc compatibility with the Ubuntu 22.04 build baseline, graphical session, camera/GStreamer availability if relevant, and FUSE 2 (`libfuse2` or `libfuse2t64` on some newer systems). Make the downloaded AppImage executable after checking its checksum. |
| A subpath deployment or `vite preview` returns 404 for CSS/JS assets | Set `VITE_BASE_PATH` with leading/trailing slashes (for example `/cubecraft/`) before both `npm run build` and `npm run preview`; do not set it only for the build. Inspect the built `dist/index.html` asset URLs and ensure they carry the same base. For a root deployment, remove/unset `VITE_BASE_PATH` so Vite uses `/`. Pages instead derives the base through `configure-pages`; use the actual default branch and GitHub Actions Pages source. |
| A Windows/macOS/Android signing job rejects configuration | Supply the entire matching set: both Windows certificate secrets and the timestamp URL variable; all six Apple secrets; or all four Android keystore secrets. Remove partial values if intentionally producing the documented unsigned/ad-hoc/debug testing package. Do not mix test and production signing labels within one platform release. |
| macOS notarization returns a rejection or signing fails | Verify the Developer ID Application certificate contains its private key, the identity and team match, and `APPLE_PASSWORD` is an app-specific password. The workflow fails unless the submission status is `Accepted`; it writes the response JSON under `RUNNER_TEMP` and removes it during cleanup, so consult the Apple developer/notarization account for the rejection detail. Correct the signing/notary setup, then rerun; publication requires an accepted result and ticket validation. |
| Release publication reports missing/mismatched assets or a stale draft | Compare package version, Cargo version and `v{version}` tag; ensure every platform built from the frozen SHA and that all ten expected versioned filenames are present. A retry can reuse a draft only when its assets use expected names. Remove old differently named/signing-profile assets before retrying; a published release cannot be overwritten, so prepare a new version instead. See [`release-version.mjs`](../scripts/release-version.mjs) and [`publish-release.mjs`](../scripts/publish-release.mjs). |
| Release upload/API calls fail with permission or authentication errors | Confirm the `release` environment permits the job to run and the publish job retains `contents: write`; it maps the workflow-provided `GITHUB_TOKEN` to `GH_TOKEN`. Do not add a credential to source. For local `gh` use, confirm the CLI is authenticated to the intended repository and that the account/token is allowed to create and upload releases. |

## Verification boundary

JavaScript/frontend and release-metadata commands are defined in the package
and CI workflow, but this documentation change did not run them. Native
compilation, APK/installer installation, signing, notarization, and real-device
camera behavior are not claimed as tested here. Rust toolchain installation
and compilation were not performed; no `src-tauri/Cargo.lock` is present.
Transitive Rust dependency versions are therefore not locked by a checked-in
Cargo lockfile. Generate and commit one with the Rust toolchain before relying
on a reproducible native release, then re-check it after version preparation.

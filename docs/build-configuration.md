# Build configuration

This reference records the build and release settings currently present in
source. It is not a record that those native builds or signatures have been
executed. Secret names are listed for configuration only; never commit their
values.

## Build entry points and environment

| Entry point / variable | Source and behavior |
| --- | --- |
| `npm run build` | `package.json`: `tsc -b && vite build`; writes frontend output to `dist/`. |
| `npm run build:native` | `scripts/build-native.mjs`: runs the regular build with `VITE_BASE_PATH=./` for relative asset URLs. |
| `npm run desktop:dev` | Starts Tauri; `src-tauri/tauri.conf.json` runs `npm run dev -- --port 1420` at `http://localhost:1420`. |
| `npm run desktop:build` | Runs `tauri build`; the base Tauri config's `beforeBuildCommand` invokes `npm run build:native`, and `frontendDist` is `../dist`. |
| `npm run android:sync` | Builds the native frontend, then runs `cap sync android` to copy it into Android. |
| `VITE_BASE_PATH` | Vite's `base`; defaults to `/`. CI supplies the actual Pages path plus `/`; native bundles use `./`. Set it before a custom subpath web build. |
| `TAURI_DEV_HOST` | Optional Vite dev-server `host` setting in `vite.config.ts`; no value is set by the source workflow. |
| `ANDROID_HOME`, `ANDROID_SDK_ROOT` | Optional local Android SDK location variables. CI uses the runner's `ANDROID_HOME`; local builds may use either variable or `android/local.properties`. |
| `ANDROID_KEYSTORE_PATH` | Local Gradle signing config path. Used with all other three Android signing values for `assembleRelease`; never check in the keystore. |
| `ANDROID_KEYSTORE_PASSWORD` | Local Gradle signing password. CI exposes the secret with this same environment-variable name to its Android build step. |
| `ANDROID_KEY_ALIAS` | Android release signing alias; required together with the other Android signing inputs. |
| `ANDROID_KEY_PASSWORD` | Android release key password; required together with the other Android signing inputs. |

Gradle's `android/app/build.gradle` rejects partial local signing configuration.
The release workflow uses the corresponding secret values, decodes a temporary
keystore to `RUNNER_TEMP`, sets `ANDROID_KEYSTORE_PATH`, and deletes the file
after the job. No credentials should be stored in this document, shell history,
or source control.

GitHub Actions also passes these step-scoped environment values; they are
workflow plumbing, not persistent application settings:

| Workflow environment names | Use |
| --- | --- |
| `WINDOWS_CERTIFICATE`, `WINDOWS_CERTIFICATE_PASSWORD`, `WINDOWS_TIMESTAMP_URL` | Windows signing inputs; the first two are secrets and the timestamp URL is a GitHub Actions variable. |
| `SIGNING_CONFIG`, `SIGNED` | Windows step output containing the temporary Tauri config path and the signed/unsigned label. |
| `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`, `TARGET`, `ARCH` | macOS signing inputs and per-matrix target/architecture. The Apple values are secrets. |
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Android signing secrets; the workflow creates the temporary keystore path in `ANDROID_KEYSTORE_PATH`. |
| `GH_TOKEN`, `GH_REPO`, `RELEASE_TAG`, `RELEASE_SHA` | Release publisher authentication, repository, validated tag, and frozen commit. `GH_TOKEN` comes from the workflow's `GITHUB_TOKEN`. |
| `GITHUB_OUTPUT`, `RUNNER_TEMP` | GitHub runner-provided output-file and temporary-directory paths used by workflow steps. |

## Files and settings

| File | Build/release significance |
| --- | --- |
| `.node-version` | CI's Node version is `24`; `package.json` also permits Node 26 (`^24.0.0 || ^26.0.0`). |
| `package.json` | Scripts, runtime/dev dependencies, version `0.1.0`, Android version code `1`, and engines. |
| `package-lock.json` | npm lockfile, lockfile version 3; used by `npm ci`. |
| `vite.config.ts` | `base` from `VITE_BASE_PATH` (default `/`); React plugin; build targets Chrome/Edge 111, Firefox 114, Safari 16.4; strict Vite port; ignores native project folders in dev watcher. |
| `capacitor.config.json` | App ID `io.github.sccy.cubecraft`, app name, `webDir: dist`, `loggingBehavior: debug`, Android hostname `localhost`, Android scheme `https`, no mixed content, WebView debugging disabled, zoom enabled. |
| `src-tauri/tauri.conf.json` | Product/version/ID, dev server, frontend dist, main-window size 1200×800 and minimum 360×480, secure HTTPS scheme, CSP, bundle icons, macOS minimum and entitlements, Windows WebView2 bootstrapper. |
| `src-tauri/tauri.windows.conf.json` | Bundle targets `msi`, `nsis`. |
| `src-tauri/tauri.macos.conf.json` | Bundle targets `app`, `dmg`. |
| `src-tauri/tauri.linux.conf.json` | Bundle targets `appimage`, `deb`. |
| `src-tauri/capabilities/default.json` | Main window's core Tauri permissions (`core:default`); it does not grant camera permission by itself. |
| `src-tauri/Cargo.toml` | Crate version must match npm version; Rust edition 2021; pinned direct `tauri` 2.13.0 and `tauri-build` 2.8.0 dependencies; Linux GTK/WebKit dependencies. |
| `src-tauri/src/main.rs`, `src-tauri/src/camera.rs` | Platform permission callback and Linux camera-origin/permission policy. |
| `src-tauri/Info.plist`, `src-tauri/Entitlements.plist` | macOS camera usage string and camera entitlement. |
| `android/variables.gradle` | min SDK 26, compile/target SDK 37, AndroidX/Cordova dependency version constants. |
| `android/app/build.gradle` | Android app ID and metadata from package.json, four ABI filters, signing-config validation, release minification. |
| `android/gradle/wrapper/gradle-wrapper.properties` | Gradle 9.8.2 distribution and SHA-256 checksum. |
| `android/build.gradle` | Android Gradle Plugin 9.4.1. |
| `android/app/src/main/AndroidManifest.xml` | Internet and camera permissions; optional camera/autofocus hardware; no microphone or broad storage permission; `fullUser` orientation. |
| `android/gradle.properties` | AndroidX enabled; Gradle JVM max heap 1536 MiB. |
| `.gitignore` | Excludes native targets/builds, `android/local.properties`, and common signing key/certificate formats. |
| `.gitattributes` | Enforces LF for `android/gradlew`. |
| `scripts/android-icon-manifest.json` | Icon source `../public/android-chrome-512x512.png`, white background, Android foreground scale 60%. |
| `.github/release-notes.md` | Release summary template with version and signing placeholders; the publisher appends GitHub-generated change notes. |

Tauri's main window is titled `CubeCraft`; its `beforeDevCommand` starts Vite
at `http://localhost:1420`, and `beforeBuildCommand` runs `npm run
build:native`. The production CSP permits only same-origin scripts and
connections (plus Tauri IPC), inline styles, data/blob images, blob media,
same-origin workers, and disallows objects and frames. The development CSP
additionally permits the Vite WebSocket at `localhost:1420` and
`127.0.0.1:1420`. Base config sets the frontend distribution to `../dist`,
uses HTTPS scheme for the desktop main window, and selects icon files from
`src-tauri/icons/`.

Android's `variables.gradle` pins its support-library constants:
Activity 1.13.0, AppCompat 1.8.0, CoordinatorLayout 1.3.0, Core 1.19.1,
Fragment 1.9.1, Core SplashScreen 1.2.0, WebKit 1.17.1, Window 1.5.1,
JUnit 4.13.2, AndroidX JUnit 1.3.0, Espresso 3.7.0, and Cordova Android
15.1.0. Gradle release builds enable minification with the optimized Android
ProGuard defaults plus `android/app/proguard-rules.pro`.

`src-tauri/target`, Android Gradle build output, `dist/`, signing material and
Android local SDK paths are generated or machine-specific and ignored. `android`
contains checked-in generated Capacitor project scaffolding and launcher assets;
`android/app/src/main/assets/public` is generated web output, not the source
frontend. Rebuild/synchronize it from `dist/` rather than editing copied web
assets as source.

The package manifest declares TypeScript `~7.0.2`, Vite `^8.4.0`, Tauri CLI
`2.13.0`, and Capacitor packages `9.2.0`; consult `package.json` and
`package-lock.json` for the remaining JavaScript package constraints and exact
resolved npm versions.

## Native platform settings

| Platform | Source-configured details |
| --- | --- |
| Windows | Workflow runner `windows-latest`, Rust stable target `x86_64-pc-windows-msvc`; Tauri bundles MSI and NSIS. WebView2 uses `downloadBootstrapper` with silent install. Signing uses Authenticode SHA-256, RFC 3161 timestamp, and signature verification when configured. |
| macOS | Matrix: `macos-15` / `aarch64-apple-darwin` and `macos-15-intel` / `x86_64-apple-darwin`; Tauri minimum macOS 13.3; app and DMG bundles. Signing path uses Developer ID identity, temporary keychain, notarization submission, ticket stapling and validation. |
| Linux | Runner `ubuntu-22.04`; appimage/deb; dependencies installed by workflow: `libwebkit2gtk-4.1-dev`, `build-essential`, `curl`, `wget`, `file`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `libxdo-dev`, `libssl-dev`, `patchelf`, `libfuse2`. Rust stable. |
| Android | Runner `ubuntu-24.04`; Temurin Java 21; Android platform 37 (sdkmanager package `platforms;android-37.0`) and build-tools 37.0.0; Gradle wrapper 9.8.2; Android Gradle Plugin 9.4.1; min SDK 26, compile/target 37; universal ABI set `arm64-v8a`, `armeabi-v7a`, `x86_64`, `x86`. |

The Tauri Rust manifest uses edition 2021, exact Tauri 2.13.0 and tauri-build
2.8.0 versions, GTK crate 0.19.0 and webkit2gtk crate 3.0.0 with feature
`v2_40` on Linux. Actions install Rust `stable` (not a pinned Rust compiler
version), so do not document a fixed compiler release. No `src-tauri/Cargo.lock`
is checked in; transitive Rust dependencies are not lockfile-frozen.

The Android release APK workflow validates the generated APK with
`apksigner verify --verbose`; its unsigned-secret fallback is not unsigned at
the Android package format level—it is signed with the default debug key.
Release signing is enabled only with all four keystore inputs. Android `versionCode`
is read from package metadata, separately from the semantic `versionName`.

## Camera and native permission boundaries

* **Linux Tauri:** `src-tauri/src/camera.rs` accepts only `tauri://localhost`
  with no port or user info; only video-camera requests are eligible. It denies
  audio, display capture, other origins and non-media permissions, then asks
  through an Allow/Deny dialog and verifies that the page origin has not changed
  before allowing. The `tauri` custom scheme is treated as secure by Wry.
  Camera device access and GStreamer components remain host dependencies.
* **macOS Tauri:** `main.rs` returns the system default for a camera request in
  the `main` window and denies other permission kinds. There is no request
  origin check in that callback. The camera usage description and entitlement
  are in the plist files. This is not a general origin-based browser permission
  policy; WKWebView behavior still requires device validation.
* **Windows Tauri:** the main window config enables the HTTPS scheme. There is
  no custom app-level permission callback here. WebView2 behavior and permission
  prompts must be validated in the installed app; no broader permission policy
  is implied by the web implementation.
* **Android Capacitor:** the origin is `https://localhost`, cleartext and mixed
  content are disabled, and debugging is off. The manifest declares camera
  permission and optional camera hardware; capture requests camera access when
  selected. No microphone or broad storage permission is declared. Capacitor
  connects trusted-origin WebView capture to Android runtime camera permission.

Permission denial, unavailable cameras, or recognition failure must leave manual
cube entry usable. No platform's camera behavior is claimed tested by this
configuration reference.

## GitHub Actions

### Workflows, runners, and retention

The seven workflow definitions are `.github/workflows/ci.yml`,
`deploy-pages.yml`, `release-windows.yml`, `release-macos.yml`,
`release-linux.yml`, `release-android.yml`, and `release-all.yml`.
Actions use pinned commit SHAs in `uses:` entries with human-readable version
comments. Node is installed from `.node-version`; Rust uses the floating
`stable` toolchain. CI uses Ubuntu 24.04; Pages and release orchestration use
Ubuntu 24.04; platform build runners are listed above. CI build artifacts live
7 days, while each platform workflow's release artifacts live 14 days.

`ci.yml` runs for any branch push, pull request, manual dispatch, and reusable
call. It checks out `source_ref` when supplied, runs `npm ci`, release metadata
check, lint, tests with two workers and a 30-second test timeout, and builds
with `base_path`. Its inputs are:

| CI input | Default | Meaning |
| --- | --- | --- |
| `source_ref` | empty | Optional source ref to check out. |
| `base_path` | `/` | Vite base path; workflow callers supply `./` for native/release asset bundles or Pages' configured path plus `/`. |
| `artifact_name` | `web-dist` | Name for uploaded `dist/` artifact. |

Pages is triggered by branch pushes and manual dispatch, but the configure job
has the condition `github.ref_name == github.event.repository.default_branch`.
It gets the Pages base path from `actions/configure-pages`, calls CI with the
base plus `/`, uploads the generated artifact, and deploys in `github-pages`.
Set Pages source to GitHub Actions. Its deploy job has `pages: write` and
`id-token: write`; configure uses `pages: read`.

Each individual native workflow can be manually dispatched or called by
release-all. Its optional call inputs are `source_ref` (defaults to empty,
which selects the current `github.ref`) and `web_artifact` (defaults empty).
Without `web_artifact`, it calls CI at `source_ref` and creates its own
relative-base web artifact. With one supplied, it consumes that named artifact
and avoids rebuilding the frontend. The Windows, macOS, and Android workflows
expose a `signed` reusable output. Windows, macOS, and Android jobs use the
`native-release` environment; Linux has no signing environment. Platform
artifact names are `release-windows-x64`,
`release-macos-arm64`, `release-macos-x64`, `release-linux-x64`, and
`release-android`.

`release-all.yml` triggers on tags matching `v*.*.*`, or manual dispatch with a
required `tag` string naming an existing tag. It validates metadata/tag
alignment, freezes the resolved commit SHA, runs CI with `base_path: './'`
under artifact name `web-release`, and gives that artifact and frozen SHA to
all four platform workflows. The publisher waits for validation, CI and all
platform jobs. The reusable workflow calls explicitly forward platform signing
secrets. The final job uses the `release` environment and `contents: write`;
other build jobs need only `contents: read`.

### Environments, secrets, and variables

Create these GitHub Actions environments and apply appropriate review/deploy
protections:

| Environment | Used for | Protection/permissions |
| --- | --- | --- |
| `native-release` | Windows, macOS, and Android build jobs | Hold platform signing secrets here if using environment-scoped values; add required reviewers as appropriate. These jobs retain read-only repository permissions. |
| `release` | Final release publication | Protect publication with reviewers/rules as appropriate; publish job receives `contents: write`. |
| `github-pages` | Pages deploy job | Configure deployment branch/rules; receives `pages: write` and `id-token: write`. |

Configure **only the names below**, never example or real credential values in
source files. Release-all passes these secrets to reusable platform workflows;
the Windows, macOS, and Android jobs read their respective values from
`native-release`.

| Kind | Exact name | Required together / use |
| --- | --- | --- |
| Secret | `WINDOWS_CERTIFICATE` | Base64-encoded PFX; pair with `WINDOWS_CERTIFICATE_PASSWORD`. |
| Secret | `WINDOWS_CERTIFICATE_PASSWORD` | Password for the PFX. |
| Variable | `WINDOWS_TIMESTAMP_URL` | RFC 3161 timestamp service URL; required when Windows signing is configured. Set as a repository variable or in `native-release` so the Windows job can read it through `vars`. |
| Secret | `APPLE_CERTIFICATE` | Base64-encoded P12; all six Apple secrets must be present for signing/notarization. |
| Secret | `APPLE_CERTIFICATE_PASSWORD` | P12 export password. |
| Secret | `APPLE_SIGNING_IDENTITY` | Developer ID Application signing identity. |
| Secret | `APPLE_ID` | Apple account identifier for notarization. |
| Secret | `APPLE_PASSWORD` | App-specific Apple notarization password. |
| Secret | `APPLE_TEAM_ID` | Apple Developer team identifier. |
| Secret | `ANDROID_KEYSTORE_BASE64` | Base64-encoded release keystore; pair with the other three Android signing secrets. |
| Secret | `ANDROID_KEYSTORE_PASSWORD` | Keystore password. |
| Secret | `ANDROID_KEY_ALIAS` | Signing key alias. |
| Secret | `ANDROID_KEY_PASSWORD` | Signing key password. |

Windows signing requires both Windows secrets and the timestamp variable.
macOS signing/notarization requires all six Apple secrets. Android release APK
signing requires all four Android secrets. Each workflow rejects a partial set.
With no secrets, Windows is unsigned, macOS is ad-hoc-signed/unnotarized, and
Android is debug-signed; these are testing builds, not production trust
profiles. Linux has no signing setup in these workflows. Never use a build
with test signing as though it had production signing.

GitHub provides `GITHUB_TOKEN` to the publisher; it is not a repository secret
that should be copied manually. The workflow makes it available as `GH_TOKEN`
for `gh`. No signing keys/password values belong in this documentation.

### Release script behavior and MSI constraints

`npm run release:check` validates stable semantic version format, package/Cargo
version equality, Android `androidVersionCode` bounds, and (when
`RELEASE_TAG` is set) `v${package.version}` tag equality. `npm run
release:prepare -- VERSION` advances package version/lockfile and Cargo version,
increments Android's independent version code, and does not commit or tag.
Version components must satisfy MSI's limits: major/minor ≤255, patch ≤65535.
Android version code must be a positive integer ≤2,100,000,000 and increase on
each release; it is not derived from semantic version components.

The release publisher script runs only after downloads are present. It checks
the remote tag points to the frozen commit; requires exactly one of each of ten
expected filename patterns (including variant-specific signing labels); checks
Windows and macOS package signing labels are consistent within each platform;
computes SHA-256 for each downloaded file; renders `.github/release-notes.md`;
and requests GitHub-generated notes. It creates a draft or updates an eligible
draft, uploads files/checksums with `--clobber`, then publishes the draft. It
does not overwrite a published release. A failed attempt can leave a draft;
retry requires any pre-existing draft assets to have expected names. Remove
unexpectedly named old assets before retrying with a different signing
profile. Protect version tags from unauthorized movement/deletion so the
frozen-SHA check remains meaningful.

## Release output names

The release checker expects ten built assets. `{version}` is package version;
`{signing}` varies according to configured credentials.

| Platform | Required asset patterns |
| --- | --- |
| Windows x64 | `CubeCraft_{version}_windows_x64_{signed\|unsigned}.msi`; `CubeCraft_{version}_windows_x64_{signed\|unsigned}_setup.exe` |
| macOS arm64 | `CubeCraft_{version}_macos_arm64_{signed\|unsigned}.app.tar.gz`; `CubeCraft_{version}_macos_arm64_{signed\|unsigned}.dmg` |
| macOS x64 | `CubeCraft_{version}_macos_x64_{signed\|unsigned}.app.tar.gz`; `CubeCraft_{version}_macos_x64_{signed\|unsigned}.dmg` |
| Linux x64 | `CubeCraft_{version}_linux_x64.AppImage`; `CubeCraft_{version}_linux_amd64.deb` |
| Android universal | `CubeCraft_{version}_android_universal_{signed\|debug}.apk` |
| Web | `CubeCraft_{version}_web.zip` |

The publisher adds `SHA256SUMS.txt`; it is not counted among the ten
build-time downloads.

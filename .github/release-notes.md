# CubeCraft {{VERSION}}

One React codebase powers GitHub Pages, Tauri desktop applications and the Capacitor Android app.
Features include guided cube lessons and technique demos, accessible cube representations,
manual/camera state entry, multilingual/RTL interfaces and target-aware solver comparisons.
GitHub-generated change notes follow this release summary.

## Downloads and signing

- Windows x64: MSI and NSIS installers. {{WINDOWS_SIGNING}}
- macOS Apple Silicon and Intel: DMG and `.app.tar.gz` (extract to obtain the application).
  {{MACOS_SIGNING}}
- Linux x64: AppImage and Debian package. AppImages need executable permission and may need FUSE.
- Android: universal APK for ARM64, ARMv7, x86 and x86_64. {{ANDROID_SIGNING}}
- Web: portable static-site ZIP; serve it over HTTP/HTTPS instead of opening it as a local file.
- `SHA256SUMS.txt` contains integrity checksums for all downloads.

## Known limitations

- Native camera availability depends on WebView/OS support and explicit user permission.
  Capture can fail or misidentify colours; manual correction/input remains available.
  Consult the README for platform-specific camera limitations.
- Guaranteed-shortest searches can use substantial memory and take an extremely long time;
  lower-memory phones or WebViews may terminate them. Cancellation is available.
- Linux binaries are built on Ubuntu 22.04 and require compatible glibc/WebKitGTK libraries.
- Signing does not guarantee Windows SmartScreen reputation; unsigned/ad-hoc packages
  are testing distributions, not unrestricted production releases.
- The original icon is 64 pixels; larger platform icons are upscaled.
- The existing cubejs dependency brings legacy npm transitive dependency advisories.
  Review dependency auditing before treating these builds as security-approved production releases.

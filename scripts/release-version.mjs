export function validateVersion(version) {
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error('The release version must be MAJOR.MINOR.PATCH, without leading zeroes or prerelease suffixes')
  }
  const parts = version.split('.').map(Number)
  if (!parts.every(Number.isSafeInteger)) throw new Error('Release version components must be safe integers')
  if (parts[0] > 255 || parts[1] > 255 || parts[2] > 65535) {
    throw new Error('MSI versions require major/minor <= 255 and patch <= 65535')
  }
  return parts
}

export function validateReleaseMetadata(metadata, cargoVersion, tag) {
  validateVersion(metadata.version)
  if (!Number.isInteger(metadata.androidVersionCode) || metadata.androidVersionCode < 1 || metadata.androidVersionCode > 2100000000) {
    throw new Error('androidVersionCode must be an integer between 1 and 2100000000')
  }
  if (cargoVersion !== metadata.version) throw new Error('Cargo.toml and package.json versions must match')
  if (tag !== undefined && tag !== `v${metadata.version}`) throw new Error(`Release tag must be v${metadata.version}`)
}

export function isNewerVersion(next, current) {
  const nextParts = validateVersion(next)
  const currentParts = validateVersion(current)
  for (let index = 0; index < 3; index++) {
    if (nextParts[index] !== currentParts[index]) return nextParts[index] > currentParts[index]
  }
  return false
}

export function validateReleaseAssets(files, releaseVersion) {
  validateVersion(releaseVersion)
  const prefix = `CubeCraft_${releaseVersion.replaceAll('.', '\\.')}_`
  const expected = [
    'windows_x64_(signed|unsigned)\\.msi',
    'windows_x64_(signed|unsigned)_setup\\.exe',
    'macos_arm64_(signed|unsigned)\\.app\\.tar\\.gz',
    'macos_arm64_(signed|unsigned)\\.dmg',
    'macos_x64_(signed|unsigned)\\.app\\.tar\\.gz',
    'macos_x64_(signed|unsigned)\\.dmg',
    'linux_x64\\.AppImage',
    'linux_amd64\\.deb',
    'android_universal_(signed|debug)\\.apk',
    'web\\.zip',
  ]
  if (files.length !== expected.length || expected.some((pattern) => files.filter((file) => new RegExp(`^${prefix}${pattern}$`).test(file)).length !== 1)) {
    throw new Error('Expected all ten version-matched web and native release files; nothing was published')
  }
  const signing = {}
  for (const platform of ['windows', 'macos']) {
    const platformFiles = files.filter((file) => file.includes(`_${platform}_`))
    const signed = platformFiles.every((file) => file.includes('_signed'))
    if (!signed && !platformFiles.every((file) => file.includes('_unsigned'))) {
      throw new Error(`All ${platform} packages must use the same signing profile`)
    }
    signing[platform] = signed
  }
  signing.android = files.some((file) => file.endsWith('_android_universal_signed.apk'))
  return signing
}

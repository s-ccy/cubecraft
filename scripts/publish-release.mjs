import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateReleaseAssets, validateReleaseMetadata } from './release-version.mjs'

const metadata = JSON.parse(readFileSync('package.json', 'utf8'))
const cargoVersion = readFileSync('src-tauri/Cargo.toml', 'utf8').match(/^version\s*=\s*"([^"]+)"\s*$/m)?.[1]
const tag = process.env.RELEASE_TAG
const repository = process.env.GH_REPO
const revision = process.env.RELEASE_SHA
if (!tag || !repository || !/^[\w.-]+\/[\w.-]+$/.test(repository) || !/^[a-f0-9]{40}$/.test(revision ?? '')) {
  throw new Error('RELEASE_TAG, GH_REPO and RELEASE_SHA are required')
}
validateReleaseMetadata(metadata, cargoVersion, tag)

function gh(args) {
  const result = spawnSync('gh', args, { encoding: 'utf8' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr || 'GitHub CLI failed')
  return result.stdout
}

let object = JSON.parse(gh(['api', `repos/${repository}/git/ref/tags/${tag}`])).object
for (let depth = 0; object.type === 'tag' && depth < 8; depth++) {
  object = JSON.parse(gh(['api', `repos/${repository}/git/tags/${object.sha}`])).object
}
if (object.type !== 'commit' || object.sha !== revision) throw new Error('The release tag no longer points to the validated source revision')

const directory = 'release-files'
const files = readdirSync(directory, { withFileTypes: true }).filter((file) => file.isFile()).map((file) => file.name).sort()
const signing = validateReleaseAssets(files, metadata.version)

const checksumName = 'SHA256SUMS.txt'
writeFileSync(join(directory, checksumName), files.map((file) => {
  const hash = createHash('sha256').update(readFileSync(join(directory, file))).digest('hex')
  return `${hash}  ${file}`
}).join('\n') + '\n')

const notes = readFileSync('.github/release-notes.md', 'utf8')
  .replaceAll('{{VERSION}}', metadata.version)
  .replaceAll('{{WINDOWS_SIGNING}}', signing.windows ? 'Authenticode signed and timestamped.' : 'Unsigned testing installers; Windows may block them.')
  .replaceAll('{{MACOS_SIGNING}}', signing.macos ? 'Developer ID signed and notarized applications and disk images.' : 'Ad-hoc signed testing packages; not notarized or ready for unrestricted distribution.')
  .replaceAll('{{ANDROID_SIGNING}}', signing.android ? 'Signed with the configured production keystore.' : 'Debug-signed APK for testing only; not suitable for Play Store distribution.')
const generatedNotes = JSON.parse(gh(['api', `repos/${repository}/releases/generate-notes`, '--method', 'POST', '-f', `tag_name=${tag}`])).body
if (typeof generatedNotes !== 'string') throw new Error('GitHub did not return generated release notes')
const notesPath = 'release-notes.generated.md'
writeFileSync(notesPath, notes + '\n\n' + generatedNotes)

const existing = spawnSync('gh', ['api', `repos/${repository}/releases/tags/${tag}`], { encoding: 'utf8' })
if (existing.error) throw existing.error
if (existing.status === 0) {
  const release = JSON.parse(existing.stdout)
  if (!release.draft) throw new Error('Published releases are immutable; create a new version instead')
  const ownedNames = new Set([...files, checksumName])
  if (release.assets.some((asset) => !ownedNames.has(asset.name))) {
    throw new Error('The existing draft has different assets; review and remove them before retrying')
  }
  gh(['release', 'edit', tag, '--notes-file', notesPath])
} else if (/HTTP 404\b/.test(existing.stderr)) {
  gh(['release', 'create', tag, '--verify-tag', '--draft', '--title', `CubeCraft ${metadata.version}`, '--notes-file', notesPath])
} else {
  throw new Error(existing.stderr || 'Cannot determine whether the release exists')
}
gh(['release', 'upload', tag, ...[...files, checksumName].map((file) => join(directory, file)), '--clobber'])
gh(['release', 'edit', tag, '--draft=false'])
console.log(`Published ${tag} with all ten packages and SHA-256 checksums`)

import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { isNewerVersion, validateReleaseMetadata, validateVersion } from './release-version.mjs'

const nextVersion = process.argv[2]
if (process.argv.length !== 3 || !process.env.npm_execpath) {
  throw new Error('Usage: npm run release:prepare -- MAJOR.MINOR.PATCH')
}
validateVersion(nextVersion)
const packagePath = new URL('../package.json', import.meta.url)
const cargoPath = new URL('../src-tauri/Cargo.toml', import.meta.url)
const metadata = JSON.parse(readFileSync(packagePath, 'utf8'))
const cargo = readFileSync(cargoPath, 'utf8')
const cargoVersion = cargo.match(/^version\s*=\s*"([^"]+)"\s*$/m)?.[1]
validateReleaseMetadata(metadata, cargoVersion)
if (!isNewerVersion(nextVersion, metadata.version)) throw new Error('The next version must be greater than the current version')
if (metadata.androidVersionCode === 2100000000) throw new Error('The Android version code limit has been reached')

const result = spawnSync(process.execPath, [process.env.npm_execpath, 'version', nextVersion, '--no-git-tag-version'], {
  stdio: 'inherit',
})
if (result.error) throw result.error
if (result.status !== 0) throw new Error('npm version failed; no native metadata changes were applied')

const updated = JSON.parse(readFileSync(packagePath, 'utf8'))
updated.androidVersionCode = metadata.androidVersionCode + 1
writeFileSync(packagePath, JSON.stringify(updated, null, 2) + '\n')
writeFileSync(cargoPath, cargo.replace(/^version[ \t]*=[ \t]*"[^"]+"[ \t]*$/m, `version = "${nextVersion}"`))
console.log('Updated package.json, package-lock.json and Cargo.toml. Review and commit them before creating the release tag.')

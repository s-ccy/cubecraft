import { readFileSync } from 'node:fs'
import { validateReleaseMetadata } from './release-version.mjs'

const metadata = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const cargo = readFileSync(new URL('../src-tauri/Cargo.toml', import.meta.url), 'utf8')
const cargoVersion = cargo.match(/^version\s*=\s*"([^"]+)"\s*$/m)?.[1]
const tag = process.env.RELEASE_TAG || undefined
validateReleaseMetadata(metadata, cargoVersion, tag)
console.log(`Release metadata valid: ${metadata.version}; Android version code ${metadata.androidVersionCode}`)

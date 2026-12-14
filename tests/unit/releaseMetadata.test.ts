import { describe, expect, it, vi } from 'vitest'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isNewerVersion, validateReleaseAssets, validateReleaseMetadata, validateVersion } from '../../scripts/release-version.mjs'

describe('release metadata', () => {
  it.each(['1.0', 'v1.0.0', '01.0.0', '1.0.0-rc.1', '1.0.0;echo bad'])('rejects invalid release version %s', (version) => {
    expect(() => validateVersion(version)).toThrow()
  })

  it('rejects mismatched tags, stale native versions and invalid Android version codes', () => {
    const metadata = { version: '1.2.3', androidVersionCode: 7 }
    expect(() => validateReleaseMetadata(metadata, '1.2.3', 'v1.2.3')).not.toThrow()
    expect(() => validateReleaseMetadata(metadata, '1.2.3', 'v1.2.4')).toThrow('tag')
    expect(() => validateReleaseMetadata(metadata, '1.2.2', 'v1.2.3')).toThrow('versions')
    expect(() => validateReleaseMetadata({ ...metadata, androidVersionCode: 0 }, '1.2.3')).toThrow('androidVersionCode')
  })

  it('compares versions numerically and rejects equal or older releases', () => {
    expect(isNewerVersion('1.10.0', '1.9.9')).toBe(true)
    expect(isNewerVersion('2.0.0', '1.99.99')).toBe(true)
    expect(isNewerVersion('1.2.3', '1.2.3')).toBe(false)
    expect(isNewerVersion('1.2.2', '1.2.3')).toBe(false)
  })

  it('rejects semantic versions that cannot be represented by Windows MSI', () => {
    expect(() => validateVersion('255.255.65535')).not.toThrow()
    expect(() => validateVersion('256.0.0')).toThrow('MSI')
    expect(() => validateVersion('1.256.0')).toThrow('MSI')
    expect(() => validateVersion('1.0.65536')).toThrow('MSI')
  })

  it('prepares the next release without tagging or modifying the real application', () => {
    const npm = process.env.npm_execpath
    if (!npm) throw new Error('Run release preparation tests through npm test')
    const directory = mkdtempSync(join(tmpdir(), 'cubecraft-release-test-'))
    try {
      mkdirSync(join(directory, 'scripts'))
      mkdirSync(join(directory, 'src-tauri'))
      for (const script of ['release-version.mjs', 'prepare-release.mjs']) {
        copyFileSync(join(process.cwd(), 'scripts', script), join(directory, 'scripts', script))
      }
      const metadata = { name: 'release-fixture', version: '0.1.0', androidVersionCode: 1, scripts: { 'release:prepare': 'node scripts/prepare-release.mjs' } }
      writeFileSync(join(directory, 'package.json'), JSON.stringify(metadata))
      writeFileSync(join(directory, 'package-lock.json'), JSON.stringify({
        name: metadata.name, version: metadata.version, lockfileVersion: 3,
        packages: { '': { name: metadata.name, version: metadata.version } },
      }))
      writeFileSync(join(directory, 'src-tauri', 'Cargo.toml'), '[package]\nname = "cubecraft"\nversion = "0.1.0"\n\n[dependencies]\n')
      const result = spawnSync(process.execPath, [npm, 'run', 'release:prepare', '--', '0.2.0'], {
        cwd: directory, encoding: 'utf8', timeout: 25000,
      })
      if (result.error) throw result.error
      expect(result.status, result.stderr).toBe(0)
      expect(JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))).toMatchObject({ version: '0.2.0', androidVersionCode: 2 })
      const lock = JSON.parse(readFileSync(join(directory, 'package-lock.json'), 'utf8'))
      expect(lock.version).toBe('0.2.0')
      expect(lock.packages[''].version).toBe('0.2.0')
      expect(readFileSync(join(directory, 'src-tauri', 'Cargo.toml'), 'utf8')).toContain('version = "0.2.0"\n\n[dependencies]')
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  }, 30000)
})

describe('complete release artifacts', () => {
  const suffixes = [
    'windows_x64_unsigned.msi', 'windows_x64_unsigned_setup.exe',
    'macos_arm64_unsigned.app.tar.gz', 'macos_arm64_unsigned.dmg',
    'macos_x64_unsigned.app.tar.gz', 'macos_x64_unsigned.dmg',
    'linux_x64.AppImage', 'linux_amd64.deb', 'android_universal_debug.apk', 'web.zip',
  ]
  const files = suffixes.map((suffix) => `CubeCraft_1.2.3_${suffix}`)

  it('identifies test versus production signing from verified artifact names', () => {
    expect(validateReleaseAssets(files, '1.2.3')).toEqual({ windows: false, macos: false, android: false })
    const signed = files.map((file) => file.replace('_unsigned', '_signed').replace('_debug.apk', '_signed.apk'))
    expect(validateReleaseAssets(signed, '1.2.3')).toEqual({ windows: true, macos: true, android: true })
  })

  it('rejects missing, duplicated or wrong-version downloads before publishing', () => {
    expect(() => validateReleaseAssets(files.slice(1), '1.2.3')).toThrow('all ten')
    expect(() => validateReleaseAssets([...files.slice(1), files[1]], '1.2.3')).toThrow('all ten')
    expect(() => validateReleaseAssets(files, '1.2.4')).toThrow('version-matched')
  })

  it.each(['windows', 'macos'])('rejects mixed %s signing profiles', (platform) => {
    const mixed = [...files]
    const index = mixed.findIndex((file) => file.includes(`_${platform}_`))
    mixed[index] = mixed[index].replace('_unsigned', '_signed')
    expect(() => validateReleaseAssets(mixed, '1.2.3')).toThrow('same signing profile')
  })

  async function simulatePublisher(status: number, draft = false) {
    const revision = 'a'.repeat(40)
    vi.resetModules()
    vi.stubEnv('RELEASE_TAG', 'v1.2.3')
    vi.stubEnv('RELEASE_SHA', revision)
    vi.stubEnv('GH_REPO', 'example/cubecraft')
    const commands = vi.fn((command: string, args: string[]) => {
      if (command !== 'gh') throw new Error('Only the mocked GitHub CLI may run')
      let stdout = ''
      if (args[1]?.includes('/git/ref/tags/')) stdout = JSON.stringify({ object: { type: 'commit', sha: revision } })
      if (args[1]?.endsWith('/generate-notes')) stdout = JSON.stringify({ body: 'Verified change notes' })
      if (args[1]?.includes('/releases/tags/')) {
        return {
          status,
          stdout: status === 0 ? JSON.stringify({ draft, assets: [] }) : '',
          stderr: status === 0 ? '' : `GitHub request failed (HTTP ${status})`,
        }
      }
      return { status: 0, stdout, stderr: '' }
    })
    vi.doMock('node:child_process', () => ({ spawnSync: commands }))
    vi.doMock('node:fs', () => ({
      readdirSync: () => files.map((name) => ({ name, isFile: () => true })),
      readFileSync: (file: string) => {
        if (file === 'package.json') return JSON.stringify({ version: '1.2.3', androidVersionCode: 7 })
        if (file === 'src-tauri/Cargo.toml') return 'version = "1.2.3"'
        if (file === '.github/release-notes.md') return 'Version {{VERSION}}'
        return Buffer.from(file)
      },
      writeFileSync: vi.fn(),
    }))
    try {
      return { commands, result: await import('../../scripts/publish-release.mjs') }
    } finally {
      vi.doUnmock('node:child_process')
      vi.doUnmock('node:fs')
      vi.unstubAllEnvs()
    }
  }

  it('keeps a new release in draft until all downloads and checksums are uploaded', async () => {
    const { commands } = await simulatePublisher(404)
    const writes = commands.mock.calls.map(([, args]) => args).filter((args) => args[0] === 'release')
    expect(writes.map((args) => args[1])).toEqual(['create', 'upload', 'edit'])
    expect(writes[0]).toContain('--draft')
    expect(writes[0]).toContain('--verify-tag')
    expect(writes[1].filter((arg) => arg.startsWith('release-files'))).toHaveLength(11)
    expect(writes[2]).toContain('--draft=false')
  })

  it('retries an existing draft without creating another release', async () => {
    const { commands } = await simulatePublisher(0, true)
    const writes = commands.mock.calls.map(([, args]) => args).filter((args) => args[0] === 'release')
    expect(writes.map((args) => args[1])).toEqual(['edit', 'upload', 'edit'])
  })

  it('does not treat authorization failures as a missing release', async () => {
    await expect(simulatePublisher(403)).rejects.toThrow('HTTP 403')
  })

  it('refuses to overwrite an already published release', async () => {
    await expect(simulatePublisher(0)).rejects.toThrow('immutable')
  })
})

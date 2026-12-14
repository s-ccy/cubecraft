import { spawnSync } from 'node:child_process'

if (!process.env.npm_execpath) throw new Error('Run this script with npm run build:native')

const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_BASE_PATH: './' },
})
if (result.error) throw result.error
if (result.signal || result.status === null) throw new Error(`Native web build was interrupted: ${result.signal}`)
process.exitCode = result.status

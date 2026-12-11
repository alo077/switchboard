#!/usr/bin/env node
'use strict'

const { spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const { createRequire } = require('node:module')
const os = require('node:os')
const path = require('node:path')
const pkg = require('../package.json')
const {
  ensureShortcutsInstalled,
  installShortcuts,
  uninstallShortcuts
} = require('./desktopIntegration.cjs')

const args = process.argv.slice(2)
const CONTROL_FLAGS = new Set(['--install-shortcut', '--uninstall-shortcut', '--no-shortcut'])
const forwardArgs = args.filter((a) => !CONTROL_FLAGS.has(a))

if (args.includes('--version') || args.includes('-v')) {
  console.log(`switchboard v${pkg.version}`)
  process.exit(0)
}

if (args.includes('--help') || args.includes('-h')) {
  console.log(`Switchboard v${pkg.version} — Intelligent AI Subscription & Free-Tier Router

Usage:
  switchboard [options]

Options:
  -v, --version          Show Switchboard version
  -h, --help             Show this help message
  --install-shortcut     Create Windows Start Menu/Desktop or Linux .desktop app shortcuts
  --uninstall-shortcut   Remove Switchboard desktop/application shortcuts
  --no-shortcut          Skip automatic desktop shortcut setup on launch
  --smoke-test           Run headless verification suite and exit

Any additional Electron/Chromium flags are forwarded automatically.`)
  process.exit(0)
}

function getElectronPlatformPath() {
  const platform = process.env.npm_config_platform || os.platform()
  switch (platform) {
    case 'mas':
    case 'darwin':
      return 'Electron.app/Contents/MacOS/Electron'
    case 'freebsd':
    case 'openbsd':
    case 'linux':
      return 'electron'
    case 'win32':
      return 'electron.exe'
    default:
      throw new Error(`Electron builds are not available on platform: ${platform}`)
  }
}

function tryRequireElectron() {
  try {
    delete require.cache[require.resolve('electron')]
  } catch {
    // ignore if not cached yet
  }
  try {
    const resolved = require('electron')
    if (typeof resolved === 'string' && fs.existsSync(resolved)) {
      return resolved
    }
  } catch {
    // not installed yet
  }
  return null
}

function extractArchive(zipPath, distDir) {
  fs.rmSync(distDir, { recursive: true, force: true })
  fs.mkdirSync(distDir, { recursive: true })

  if (process.platform === 'win32') {
    const tarRes = spawnSync('tar', ['-xf', zipPath, '-C', distDir], { stdio: 'inherit' })
    if (tarRes.status === 0) return

    const psRes = spawnSync(
      'powershell',
      ['-NoProfile', '-Command', 'Expand-Archive', '-Force', '-LiteralPath', zipPath, '-DestinationPath', distDir],
      { stdio: 'inherit' }
    )
    if (psRes.status === 0) return
    throw new Error('Failed to extract Electron archive with tar or Expand-Archive.')
  }

  const unzipRes = spawnSync('unzip', ['-q', '-o', zipPath, '-d', distDir], { stdio: 'inherit' })
  if (unzipRes.status === 0) return

  const tarRes = spawnSync('tar', ['-xf', zipPath, '-C', distDir], { stdio: 'inherit' })
  if (tarRes.status === 0) return
  throw new Error('Failed to extract Electron archive with unzip or tar.')
}

async function resolveElectronBinary(env) {
  const existing = tryRequireElectron()
  if (existing) return existing

  let electronPkgDir
  try {
    electronPkgDir = path.dirname(require.resolve('electron/package.json'))
  } catch (err) {
    console.error('Switchboard could not locate the electron package:', err.message)
    process.exit(1)
  }

  const installScript = path.join(electronPkgDir, 'install.js')
  if (!fs.existsSync(installScript)) {
    console.error(`Electron installer script not found at ${installScript}`)
    process.exit(1)
  }

  console.error('Setting up Electron runtime for Switchboard (first run only)...')
  spawnSync(process.execPath, [installScript], {
    stdio: 'inherit',
    env
  })

  const afterStandard = tryRequireElectron()
  if (afterStandard) return afterStandard

  // Node 26+ breaks extract-zip/yauzl inside electron/install.js; extract via @electron/get + system extractor
  const electronPkg = require(path.join(electronPkgDir, 'package.json'))
  const checksumsPath = path.join(electronPkgDir, 'checksums.json')
  const checksums = fs.existsSync(checksumsPath) ? require(checksumsPath) : undefined
  const electronRequire = createRequire(installScript)
  const { downloadArtifact } = electronRequire('@electron/get')

  const platform = process.env.npm_config_platform || process.platform
  const arch = process.env.npm_config_arch || process.arch
  const platformPath = getElectronPlatformPath()

  const zipPath = await downloadArtifact({
    version: electronPkg.version,
    artifactName: 'electron',
    checksums,
    platform,
    arch
  })

  const distDir = path.join(electronPkgDir, 'dist')
  extractArchive(zipPath, distDir)

  const srcTypeDefs = path.join(distDir, 'electron.d.ts')
  const targetTypeDefs = path.join(electronPkgDir, 'electron.d.ts')
  if (fs.existsSync(srcTypeDefs)) {
    fs.renameSync(srcTypeDefs, targetTypeDefs)
  }

  fs.writeFileSync(path.join(electronPkgDir, 'path.txt'), platformPath, 'utf-8')

  const afterFallback = tryRequireElectron()
  if (!afterFallback) {
    throw new Error('Electron runtime binary could not be verified after extraction.')
  }
  return afterFallback
}

async function main() {
  const appRoot = path.resolve(__dirname, '..')

  if (args.includes('--uninstall-shortcut')) {
    const { removed } = uninstallShortcuts(appRoot)
    if (removed.length > 0) {
      console.log('Removed Switchboard shortcuts:\n' + removed.join('\n'))
    } else {
      console.log('No Switchboard shortcuts found to remove.')
    }
    process.exit(0)
  }

  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE

  const electronPath = await resolveElectronBinary(env)

  if (args.includes('--install-shortcut')) {
    const res = installShortcuts({ electronPath, appRoot })
    if (res.installed && res.paths.length > 0) {
      console.log('Installed Switchboard app shortcuts:\n' + res.paths.join('\n'))
    } else {
      console.log('Desktop shortcuts are supported on Windows and Linux.')
    }
    process.exit(0)
  }

  if (!args.includes('--smoke-test') && !args.includes('--no-shortcut')) {
    try {
      ensureShortcutsInstalled({ electronPath, appRoot })
    } catch {
      // Never block app startup if shortcut creation fails
    }
  }

  const child = spawn(electronPath, [appRoot, ...forwardArgs], {
    stdio: 'inherit',
    env
  })

  const forwardSignal = (signal) => {
    if (!child.killed) {
      try {
        child.kill(signal)
      } catch {
        // ignore if child already exited
      }
    }
  }

  process.on('SIGINT', () => forwardSignal('SIGINT'))
  process.on('SIGTERM', () => forwardSignal('SIGTERM'))

  child.on('error', (err) => {
    console.error('Failed to launch Switchboard:', err.message)
    process.exit(1)
  })

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal)
      return
    }
    process.exit(code ?? 0)
  })
}

main().catch((err) => {
  console.error('Failed to start Switchboard:', err instanceof Error ? err.message : err)
  process.exit(1)
})

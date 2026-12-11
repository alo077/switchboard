#!/usr/bin/env node
'use strict'

const { spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const pkg = require('../package.json')

const args = process.argv.slice(2)

if (args.includes('--version') || args.includes('-v')) {
  console.log(`switchboard v${pkg.version}`)
  process.exit(0)
}

if (args.includes('--help') || args.includes('-h')) {
  console.log(`Switchboard v${pkg.version} — Intelligent AI Subscription & Free-Tier Router

Usage:
  switchboard [options]

Options:
  -v, --version      Show Switchboard version
  -h, --help         Show this help message
  --smoke-test       Run headless verification suite and exit

Any additional Electron/Chromium flags are forwarded automatically.`)
  process.exit(0)
}

function resolveElectronBinary(env) {
  try {
    const resolved = require('electron')
    if (typeof resolved === 'string' && fs.existsSync(resolved)) {
      return resolved
    }
  } catch {
    // Electron binary has not been downloaded yet (e.g., npm skipped postinstall).
  }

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
  const setup = spawnSync(process.execPath, [installScript], {
    stdio: 'inherit',
    env
  })
  if (setup.status !== 0) {
    console.error('Failed to download Electron runtime for Switchboard.')
    process.exit(setup.status ?? 1)
  }

  try {
    delete require.cache[require.resolve('electron')]
  } catch {
    // ignore cache clear error
  }
  return require('electron')
}

const appRoot = path.resolve(__dirname, '..')
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE

const electronPath = resolveElectronBinary(env)

const child = spawn(electronPath, [appRoot, ...args], {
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

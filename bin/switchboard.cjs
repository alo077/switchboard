#!/usr/bin/env node
'use strict'

const { spawn } = require('node:child_process')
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

const electronPath = require('electron')
const appRoot = path.resolve(__dirname, '..')

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE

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

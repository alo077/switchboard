import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const {
  buildLinuxDesktopEntry,
  isEphemeralInstallPath
} = require('../bin/desktopIntegration.cjs') as {
  buildLinuxDesktopEntry: (opts: {
    electronPath: string
    appRoot: string
    iconName?: string
  }) => string
  isEphemeralInstallPath: (appRoot: string) => boolean
}

describe('Desktop app integration & icons', () => {
  it('provides valid SVG, PNG, and ICO app icons in assets/', () => {
    const assetsDir = join(process.cwd(), 'assets')
    const svg = readFileSync(join(assetsDir, 'icon.svg'), 'utf-8')
    const png = readFileSync(join(assetsDir, 'icon.png'))
    const ico = readFileSync(join(assetsDir, 'icon.ico'))

    expect(svg).toContain('<svg')
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    expect(ico.subarray(0, 6)).toEqual(Buffer.from([0, 0, 1, 0, 1, 0]))
    expect(png.length).toBeGreaterThan(500)
    expect(ico.length).toBeGreaterThan(500)
  })

  it('detects ephemeral npx/temp/smoke install paths while allowing permanent installs', () => {
    expect(isEphemeralInstallPath('C:\\Users\\alice\\AppData\\Local\\npm-cache\\_npx\\123\\node_modules\\switchboard')).toBe(true)
    expect(isEphemeralInstallPath('/tmp/swb-test/node_modules/switchboard')).toBe(true)
    expect(isEphemeralInstallPath('C:\\Users\\alice\\AppData\\Local\\Temp\\swb-tarball-verify')).toBe(true)
    expect(isEphemeralInstallPath('C:\\Users\\alice\\smoke-dir\\switchboard')).toBe(true)

    expect(isEphemeralInstallPath('C:\\Users\\alice\\AppData\\Roaming\\npm\\node_modules\\switchboard')).toBe(false)
    expect(isEphemeralInstallPath('/usr/local/lib/node_modules/switchboard')).toBe(false)
  })

  it('generates valid Linux .desktop entry content', () => {
    const entry = buildLinuxDesktopEntry({
      electronPath: '/usr/local/lib/node_modules/switchboard/node_modules/electron/dist/electron',
      appRoot: '/usr/local/lib/node_modules/switchboard',
      iconName: 'switchboard'
    })

    expect(entry).toContain('[Desktop Entry]')
    expect(entry).toContain('Type=Application')
    expect(entry).toContain('Name=Switchboard')
    expect(entry).toContain('Terminal=false')
    expect(entry).toContain('Icon=switchboard')
    expect(entry).toContain('StartupWMClass=switchboard')
    expect(entry).toContain(
      'Exec="/usr/local/lib/node_modules/switchboard/node_modules/electron/dist/electron" "/usr/local/lib/node_modules/switchboard" %U'
    )
  })

  it('keeps LF line endings on CLI bin scripts for Linux/macOS shebang compatibility', () => {
    const cliSrc = readFileSync(join(process.cwd(), 'bin', 'switchboard.cjs'), 'utf-8')
    const desktopSrc = readFileSync(join(process.cwd(), 'bin', 'desktopIntegration.cjs'), 'utf-8')
    expect(cliSrc.startsWith('#!/usr/bin/env node\n')).toBe(true)
    expect(desktopSrc.startsWith('#!/usr/bin/env node\n')).toBe(true)
    expect(cliSrc).not.toContain('\r')
    expect(desktopSrc).not.toContain('\r')
  })
})

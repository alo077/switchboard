#!/usr/bin/env node
'use strict'

const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const STAMP_FILENAME = '.shortcut-state.json'

function isEphemeralInstallPath(appRoot) {
  const resolved = path.resolve(appRoot || '')
  const lower = resolved.toLowerCase()
  const tmpRoot = os.tmpdir().toLowerCase()
  if (tmpRoot && lower.startsWith(tmpRoot)) {
    return true
  }
  return /(?:^|[\\/])(?:_npx|_cacache|temp|tmp)(?:[\\/]|$)|smoke/i.test(resolved)
}

function escapeDesktopArg(value) {
  return String(value).replace(/["\\`$]/g, '\\$&')
}

function buildLinuxDesktopEntry({ electronPath, appRoot, iconName = 'switchboard' }) {
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Switchboard',
    'Comment=Intelligent AI Subscription & Free-Tier Router',
    `Exec="${escapeDesktopArg(electronPath)}" "${escapeDesktopArg(appRoot)}" %U`,
    `Icon=${iconName}`,
    'Terminal=false',
    'Categories=Development;Utility;Network;',
    'StartupWMClass=switchboard',
    ''
  ].join('\n')
}

function runPowerShellEncoded(script) {
  const encoded = Buffer.from(script, 'utf16le').toString('base64')
  return spawnSync(
    'powershell',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
    { encoding: 'utf-8' }
  )
}

function psSingleQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`
}

function installWindowsShortcuts({ electronPath, appRoot }) {
  const icoPath = path.join(appRoot, 'assets', 'icon.ico')
  const iconLocation = fs.existsSync(icoPath) ? `${icoPath},0` : `${electronPath},0`

  const psScript = `
$ErrorActionPreference = 'Stop'
$WshShell = New-Object -ComObject WScript.Shell
$targets = @(
  (Join-Path ([Environment]::GetFolderPath('Programs')) 'Switchboard.lnk'),
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Switchboard.lnk')
)
foreach ($lnk in $targets) {
  $dir = Split-Path -Parent $lnk
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $sc = $WshShell.CreateShortcut($lnk)
  $sc.TargetPath = ${psSingleQuote(electronPath)}
  $sc.Arguments = ${psSingleQuote(`"${appRoot}"`)}
  $sc.WorkingDirectory = ${psSingleQuote(appRoot)}
  $sc.IconLocation = ${psSingleQuote(iconLocation)}
  $sc.Description = 'Switchboard - Intelligent AI Subscription & Free-Tier Router'
  $sc.Save()
  Write-Output $lnk
}
`
  const res = runPowerShellEncoded(psScript)
  if (res.status !== 0) {
    throw new Error(res.stderr || 'Failed to create Windows shortcuts')
  }
  const paths = (res.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  return { installed: paths.length > 0, paths }
}

function uninstallWindowsShortcuts() {
  const psScript = `
$targets = @(
  (Join-Path ([Environment]::GetFolderPath('Programs')) 'Switchboard.lnk'),
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Switchboard.lnk')
)
foreach ($lnk in $targets) {
  if (Test-Path $lnk) {
    Remove-Item -Force $lnk
    Write-Output $lnk
  }
}
`
  const res = runPowerShellEncoded(psScript)
  const removed = (res.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  return { removed }
}

function installLinuxShortcuts({ electronPath, appRoot }) {
  const home = os.homedir()
  const applicationsDir = path.join(home, '.local', 'share', 'applications')
  const iconsDir = path.join(home, '.local', 'share', 'icons', 'hicolor', '256x256', 'apps')
  const desktopDir = path.join(home, 'Desktop')

  fs.mkdirSync(applicationsDir, { recursive: true })
  fs.mkdirSync(iconsDir, { recursive: true })

  const srcIcon = path.join(appRoot, 'assets', 'icon.png')
  const installedIcon = path.join(iconsDir, 'switchboard.png')
  if (fs.existsSync(srcIcon)) {
    fs.copyFileSync(srcIcon, installedIcon)
  }

  const desktopEntry = buildLinuxDesktopEntry({
    electronPath,
    appRoot,
    iconName: fs.existsSync(installedIcon) ? 'switchboard' : 'utilities-terminal'
  })

  const createdPaths = []
  const menuEntryPath = path.join(applicationsDir, 'switchboard.desktop')
  fs.writeFileSync(menuEntryPath, desktopEntry, { encoding: 'utf-8', mode: 0o755 })
  createdPaths.push(menuEntryPath)

  if (fs.existsSync(desktopDir)) {
    const desktopEntryPath = path.join(desktopDir, 'Switchboard.desktop')
    fs.writeFileSync(desktopEntryPath, desktopEntry, { encoding: 'utf-8', mode: 0o755 })
    createdPaths.push(desktopEntryPath)
  }

  try {
    spawnSync('update-desktop-database', [applicationsDir], { stdio: 'ignore' })
  } catch {
    // optional helper
  }
  try {
    spawnSync('gtk-update-icon-cache', [path.join(home, '.local', 'share', 'icons', 'hicolor')], {
      stdio: 'ignore'
    })
  } catch {
    // optional helper
  }

  return { installed: true, paths: createdPaths }
}

function uninstallLinuxShortcuts() {
  const home = os.homedir()
  const candidates = [
    path.join(home, '.local', 'share', 'applications', 'switchboard.desktop'),
    path.join(home, 'Desktop', 'Switchboard.desktop'),
    path.join(home, '.local', 'share', 'icons', 'hicolor', '256x256', 'apps', 'switchboard.png')
  ]
  const removed = []
  for (const target of candidates) {
    if (fs.existsSync(target)) {
      fs.unlinkSync(target)
      removed.push(target)
    }
  }
  return { removed }
}

function installShortcuts({ electronPath, appRoot }) {
  if (!electronPath || !appRoot) {
    return { installed: false, paths: [] }
  }
  let result
  if (process.platform === 'win32') {
    result = installWindowsShortcuts({ electronPath, appRoot })
  } else if (process.platform === 'linux') {
    result = installLinuxShortcuts({ electronPath, appRoot })
  } else {
    return { installed: false, paths: [] }
  }

  if (result.installed) {
    try {
      fs.writeFileSync(
        path.join(appRoot, STAMP_FILENAME),
        JSON.stringify(
          {
            platform: process.platform,
            electronPath,
            appRoot,
            paths: result.paths
          },
          null,
          2
        ),
        'utf-8'
      )
    } catch {
      // ignore non-writable stamp dir
    }
  }
  return result
}

function uninstallShortcuts(appRoot) {
  let result
  if (process.platform === 'win32') {
    result = uninstallWindowsShortcuts()
  } else if (process.platform === 'linux') {
    result = uninstallLinuxShortcuts()
  } else {
    result = { removed: [] }
  }

  if (appRoot) {
    const stampPath = path.join(appRoot, STAMP_FILENAME)
    if (fs.existsSync(stampPath)) {
      try {
        fs.unlinkSync(stampPath)
      } catch {
        // ignore
      }
    }
  }
  return result
}

function ensureShortcutsInstalled({ electronPath, appRoot }) {
  if (
    process.env.CI === 'true' ||
    process.env.CI === '1' ||
    isEphemeralInstallPath(appRoot)
  ) {
    return { installed: false, paths: [], skipped: true }
  }

  const stampPath = path.join(appRoot, STAMP_FILENAME)
  try {
    if (fs.existsSync(stampPath)) {
      const stamp = JSON.parse(fs.readFileSync(stampPath, 'utf-8'))
      if (
        stamp &&
        stamp.platform === process.platform &&
        stamp.electronPath === electronPath &&
        stamp.appRoot === appRoot &&
        Array.isArray(stamp.paths) &&
        stamp.paths.length > 0 &&
        stamp.paths.every((p) => fs.existsSync(p))
      ) {
        return { installed: false, paths: stamp.paths, cached: true }
      }
    }
  } catch {
    // re-create shortcuts on invalid stamp
  }

  return installShortcuts({ electronPath, appRoot })
}

if (require.main === module) {
  const args = process.argv.slice(2)
  const appRoot = path.resolve(__dirname, '..')

  if (args.includes('--uninstall')) {
    const { removed } = uninstallShortcuts(appRoot)
    if (removed.length > 0) {
      console.log('Removed Switchboard desktop shortcuts:\n' + removed.join('\n'))
    } else {
      console.log('No Switchboard desktop shortcuts found to remove.')
    }
    process.exit(0)
  }

  const isPostinstall = args.includes('--postinstall')
  let electronPath = null
  try {
    const resolved = require('electron')
    if (typeof resolved === 'string' && fs.existsSync(resolved)) {
      electronPath = resolved
    }
  } catch {
    electronPath = null
  }

  if (!electronPath) {
    if (isPostinstall) {
      process.exit(0)
    }
    console.error('Electron binary not found yet. Run "switchboard" once first.')
    process.exit(1)
  }

  try {
    const res = isPostinstall
      ? ensureShortcutsInstalled({ electronPath, appRoot })
      : installShortcuts({ electronPath, appRoot })
    if (args.includes('--install') && res.paths.length > 0) {
      console.log('Created Switchboard shortcuts:\n' + res.paths.join('\n'))
    }
  } catch (err) {
    if (!isPostinstall) {
      console.error('Failed to install shortcuts:', err instanceof Error ? err.message : err)
      process.exit(1)
    }
  }
  process.exit(0)
}

module.exports = {
  buildLinuxDesktopEntry,
  ensureShortcutsInstalled,
  installShortcuts,
  isEphemeralInstallPath,
  uninstallShortcuts
}

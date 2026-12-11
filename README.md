# Switchboard

Switchboard is a desktop AI orchestrator that intelligently routes prompts across your existing web subscriptions (Claude.ai, ChatGPT, Gemini Web), local subscription CLIs, and free-tier endpoints using **Artificial Analysis** intelligence, coding, agentic, and speed benchmarks—while preserving a shared SQLite conversation memory pool across provider failovers and limits.

## Quick Start

Requires **Node.js 22+** (uses built-in `node:sqlite`).

> **Repository Access**: While `alo077/switchboard` is set to **Private**, only authenticated GitHub collaborators (via GitHub HTTPS / SSH credentials) can install from it. Switch repository visibility to **Public** on GitHub to let anyone install directly.

### Install globally from GitHub
```bash
npm install -g https://github.com/alo077/switchboard/archive/refs/heads/main.tar.gz
switchboard
```

### Pin to a specific release tag
```bash
npm install -g https://github.com/alo077/switchboard/archive/refs/tags/v0.1.0.tar.gz
switchboard
```

### Run directly without installing
```bash
npx https://github.com/alo077/switchboard/archive/refs/heads/main.tar.gz
```

> **Windows PowerShell tip**: If PowerShell blocks `npm` or `switchboard` due to execution policy, use `npm.cmd` and `switchboard.cmd` (or Command Prompt), or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. On first launch, Switchboard automatically finishes setting up the Electron runtime if npm skipped `postinstall`.

Useful CLI flags:
```bash
switchboard --version
switchboard --help
switchboard --smoke-test
```

## Features

- **No API Key Required (Web Tabs Bridge)**: Sign in once to Claude.ai, ChatGPT, or Gemini Web inside isolated session partitions and chat from one unified composer with per-platform model switching.
- **Artificial Analysis Routing Policies**: Switch between **Smart Quota Stretcher**, **Max Intelligence (AA)**, **Fastest Response (AA TPS)**, and **Manual Pin + Failover**.
- **Shared Memory Pool**: Cross-provider SQLite + FTS5 conversation memory so context transfers cleanly when switching models or hitting rate limits.
- **Rich Versioned Artifacts**: Live previews, clipboard copy, and real binary downloads for HTML, SVG, Mermaid, Markdown, multi-language Code, PDF, Images, CSV/TSV, Word (`.docx`, `.doc`, `.rtf`), Excel (`.xlsx`, `.xls`), and PowerPoint (`.pptx`, `.ppt`).
- **Temporary / Incognito Chat**: Ephemeral provider incognito routing with zero local history or memory persistence.
- **Persistent Drafts & Attachments**: Per-thread prompt drafts, clipboard image paste, drag-and-drop, and file attachments across tab switches and restarts.
- **Smooth Light / Dark / System Themes**: Instant animated theme switching plus 1-click Web Tab session account switching.

## Local Development

```bash
git clone https://github.com/alo077/switchboard.git
cd switchboard
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck
npm run test
npm run build
npm run smoke
```

## Platform Notes

- **Node.js `>=22.0.0`** is required.
- On Linux desktop environments without Electron's setuid sandbox configured, pass `--no-sandbox` if needed.

## License

MIT — see [LICENSE](./LICENSE).

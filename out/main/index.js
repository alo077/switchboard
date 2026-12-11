"use strict";
const node_fs = require("node:fs");
const node_os = require("node:os");
const node_path = require("node:path");
const electron = require("electron");
const node_child_process = require("node:child_process");
const node_crypto = require("node:crypto");
const node_util = require("node:util");
const node_sqlite = require("node:sqlite");
const index_js = require("@modelcontextprotocol/sdk/client/index.js");
const stdio_js = require("@modelcontextprotocol/sdk/client/stdio.js");
const streamableHttp_js = require("@modelcontextprotocol/sdk/client/streamableHttp.js");
const AA_SEED_VERSION = 2;
const SEED_TIMESTAMP = 17968608e5;
const SEED_AA_MODELS = [
  {
    slug: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    creator: "Anthropic",
    intelligenceIndex: 65,
    codingIndex: 67.4,
    agenticIndex: 66.8,
    medianTps: 78,
    priceInput1m: 15,
    priceOutput1m: 75,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "gpt-6-2-astra",
    name: "GPT-6.2 Astra",
    creator: "OpenAI",
    intelligenceIndex: 62.4,
    codingIndex: 66.2,
    agenticIndex: 65.9,
    medianTps: 96,
    priceInput1m: 10,
    priceOutput1m: 30,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "gemini-4-neon",
    name: "Gemini 4 Neon",
    creator: "Google",
    intelligenceIndex: 62,
    codingIndex: 65.5,
    agenticIndex: 63.4,
    medianTps: 168,
    priceInput1m: 1.5,
    priceOutput1m: 10,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    creator: "Google",
    intelligenceIndex: 60.2,
    codingIndex: 62.8,
    agenticIndex: 61.5,
    medianTps: 84,
    priceInput1m: 2.5,
    priceOutput1m: 12,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    creator: "Anthropic",
    intelligenceIndex: 59.4,
    codingIndex: 63.9,
    agenticIndex: 64.1,
    medianTps: 72,
    priceInput1m: 12,
    priceOutput1m: 60,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "gpt-6-2-sol",
    name: "GPT-6.2 Sol",
    creator: "OpenAI",
    intelligenceIndex: 57.2,
    codingIndex: 59.8,
    agenticIndex: 58.5,
    medianTps: 142,
    priceInput1m: 1.75,
    priceOutput1m: 7,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    creator: "Anthropic",
    intelligenceIndex: 56.5,
    codingIndex: 60.6,
    agenticIndex: 59.7,
    medianTps: 115,
    priceInput1m: 3,
    priceOutput1m: 15,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    creator: "Google",
    intelligenceIndex: 54.1,
    codingIndex: 55.8,
    agenticIndex: 54.9,
    medianTps: 240,
    priceInput1m: 0.35,
    priceOutput1m: 1.4,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "deepseek-v4",
    name: "DeepSeek V4",
    creator: "DeepSeek",
    intelligenceIndex: 53.6,
    codingIndex: 56.4,
    agenticIndex: 51.8,
    medianTps: 105,
    priceInput1m: 0.45,
    priceOutput1m: 1.8,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "gpt-6-luna",
    name: "GPT-6 Luna",
    creator: "OpenAI",
    intelligenceIndex: 49.4,
    codingIndex: 51.2,
    agenticIndex: 49,
    medianTps: 265,
    priceInput1m: 0.25,
    priceOutput1m: 1,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "gemini-3-8-flash",
    name: "Gemini 3.8 Flash",
    creator: "Google",
    intelligenceIndex: 48.8,
    codingIndex: 50.4,
    agenticIndex: 48.2,
    medianTps: 360,
    priceInput1m: 0.1,
    priceOutput1m: 0.4,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  },
  {
    slug: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    creator: "Anthropic",
    intelligenceIndex: 47.5,
    codingIndex: 49.6,
    agenticIndex: 47.9,
    medianTps: 220,
    priceInput1m: 0.8,
    priceOutput1m: 4,
    rawJson: "{}",
    fetchedAt: SEED_TIMESTAMP
  }
];
const SEED_AA_ALIASES = {
  "free-google-aistudio:gemini-4-neon": "gemini-4-neon",
  "free-google-aistudio:gemini-4-hydrogen": "gemini-4-hydrogen",
  "free-google-aistudio:gemini-3.8-flash": "gemini-3-8-flash",
  "free-github-models:openai/gpt-6.2-sol": "gpt-6-2-sol",
  "free-github-models:openai/gpt-6-luna": "gpt-6-luna",
  "cli-claude:claude-fable-5-2": "claude-fable-5-2",
  "cli-claude:claude-opus-5-5": "claude-opus-5-5",
  "cli-claude:claude-sonnet-5-5": "claude-sonnet-5-5",
  "cli-claude:claude-haiku-5-5": "claude-haiku-5-5",
  "cli-codex:gpt-6.2-astra": "gpt-6-2-astra",
  "cli-codex:gpt-6.2-sol": "gpt-6-2-sol",
  "cli-gemini:gemini-4-neon": "gemini-4-neon",
  "cli-gemini:gemini-4-carbon": "gemini-4-carbon",
  "cli-gemini:gemini-4-hydrogen": "gemini-4-hydrogen",
  "cli-copilot:claude-sonnet-5-5": "claude-sonnet-5-5",
  "cli-copilot:gpt-6.2-sol": "gpt-6-2-sol",
  "web-claude:claude-fable-5-2": "claude-fable-5-2",
  "web-claude:claude-opus-5-5": "claude-opus-5-5",
  "web-claude:claude-sonnet-5-5": "claude-sonnet-5-5",
  "web-claude:claude-haiku-5-5": "claude-haiku-5-5",
  "web-chatgpt:gpt-6.2-astra": "gpt-6-2-astra",
  "web-chatgpt:gpt-6.2-sol": "gpt-6-2-sol",
  "web-chatgpt:gpt-6-luna": "gpt-6-luna",
  "web-gemini:gemini-4-neon": "gemini-4-neon",
  "web-gemini:gemini-4-carbon": "gemini-4-carbon",
  "web-gemini:gemini-4-hydrogen": "gemini-4-hydrogen"
};
const AA_SECRET_NAME = "artificial_analysis_api_key";
const AA_LAST_SYNC_AT_KEY = "aa:lastSyncAt";
const AA_LAST_SYNC_SOURCE_KEY = "aa:lastSyncSource";
const AA_SEED_VERSION_KEY = "aa:seedVersion";
const AA_MODELS_ENDPOINT = "https://artificialanalysis.ai/api/v2/data/llms/models";
function toFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function normalizeTokenString(value) {
  return value.toLowerCase().replace(/^[^/]+\//, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function tokenize(value) {
  return normalizeTokenString(value).split(/\s+/).filter(Boolean);
}
function scoreMatch(modelIdOrName, aa) {
  const normModel = normalizeTokenString(modelIdOrName);
  const normSlug = normalizeTokenString(aa.slug);
  const normName = normalizeTokenString(aa.name);
  if (!normModel) return 0;
  if (normModel === normSlug || normModel === normName) return 1;
  const modelTokens = new Set(tokenize(modelIdOrName));
  const aaTokens = new Set(tokenize(aa.slug));
  if (modelTokens.size === 0 || aaTokens.size === 0) return 0;
  let overlap = 0;
  for (const token of modelTokens) {
    if (aaTokens.has(token)) overlap++;
  }
  const union = (/* @__PURE__ */ new Set([...modelTokens, ...aaTokens])).size;
  return union > 0 ? overlap / union : 0;
}
class ArtificialAnalysisService {
  constructor(db2, secrets, fetchImpl = fetch) {
    this.db = db2;
    this.secrets = secrets;
    this.fetchImpl = fetchImpl;
  }
  ensureSeeded() {
    const rawVersion = this.db.getRawAppSetting(AA_SEED_VERSION_KEY);
    let storedVersion = 0;
    if (rawVersion) {
      try {
        const parsed = JSON.parse(rawVersion);
        if (typeof parsed === "number" && Number.isFinite(parsed)) {
          storedVersion = parsed;
        }
      } catch {
        storedVersion = 0;
      }
    }
    const status = this.getSyncStatus();
    if (status.modelCount === 0 || status.lastSyncSource !== "live_api" && storedVersion < AA_SEED_VERSION) {
      this.db.clearAaModels();
      this.db.upsertAaModels(SEED_AA_MODELS);
      this.db.setRawAppSetting(
        AA_LAST_SYNC_AT_KEY,
        JSON.stringify(SEED_AA_MODELS[0]?.fetchedAt ?? Date.now())
      );
      this.db.setRawAppSetting(AA_LAST_SYNC_SOURCE_KEY, JSON.stringify("seed"));
      this.db.setRawAppSetting(AA_SEED_VERSION_KEY, JSON.stringify(AA_SEED_VERSION));
    }
    const existingSlugs = new Set(this.db.listAaModels().map((m) => m.slug));
    const existingAliases = new Map(this.db.listAaAliases().map((a) => [a.modelKey, a]));
    for (const [modelKey, aaSlug] of Object.entries(SEED_AA_ALIASES)) {
      if (!existingSlugs.has(aaSlug)) continue;
      const current = existingAliases.get(modelKey);
      if (current?.manualOverride) continue;
      if (!current) {
        this.db.upsertAaAlias(modelKey, aaSlug, 1, false);
      }
    }
    this.recomputeFuzzyAliases();
  }
  hasApiKey() {
    try {
      const key = this.secrets.getSecret(AA_SECRET_NAME);
      return Boolean(key && key.trim());
    } catch {
      return false;
    }
  }
  setApiKey(apiKey) {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      throw new Error("Artificial Analysis API key cannot be empty");
    }
    this.secrets.setSecret(AA_SECRET_NAME, trimmed);
  }
  clearApiKey() {
    this.secrets.deleteSecret(AA_SECRET_NAME);
  }
  getSyncStatus() {
    const rawAt = this.db.getRawAppSetting(AA_LAST_SYNC_AT_KEY);
    const rawSource = this.db.getRawAppSetting(AA_LAST_SYNC_SOURCE_KEY);
    let lastSyncAt = null;
    let lastSyncSource = "seed";
    if (rawAt) {
      try {
        const parsed = JSON.parse(rawAt);
        if (typeof parsed === "number") lastSyncAt = parsed;
      } catch {
        lastSyncAt = null;
      }
    }
    if (rawSource) {
      try {
        const parsed = JSON.parse(rawSource);
        if (parsed === "live_api" || parsed === "seed") lastSyncSource = parsed;
      } catch {
        lastSyncSource = "seed";
      }
    }
    return {
      lastSyncAt,
      lastSyncSource,
      modelCount: this.db.getAaModelCount(),
      hasApiKey: this.hasApiKey()
    };
  }
  async syncFromApi() {
    const apiKey = this.secrets.getSecret(AA_SECRET_NAME);
    if (!apiKey) {
      return {
        ok: false,
        source: "live_api",
        modelsUpdated: 0,
        aliasesUpdated: 0,
        syncedAt: Date.now(),
        error: "No Artificial Analysis API key saved. Add your free key from artificialanalysis.ai first."
      };
    }
    const fetchedAt = Date.now();
    const collected = [];
    try {
      let page = 1;
      const maxPages = 5;
      while (page <= maxPages) {
        const url = page === 1 ? AA_MODELS_ENDPOINT : `${AA_MODELS_ENDPOINT}?page=${page}`;
        const response = await this.fetchImpl(url, {
          method: "GET",
          headers: {
            "x-api-key": apiKey,
            Accept: "application/json"
          }
        });
        if (!response.ok) {
          const text = await response.text().catch(() => "");
          throw new Error(`Artificial Analysis API HTTP ${response.status}: ${text || response.statusText}`);
        }
        const payload = await response.json();
        const items = Array.isArray(payload.data) ? payload.data : [];
        for (const item of items) {
          if (!item.slug || !item.name) continue;
          collected.push({
            slug: item.slug,
            name: item.name,
            creator: item.model_creator?.name?.trim() || "Unknown",
            intelligenceIndex: toFiniteNumber(item.evaluations?.artificial_analysis_intelligence_index),
            codingIndex: toFiniteNumber(item.evaluations?.artificial_analysis_coding_index),
            agenticIndex: toFiniteNumber(item.evaluations?.artificial_analysis_agentic_index),
            medianTps: toFiniteNumber(item.performance_v3?.mean_output_tokens_per_second) ?? toFiniteNumber(item.median_output_tokens_per_second),
            priceInput1m: toFiniteNumber(item.pricing?.price_1m_input_tokens),
            priceOutput1m: toFiniteNumber(item.pricing?.price_1m_output_tokens),
            rawJson: JSON.stringify(item),
            fetchedAt
          });
        }
        if (!payload.pagination?.has_more) break;
        page += 1;
      }
      if (collected.length > 0) {
        this.db.upsertAaModels(collected);
      }
      const aliasesUpdated = this.recomputeFuzzyAliases();
      this.db.setRawAppSetting(AA_LAST_SYNC_AT_KEY, JSON.stringify(fetchedAt));
      this.db.setRawAppSetting(AA_LAST_SYNC_SOURCE_KEY, JSON.stringify("live_api"));
      return {
        ok: true,
        source: "live_api",
        modelsUpdated: collected.length,
        aliasesUpdated,
        syncedAt: fetchedAt
      };
    } catch (err) {
      return {
        ok: false,
        source: "live_api",
        modelsUpdated: 0,
        aliasesUpdated: 0,
        syncedAt: Date.now(),
        error: err instanceof Error ? err.message : "Failed to sync Artificial Analysis API"
      };
    }
  }
  recomputeFuzzyAliases() {
    const aaModels = this.db.listAaModels();
    const providerModels = this.db.listProviderModels();
    const providersById = new Map(this.db.listProviders().map((p) => [p.id, p]));
    const existingAliases = new Map(this.db.listAaAliases().map((a) => [a.modelKey, a]));
    const aaSlugs = new Set(aaModels.map((m) => m.slug));
    let updated = 0;
    for (const pm of providerModels) {
      const provider = providersById.get(pm.providerId);
      if (!provider) continue;
      const existing = existingAliases.get(pm.modelKey);
      if (existing?.manualOverride && aaSlugs.has(existing.aaSlug)) {
        continue;
      }
      const seedSlug = SEED_AA_ALIASES[pm.modelKey];
      if (seedSlug && aaSlugs.has(seedSlug)) {
        if (!existing || existing.aaSlug !== seedSlug) {
          this.db.upsertAaAlias(pm.modelKey, seedSlug, 1, false);
          updated++;
        }
        continue;
      }
      let bestSlug = null;
      let bestScore = 0;
      for (const aa of aaModels) {
        const s = Math.max(scoreMatch(pm.modelId, aa), scoreMatch(pm.displayName, aa));
        if (s > bestScore) {
          bestScore = s;
          bestSlug = aa.slug;
        }
      }
      if (bestSlug && bestScore >= 0.6) {
        if (!existing || existing.aaSlug !== bestSlug || existing.confidence !== bestScore) {
          this.db.upsertAaAlias(pm.modelKey, bestSlug, Number(bestScore.toFixed(2)), false);
          updated++;
        }
      }
    }
    return updated;
  }
  setManualAlias(modelKey, aaSlug) {
    const pm = this.db.getProviderModel(modelKey);
    if (!pm) {
      throw new Error(`Provider model not found: ${modelKey}`);
    }
    const aaExists = this.db.listAaModels().some((m) => m.slug === aaSlug);
    if (!aaExists) {
      throw new Error(`Artificial Analysis model slug not found: ${aaSlug}`);
    }
    this.db.upsertAaAlias(modelKey, aaSlug, 1, true);
  }
  getLeaderboard() {
    const aaModels = this.db.listAaModels();
    const aliases = this.db.listAaAliases();
    const providerModelsByKey = new Map(this.db.listProviderModels().map((m) => [m.modelKey, m]));
    const linksBySlug = /* @__PURE__ */ new Map();
    for (const alias of aliases) {
      const pm = providerModelsByKey.get(alias.modelKey);
      if (!pm) continue;
      const list = linksBySlug.get(alias.aaSlug) ?? [];
      list.push({
        modelKey: pm.modelKey,
        providerId: pm.providerId,
        displayName: pm.displayName,
        costTier: pm.costTier,
        status: pm.status,
        confidence: alias.confidence,
        manualOverride: alias.manualOverride
      });
      linksBySlug.set(alias.aaSlug, list);
    }
    const models = aaModels.map((aa) => ({
      ...aa,
      linkedModels: linksBySlug.get(aa.slug) ?? []
    }));
    return {
      models,
      syncStatus: this.getSyncStatus()
    };
  }
}
function computeLineDiff(before, after) {
  const oldLines = before === "" ? [] : before.replace(/\r\n/g, "\n").split("\n");
  const newLines = after === "" ? [] : after.replace(/\r\n/g, "\n").split("\n");
  if (oldLines.length > 600 || newLines.length > 600) {
    const diffLines2 = [];
    oldLines.forEach(
      (text, i2) => diffLines2.push({ type: "remove", text, oldLineNumber: i2 + 1 })
    );
    newLines.forEach(
      (text, i2) => diffLines2.push({ type: "add", text, newLineNumber: i2 + 1 })
    );
    return {
      diffLines: diffLines2,
      addedCount: newLines.length,
      removedCount: oldLines.length
    };
  }
  const m = oldLines.length;
  const n = newLines.length;
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i2 = m - 1; i2 >= 0; i2--) {
    const row = dp[i2];
    const nextRow = dp[i2 + 1];
    for (let j2 = n - 1; j2 >= 0; j2--) {
      if (oldLines[i2] === newLines[j2]) {
        row[j2] = 1 + nextRow[j2 + 1];
      } else {
        row[j2] = Math.max(nextRow[j2], row[j2 + 1]);
      }
    }
  }
  const diffLines = [];
  let i = 0;
  let j = 0;
  let addedCount = 0;
  let removedCount = 0;
  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      diffLines.push({
        type: "context",
        text: oldLines[i],
        oldLineNumber: i + 1,
        newLineNumber: j + 1
      });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diffLines.push({
        type: "remove",
        text: oldLines[i],
        oldLineNumber: i + 1
      });
      removedCount++;
      i++;
    } else {
      diffLines.push({
        type: "add",
        text: newLines[j],
        newLineNumber: j + 1
      });
      addedCount++;
      j++;
    }
  }
  while (i < m) {
    diffLines.push({
      type: "remove",
      text: oldLines[i],
      oldLineNumber: i + 1
    });
    removedCount++;
    i++;
  }
  while (j < n) {
    diffLines.push({
      type: "add",
      text: newLines[j],
      newLineNumber: j + 1
    });
    addedCount++;
    j++;
  }
  return { diffLines, addedCount, removedCount };
}
const execFileAsync = node_util.promisify(node_child_process.execFile);
const IGNORED_DIRS = /* @__PURE__ */ new Set([
  "node_modules",
  ".git",
  "out",
  "dist",
  ".vite",
  ".next",
  "target",
  "__pycache__",
  "build"
]);
const MAX_READ_BYTES = 64 * 1024;
const MAX_SEARCH_FILE_BYTES = 512 * 1024;
const MAX_CMD_OUTPUT_BYTES = 64 * 1024;
function resolveSafePath(workspaceRoot, inputPath) {
  if (!workspaceRoot || !workspaceRoot.trim()) {
    throw new Error("Workspace path is required");
  }
  if (inputPath.includes("\0")) {
    throw new Error("Invalid null byte in path");
  }
  const resolvedRoot = node_path.resolve(workspaceRoot);
  const cleanedInput = inputPath.trim() || ".";
  const candidate = node_path.isAbsolute(cleanedInput) ? node_path.resolve(cleanedInput) : node_path.resolve(resolvedRoot, cleanedInput);
  const rel = node_path.relative(resolvedRoot, candidate);
  if (rel.startsWith("..") || node_path.isAbsolute(rel)) {
    throw new Error(`Path escapes workspace root: ${inputPath}`);
  }
  return {
    absolutePath: candidate,
    relativePath: rel ? rel.replace(/\\/g, "/") : "."
  };
}
class CodeAgentService {
  changes = /* @__PURE__ */ new Map();
  async getGitStatusMap(workspaceRoot) {
    const statusMap = /* @__PURE__ */ new Map();
    try {
      const { stdout } = await execFileAsync("git", ["status", "--porcelain"], {
        cwd: workspaceRoot,
        timeout: 2e3,
        windowsHide: true
      });
      for (const rawLine of stdout.split(/\r?\n/)) {
        if (rawLine.length < 4) continue;
        const code = rawLine.slice(0, 2).trim() || "M";
        let filePath = rawLine.slice(3).trim();
        if (filePath.includes(" -> ")) {
          filePath = filePath.split(" -> ").pop().trim();
        }
        statusMap.set(filePath.replace(/\\/g, "/"), code);
      }
    } catch {
    }
    return statusMap;
  }
  async listTree(workspaceRoot, maxDepth = 4) {
    const resolvedRoot = node_path.resolve(workspaceRoot);
    if (!node_fs.existsSync(resolvedRoot)) {
      throw new Error(`Workspace folder does not exist: ${workspaceRoot}`);
    }
    const gitMap = await this.getGitStatusMap(resolvedRoot);
    const walk = (dir, relBase, depth) => {
      if (depth > maxDepth) return [];
      let entries;
      try {
        entries = node_fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return [];
      }
      entries.sort((a, b) => {
        if (a.isDirectory() && !b.isDirectory()) return -1;
        if (!a.isDirectory() && b.isDirectory()) return 1;
        return a.name.localeCompare(b.name);
      });
      const nodes = [];
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (IGNORED_DIRS.has(entry.name)) continue;
          const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
          const children = walk(node_path.resolve(dir, entry.name), relPath, depth + 1);
          nodes.push({
            name: entry.name,
            relativePath: relPath,
            kind: "directory",
            gitStatus: null,
            children
          });
        } else if (entry.isFile()) {
          const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
          nodes.push({
            name: entry.name,
            relativePath: relPath,
            kind: "file",
            gitStatus: gitMap.get(relPath) ?? null
          });
        }
      }
      return nodes;
    };
    return walk(resolvedRoot, "", 0);
  }
  listFlatFiles(workspaceRoot, maxFiles = 200) {
    const resolvedRoot = node_path.resolve(workspaceRoot);
    const files = [];
    const walk = (dir, relBase) => {
      if (files.length >= maxFiles) return;
      let entries;
      try {
        entries = node_fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (files.length >= maxFiles) break;
        if (entry.isDirectory()) {
          if (IGNORED_DIRS.has(entry.name)) continue;
          walk(node_path.resolve(dir, entry.name), relBase ? `${relBase}/${entry.name}` : entry.name);
        } else if (entry.isFile()) {
          files.push(relBase ? `${relBase}/${entry.name}` : entry.name);
        }
      }
    };
    walk(resolvedRoot, "");
    return files;
  }
  readFile(workspaceRoot, relPath, startLine, endLine) {
    const { absolutePath, relativePath } = resolveSafePath(workspaceRoot, relPath);
    if (!node_fs.existsSync(absolutePath)) {
      throw new Error(`File not found: ${relativePath}`);
    }
    const st = node_fs.statSync(absolutePath);
    if (!st.isFile()) {
      throw new Error(`Not a file: ${relativePath}`);
    }
    const rawBuffer = node_fs.readFileSync(absolutePath);
    let truncated = false;
    let slice = rawBuffer;
    if (rawBuffer.length > MAX_READ_BYTES) {
      slice = rawBuffer.subarray(0, MAX_READ_BYTES);
      truncated = true;
    }
    let text = slice.toString("utf-8");
    if (startLine !== void 0 || endLine !== void 0) {
      const lines = text.split(/\r?\n/);
      const start = Math.max(1, startLine ?? 1);
      const end = Math.min(lines.length, endLine ?? lines.length);
      text = lines.slice(start - 1, end).map((line, idx) => `${start + idx}: ${line}`).join("\n");
    }
    return { relativePath, content: text, truncated };
  }
  searchFiles(workspaceRoot, query, extensionFilter) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const ext = extensionFilter?.trim().toLowerCase();
    const resolvedRoot = node_path.resolve(workspaceRoot);
    const hits = [];
    const walk = (dir, relBase) => {
      if (hits.length >= 50) return;
      let entries;
      try {
        entries = node_fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (hits.length >= 50) break;
        const full = node_path.resolve(dir, entry.name);
        const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          if (!IGNORED_DIRS.has(entry.name)) {
            walk(full, rel);
          }
        } else if (entry.isFile()) {
          if (ext && !entry.name.toLowerCase().endsWith(ext)) continue;
          try {
            const st = node_fs.statSync(full);
            if (st.size > MAX_SEARCH_FILE_BYTES) continue;
            const content = node_fs.readFileSync(full, "utf-8");
            if (content.includes("\0")) continue;
            const lines = content.split(/\r?\n/);
            for (let idx = 0; idx < lines.length; idx++) {
              if (hits.length >= 50) break;
              const lineText = lines[idx];
              if (lineText.toLowerCase().includes(q)) {
                hits.push({
                  relativePath: rel,
                  line: idx + 1,
                  text: lineText.trim().slice(0, 180)
                });
              }
            }
          } catch {
          }
        }
      }
    };
    walk(resolvedRoot, "");
    return hits;
  }
  writeFileWithSnapshot(params) {
    const { absolutePath, relativePath } = resolveSafePath(params.workspaceRoot, params.relPath);
    const existedBefore = node_fs.existsSync(absolutePath);
    const beforeContent = existedBefore ? node_fs.readFileSync(absolutePath, "utf-8") : null;
    node_fs.mkdirSync(node_path.dirname(absolutePath), { recursive: true });
    node_fs.writeFileSync(absolutePath, params.content, "utf-8");
    const { diffLines, addedCount, removedCount } = computeLineDiff(
      beforeContent ?? "",
      params.content
    );
    const change = {
      id: node_crypto.randomUUID(),
      threadId: params.threadId,
      workspacePath: node_path.resolve(params.workspaceRoot),
      relativePath,
      existedBefore,
      diffLines,
      addedCount,
      removedCount,
      authoredByModel: params.authoredByModel,
      createdAt: Date.now(),
      undone: false,
      beforeContent,
      afterContent: params.content
    };
    this.changes.set(change.id, change);
    return this.stripInternal(change);
  }
  editFileWithSnapshot(params) {
    const { absolutePath, relativePath } = resolveSafePath(params.workspaceRoot, params.relPath);
    if (!node_fs.existsSync(absolutePath)) {
      throw new Error(`Cannot edit missing file: ${relativePath}`);
    }
    const beforeContent = node_fs.readFileSync(absolutePath, "utf-8");
    if (!params.target || !beforeContent.includes(params.target)) {
      throw new Error(`Target snippet not found in ${relativePath}`);
    }
    const afterContent = beforeContent.replace(params.target, params.replacement);
    node_fs.writeFileSync(absolutePath, afterContent, "utf-8");
    const { diffLines, addedCount, removedCount } = computeLineDiff(beforeContent, afterContent);
    const change = {
      id: node_crypto.randomUUID(),
      threadId: params.threadId,
      workspacePath: node_path.resolve(params.workspaceRoot),
      relativePath,
      existedBefore: true,
      diffLines,
      addedCount,
      removedCount,
      authoredByModel: params.authoredByModel,
      createdAt: Date.now(),
      undone: false,
      beforeContent,
      afterContent
    };
    this.changes.set(change.id, change);
    return this.stripInternal(change);
  }
  undoChange(changeId) {
    const stored = this.changes.get(changeId);
    if (!stored) {
      return { ok: false, change: null };
    }
    if (stored.undone) {
      return { ok: true, change: this.stripInternal(stored) };
    }
    const { absolutePath } = resolveSafePath(stored.workspacePath, stored.relativePath);
    if (stored.existedBefore && stored.beforeContent !== null) {
      node_fs.mkdirSync(node_path.dirname(absolutePath), { recursive: true });
      node_fs.writeFileSync(absolutePath, stored.beforeContent, "utf-8");
    } else if (!stored.existedBefore && node_fs.existsSync(absolutePath)) {
      node_fs.unlinkSync(absolutePath);
    }
    stored.undone = true;
    return { ok: true, change: this.stripInternal(stored) };
  }
  listChanges(threadId) {
    return [...this.changes.values()].filter((c) => c.threadId === threadId).sort((a, b) => b.createdAt - a.createdAt).map((c) => this.stripInternal(c));
  }
  stripInternal(change) {
    const { beforeContent: _b, afterContent: _a, ...publicFields } = change;
    return publicFields;
  }
  async runCommand(threadId, workspaceRoot, command, signal) {
    const cwd = node_path.resolve(workspaceRoot);
    if (!node_fs.existsSync(cwd)) {
      throw new Error(`Workspace directory does not exist: ${workspaceRoot}`);
    }
    const cleanCmd = command.trim();
    if (!cleanCmd) {
      throw new Error("Command cannot be empty");
    }
    const started = Date.now();
    const shellCmd = process.platform === "win32" ? "powershell.exe" : "/bin/sh";
    const shellArgs = process.platform === "win32" ? ["-NoProfile", "-NonInteractive", "-Command", cleanCmd] : ["-c", cleanCmd];
    return await new Promise((resolvePromise) => {
      const child = node_child_process.spawn(shellCmd, shellArgs, {
        cwd,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true
      });
      let stdout = "";
      let stderr = "";
      let finished = false;
      const timer = setTimeout(() => {
        if (!finished) {
          stderr += "\n[Command timed out after 30s]";
          try {
            child.kill();
          } catch {
          }
        }
      }, 3e4);
      const onAbort = () => {
        try {
          child.kill();
        } catch {
        }
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      child.stdout?.on("data", (chunk) => {
        if (stdout.length < MAX_CMD_OUTPUT_BYTES) {
          stdout += chunk.toString();
        }
      });
      child.stderr?.on("data", (chunk) => {
        if (stderr.length < MAX_CMD_OUTPUT_BYTES) {
          stderr += chunk.toString();
        }
      });
      child.on("close", (code) => {
        finished = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
        resolvePromise({
          id: node_crypto.randomUUID(),
          threadId,
          command: cleanCmd,
          cwd,
          stdout: stdout.slice(0, MAX_CMD_OUTPUT_BYTES),
          stderr: stderr.slice(0, MAX_CMD_OUTPUT_BYTES),
          exitCode: code,
          durationMs: Date.now() - started,
          createdAt: Date.now()
        });
      });
      child.on("error", (err) => {
        finished = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
        resolvePromise({
          id: node_crypto.randomUUID(),
          threadId,
          command: cleanCmd,
          cwd,
          stdout,
          stderr: `${stderr}
${err.message}`.trim(),
          exitCode: 1,
          durationMs: Date.now() - started,
          createdAt: Date.now()
        });
      });
    });
  }
  expandAtFileMentions(workspaceRoot, prompt) {
    const matches = prompt.match(/(?:^|\s)@([A-Za-z0-9_.\-/\\]+)/g);
    if (!matches) return prompt;
    const seen = /* @__PURE__ */ new Set();
    const sections = [];
    for (const raw of matches) {
      const rel = raw.trim().slice(1);
      if (!rel || seen.has(rel)) continue;
      seen.add(rel);
      try {
        const read = this.readFile(workspaceRoot, rel);
        sections.push(
          `### @${read.relativePath}
\`\`\`
${read.content.slice(0, 16e3)}
\`\`\``
        );
      } catch {
      }
    }
    if (sections.length === 0) return prompt;
    return `${prompt}

<attached_workspace_files>
${sections.join("\n\n")}
</attached_workspace_files>`;
  }
  isMutatingWorkspaceTool(qualifiedName) {
    return qualifiedName === "workspace__write_file" || qualifiedName === "workspace__edit_file" || qualifiedName === "workspace__run_command";
  }
  getBuiltInWorkspaceTools() {
    return [
      {
        serverId: "workspace",
        serverName: "Code Workspace",
        name: "list_files",
        qualifiedName: "workspace__list_files",
        description: "List files in the active project workspace",
        inputSchema: { type: "object", properties: {} }
      },
      {
        serverId: "workspace",
        serverName: "Code Workspace",
        name: "read_file",
        qualifiedName: "workspace__read_file",
        description: "Read a file inside the workspace with optional line range",
        inputSchema: {
          type: "object",
          properties: {
            path: { type: "string" },
            startLine: { type: "number" },
            endLine: { type: "number" }
          },
          required: ["path"]
        }
      },
      {
        serverId: "workspace",
        serverName: "Code Workspace",
        name: "search_files",
        qualifiedName: "workspace__search_files",
        description: "Search text across workspace files",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string" },
            extension: { type: "string" }
          },
          required: ["query"]
        }
      },
      {
        serverId: "workspace",
        serverName: "Code Workspace",
        name: "write_file",
        qualifiedName: "workspace__write_file",
        description: "Create or overwrite a file in the workspace (creates undo snapshot)",
        inputSchema: {
          type: "object",
          properties: {
            path: { type: "string" },
            content: { type: "string" }
          },
          required: ["path", "content"]
        }
      },
      {
        serverId: "workspace",
        serverName: "Code Workspace",
        name: "edit_file",
        qualifiedName: "workspace__edit_file",
        description: "Replace an exact target snippet in an existing workspace file (creates undo snapshot)",
        inputSchema: {
          type: "object",
          properties: {
            path: { type: "string" },
            target: { type: "string" },
            replacement: { type: "string" }
          },
          required: ["path", "target", "replacement"]
        }
      },
      {
        serverId: "workspace",
        serverName: "Code Workspace",
        name: "run_command",
        qualifiedName: "workspace__run_command",
        description: "Run a shell command inside the workspace root directory",
        inputSchema: {
          type: "object",
          properties: {
            command: { type: "string" }
          },
          required: ["command"]
        }
      }
    ];
  }
}
const MIGRATIONS = [
  {
    version: 1,
    name: "initial_schema",
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        workspace_path TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS threads (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'chat' CHECK (mode IN ('chat', 'code')),
        routing_profile TEXT NOT NULL DEFAULT 'smart_stretcher',
        pinned_model_key TEXT,
        workspace_path TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
        blocks_json TEXT NOT NULL,
        provider_id TEXT,
        model_id TEXT,
        routing_reason TEXT,
        input_tokens INTEGER NOT NULL DEFAULT 0,
        output_tokens INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS thread_state (
        thread_id TEXT PRIMARY KEY REFERENCES threads(id) ON DELETE CASCADE,
        summary_json TEXT NOT NULL,
        last_summarized_msg_id TEXT,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifacts (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        artifact_type TEXT NOT NULL,
        language TEXT,
        current_version INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifact_versions (
        id TEXT PRIMARY KEY,
        artifact_id TEXT NOT NULL REFERENCES artifacts(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        content TEXT NOT NULL,
        authored_by_model TEXT,
        created_at INTEGER NOT NULL,
        UNIQUE(artifact_id, version)
      );

      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        scope TEXT NOT NULL DEFAULT 'global' CHECK (scope IN ('global', 'project', 'thread')),
        scope_id TEXT,
        content TEXT NOT NULL,
        tags_json TEXT NOT NULL DEFAULT '[]',
        pinned INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
        content,
        tags_json,
        content='memories',
        content_rowid='rowid'
      );

      CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN
        INSERT INTO memories_fts(rowid, content, tags_json)
        VALUES (new.rowid, new.content, new.tags_json);
      END;

      CREATE TRIGGER IF NOT EXISTS memories_ad AFTER DELETE ON memories BEGIN
        INSERT INTO memories_fts(memories_fts, rowid, content, tags_json)
        VALUES ('delete', old.rowid, old.content, old.tags_json);
      END;

      CREATE TRIGGER IF NOT EXISTS memories_au AFTER UPDATE ON memories BEGIN
        INSERT INTO memories_fts(memories_fts, rowid, content, tags_json)
        VALUES ('delete', old.rowid, old.content, old.tags_json);
        INSERT INTO memories_fts(rowid, content, tags_json)
        VALUES (new.rowid, new.content, new.tags_json);
      END;

      CREATE TABLE IF NOT EXISTS providers (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        vendor TEXT NOT NULL,
        display_name TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        config_json TEXT NOT NULL DEFAULT '{}',
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS provider_models (
        model_key TEXT PRIMARY KEY,
        provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
        model_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        context_window INTEGER NOT NULL DEFAULT 128000,
        supports_tools INTEGER NOT NULL DEFAULT 1,
        supports_vision INTEGER NOT NULL DEFAULT 0,
        cost_tier TEXT NOT NULL DEFAULT 'free',
        status TEXT NOT NULL DEFAULT 'healthy',
        cooldown_until INTEGER,
        rpm_limit INTEGER,
        rpd_limit INTEGER,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS aa_models (
        slug TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        creator TEXT NOT NULL,
        intelligence_index REAL,
        coding_index REAL,
        agentic_index REAL,
        median_tps REAL,
        price_input_1m REAL,
        price_output_1m REAL,
        raw_json TEXT NOT NULL,
        fetched_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS aa_model_aliases (
        model_key TEXT PRIMARY KEY,
        aa_slug TEXT NOT NULL REFERENCES aa_models(slug) ON DELETE CASCADE,
        confidence REAL NOT NULL DEFAULT 1.0,
        manual_override INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS quota_events (
        id TEXT PRIMARY KEY,
        model_key TEXT NOT NULL,
        event_type TEXT NOT NULL,
        details TEXT,
        reset_at INTEGER,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS mcp_servers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        transport TEXT NOT NULL CHECK (transport IN ('stdio', 'streamable_http')),
        config_json TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        permission_mode TEXT NOT NULL DEFAULT 'ask',
        updated_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_messages_thread_created
        ON messages(thread_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_threads_updated
        ON threads(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_quota_events_model_created
        ON quota_events(model_key, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_artifacts_thread
        ON artifacts(thread_id);
    `
  }
];
const DEFAULT_SETTINGS = {
  activeMode: "chat",
  defaultRoutingProfile: "smart_stretcher",
  sidebarCollapsed: false,
  theme: "system"
};
const VALID_MODES = /* @__PURE__ */ new Set(["chat", "code", "web_tabs", "router", "plugins"]);
const VALID_THEMES = /* @__PURE__ */ new Set(["system", "light", "dark"]);
const VALID_PROFILES = /* @__PURE__ */ new Set([
  "smart_stretcher",
  "max_intelligence",
  "fastest",
  "manual_pin"
]);
function mapThreadRow(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    mode: row.mode,
    routingProfile: row.routing_profile,
    pinnedModelKey: row.pinned_model_key,
    workspacePath: row.workspace_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
function mapMessageRow(row) {
  let blocks = [];
  try {
    const parsed = JSON.parse(row.blocks_json);
    if (Array.isArray(parsed)) {
      blocks = parsed;
    }
  } catch {
    blocks = [{ type: "text", text: row.blocks_json }];
  }
  return {
    id: row.id,
    threadId: row.thread_id,
    role: row.role,
    blocks,
    providerId: row.provider_id,
    modelId: row.model_id,
    routingReason: row.routing_reason,
    inputTokens: row.input_tokens,
    outputTokens: row.output_tokens,
    createdAt: row.created_at
  };
}
function mapMemoryRow(row) {
  let tags = [];
  try {
    const parsed = JSON.parse(row.tags_json);
    if (Array.isArray(parsed)) {
      tags = parsed.map(String);
    }
  } catch {
    tags = [];
  }
  return {
    id: row.id,
    scope: row.scope,
    scopeId: row.scope_id,
    content: row.content,
    tags,
    pinned: row.pinned === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
function mapProviderRow(row) {
  return {
    id: row.id,
    kind: row.kind,
    vendor: row.vendor,
    displayName: row.display_name,
    enabled: row.enabled === 1,
    configJson: row.config_json,
    updatedAt: row.updated_at
  };
}
function mapProviderModelRow(row) {
  return {
    modelKey: row.model_key,
    providerId: row.provider_id,
    modelId: row.model_id,
    displayName: row.display_name,
    contextWindow: row.context_window,
    supportsTools: row.supports_tools === 1,
    supportsVision: row.supports_vision === 1,
    costTier: row.cost_tier,
    status: row.status,
    cooldownUntil: row.cooldown_until,
    rpmLimit: row.rpm_limit,
    rpdLimit: row.rpd_limit,
    updatedAt: row.updated_at
  };
}
function mapAaModelRow(row) {
  return {
    slug: row.slug,
    name: row.name,
    creator: row.creator,
    intelligenceIndex: row.intelligence_index,
    codingIndex: row.coding_index,
    agenticIndex: row.agentic_index,
    medianTps: row.median_tps,
    priceInput1m: row.price_input_1m,
    priceOutput1m: row.price_output_1m,
    rawJson: row.raw_json,
    fetchedAt: row.fetched_at
  };
}
class SwitchboardDatabase {
  db;
  dbPath;
  constructor(dbPath) {
    this.dbPath = dbPath;
    if (dbPath !== ":memory:") {
      node_fs.mkdirSync(node_path.dirname(dbPath), { recursive: true });
    }
    this.db = new node_sqlite.DatabaseSync(dbPath);
    if (dbPath !== ":memory:") {
      this.db.exec("PRAGMA journal_mode = WAL;");
    }
    this.db.exec("PRAGMA foreign_keys = ON;");
  }
  runMigrations() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );
    `);
    const appliedRows = this.db.prepare("SELECT version FROM schema_migrations").all();
    const appliedVersions = new Set(appliedRows.map((row) => row.version));
    for (const migration of MIGRATIONS) {
      if (appliedVersions.has(migration.version)) continue;
      this.db.exec("BEGIN;");
      try {
        this.db.exec(migration.sql);
        this.db.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)").run(migration.version, migration.name, Date.now());
        this.db.exec("COMMIT;");
      } catch (err) {
        this.db.exec("ROLLBACK;");
        throw err;
      }
    }
  }
  getSchemaVersion() {
    const row = this.db.prepare("SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations").get();
    return row?.version ?? 0;
  }
  getTableCount() {
    const row = this.db.prepare(
      "SELECT COUNT(*) AS count FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%'"
    ).get();
    return row?.count ?? 0;
  }
  // --- Threads ---
  listThreads() {
    const rows = this.db.prepare(
      `SELECT id, project_id, title, mode, routing_profile, pinned_model_key, workspace_path, created_at, updated_at
         FROM threads
         ORDER BY updated_at DESC`
    ).all();
    return rows.map(mapThreadRow);
  }
  getThread(id) {
    const row = this.db.prepare(
      `SELECT id, project_id, title, mode, routing_profile, pinned_model_key, workspace_path, created_at, updated_at
         FROM threads
         WHERE id = ?`
    ).get(id);
    return row ? mapThreadRow(row) : null;
  }
  createThread(input = {}) {
    const now = Date.now();
    const id = node_crypto.randomUUID();
    const mode = input.mode === "code" ? "code" : "chat";
    const settings = this.getSettings();
    const routingProfile = input.routingProfile && VALID_PROFILES.has(input.routingProfile) ? input.routingProfile : settings.defaultRoutingProfile;
    const title = input.title?.trim() || (mode === "code" ? "Untitled Workspace" : "New Conversation");
    const workspacePath = input.workspacePath ?? null;
    this.db.prepare(
      `INSERT INTO threads (id, project_id, title, mode, routing_profile, pinned_model_key, workspace_path, created_at, updated_at)
         VALUES (?, NULL, ?, ?, ?, NULL, ?, ?, ?)`
    ).run(id, title, mode, routingProfile, workspacePath, now, now);
    const created = this.getThread(id);
    if (!created) {
      throw new Error("Failed to create thread");
    }
    return created;
  }
  renameThread(id, title) {
    const trimmed = title.trim();
    if (!trimmed) {
      throw new Error("Thread title cannot be empty");
    }
    const existing = this.getThread(id);
    if (!existing) {
      throw new Error(`Thread not found: ${id}`);
    }
    const now = Date.now();
    this.db.prepare("UPDATE threads SET title = ?, updated_at = ? WHERE id = ?").run(trimmed, now, id);
    const updated = this.getThread(id);
    if (!updated) {
      throw new Error(`Thread not found after update: ${id}`);
    }
    return updated;
  }
  deleteThread(id) {
    const result = this.db.prepare("DELETE FROM threads WHERE id = ?").run(id);
    return Number(result.changes) > 0;
  }
  setThreadWorkspace(id, workspacePath) {
    const existing = this.getThread(id);
    if (!existing) {
      throw new Error(`Thread not found: ${id}`);
    }
    const now = Date.now();
    this.db.prepare("UPDATE threads SET workspace_path = ?, updated_at = ? WHERE id = ?").run(workspacePath, now, id);
    return this.getThread(id);
  }
  // --- Messages & Thread State ---
  appendMessage(input) {
    const now = input.createdAt ?? Date.now();
    const id = input.id ?? node_crypto.randomUUID();
    const blocksJson = JSON.stringify(input.blocks);
    this.db.prepare(
      `INSERT INTO messages (
           id, thread_id, role, blocks_json, provider_id, model_id, routing_reason,
           input_tokens, output_tokens, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.threadId,
      input.role,
      blocksJson,
      input.providerId ?? null,
      input.modelId ?? null,
      input.routingReason ?? null,
      input.inputTokens ?? 0,
      input.outputTokens ?? 0,
      now
    );
    this.db.prepare("UPDATE threads SET updated_at = ? WHERE id = ?").run(now, input.threadId);
    const row = this.db.prepare("SELECT * FROM messages WHERE id = ?").get(id);
    if (!row) {
      throw new Error("Failed to append message");
    }
    return mapMessageRow(row);
  }
  listMessages(threadId, limit = 200) {
    const rows = this.db.prepare(
      `SELECT * FROM (
           SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at DESC LIMIT ?
         ) ORDER BY created_at ASC`
    ).all(threadId, limit);
    return rows.map(mapMessageRow);
  }
  getThreadState(threadId) {
    const row = this.db.prepare("SELECT summary_json, last_summarized_msg_id, updated_at FROM thread_state WHERE thread_id = ?").get(threadId);
    if (!row) return null;
    const parsed = JSON.parse(row.summary_json);
    return {
      summary: parsed,
      lastSummarizedMsgId: row.last_summarized_msg_id,
      updatedAt: row.updated_at
    };
  }
  upsertThreadState(threadId, summary, lastSummarizedMsgId) {
    const now = Date.now();
    this.db.prepare(
      `INSERT INTO thread_state (thread_id, summary_json, last_summarized_msg_id, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(thread_id) DO UPDATE SET
           summary_json = excluded.summary_json,
           last_summarized_msg_id = excluded.last_summarized_msg_id,
           updated_at = excluded.updated_at`
    ).run(threadId, JSON.stringify(summary), lastSummarizedMsgId, now);
  }
  // --- Settings ---
  getSettings() {
    const rows = this.db.prepare("SELECT key, value_json FROM app_settings WHERE key NOT LIKE 'secret:%'").all();
    const result = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.value_json);
        if (row.key === "activeMode" && typeof parsed === "string" && VALID_MODES.has(parsed)) {
          result.activeMode = parsed;
        } else if (row.key === "defaultRoutingProfile" && typeof parsed === "string" && VALID_PROFILES.has(parsed)) {
          result.defaultRoutingProfile = parsed;
        } else if (row.key === "sidebarCollapsed" && typeof parsed === "boolean") {
          result.sidebarCollapsed = parsed;
        } else if (row.key === "theme" && typeof parsed === "string" && VALID_THEMES.has(parsed)) {
          result.theme = parsed;
        }
      } catch {
      }
    }
    return result;
  }
  setSetting(key, value) {
    if (key === "activeMode" && !VALID_MODES.has(value)) {
      throw new Error(`Invalid activeMode: ${String(value)}`);
    }
    if (key === "defaultRoutingProfile" && !VALID_PROFILES.has(value)) {
      throw new Error(`Invalid defaultRoutingProfile: ${String(value)}`);
    }
    if (key === "sidebarCollapsed" && typeof value !== "boolean") {
      throw new Error("sidebarCollapsed must be a boolean");
    }
    if (key === "theme" && !VALID_THEMES.has(value)) {
      throw new Error(`Invalid theme: ${String(value)}`);
    }
    this.setRawAppSetting(key, JSON.stringify(value));
    return this.getSettings();
  }
  setRawAppSetting(key, valueJson) {
    const now = Date.now();
    this.db.prepare(
      `INSERT INTO app_settings (key, value_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(key, valueJson, now);
  }
  getRawAppSetting(key) {
    const row = this.db.prepare("SELECT value_json FROM app_settings WHERE key = ?").get(key);
    return row?.value_json ?? null;
  }
  deleteRawAppSetting(key) {
    const result = this.db.prepare("DELETE FROM app_settings WHERE key = ?").run(key);
    return Number(result.changes) > 0;
  }
  // --- Shared Memories (FTS5) ---
  insertMemory(input) {
    const now = Date.now();
    const id = input.id ?? node_crypto.randomUUID();
    const scope = input.scope ?? "global";
    const scopeId = input.scopeId ?? null;
    const content = input.content.trim();
    if (!content) {
      throw new Error("Memory content cannot be empty");
    }
    const tagsJson = JSON.stringify(input.tags ?? []);
    const pinned = input.pinned ? 1 : 0;
    this.db.prepare(
      `INSERT INTO memories (id, scope, scope_id, content, tags_json, pinned, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, scope, scopeId, content, tagsJson, pinned, now, now);
    const row = this.db.prepare("SELECT * FROM memories WHERE id = ?").get(id);
    if (!row) {
      throw new Error("Failed to insert memory");
    }
    return mapMemoryRow(row);
  }
  listMemories(scope, scopeId) {
    if (scope && scopeId) {
      const rows2 = this.db.prepare(
        "SELECT * FROM memories WHERE scope = ? AND scope_id = ? ORDER BY pinned DESC, updated_at DESC"
      ).all(scope, scopeId);
      return rows2.map(mapMemoryRow);
    }
    if (scope) {
      const rows2 = this.db.prepare("SELECT * FROM memories WHERE scope = ? ORDER BY pinned DESC, updated_at DESC").all(scope);
      return rows2.map(mapMemoryRow);
    }
    const rows = this.db.prepare("SELECT * FROM memories ORDER BY pinned DESC, updated_at DESC").all();
    return rows.map(mapMemoryRow);
  }
  listPinnedMemories(limit = 20) {
    const rows = this.db.prepare("SELECT * FROM memories WHERE pinned = 1 ORDER BY updated_at DESC LIMIT ?").all(limit);
    return rows.map(mapMemoryRow);
  }
  updateMemory(id, patch) {
    const existing = this.db.prepare("SELECT * FROM memories WHERE id = ?").get(id);
    if (!existing) {
      throw new Error(`Memory not found: ${id}`);
    }
    const current = mapMemoryRow(existing);
    const nextContent = patch.content !== void 0 ? patch.content.trim() : current.content;
    if (!nextContent) {
      throw new Error("Memory content cannot be empty");
    }
    const nextTags = patch.tags !== void 0 ? patch.tags : current.tags;
    const nextPinned = patch.pinned !== void 0 ? patch.pinned ? 1 : 0 : existing.pinned;
    const now = Date.now();
    this.db.prepare("UPDATE memories SET content = ?, tags_json = ?, pinned = ?, updated_at = ? WHERE id = ?").run(nextContent, JSON.stringify(nextTags), nextPinned, now, id);
    const updated = this.db.prepare("SELECT * FROM memories WHERE id = ?").get(id);
    return mapMemoryRow(updated);
  }
  deleteMemory(id) {
    const result = this.db.prepare("DELETE FROM memories WHERE id = ?").run(id);
    return Number(result.changes) > 0;
  }
  searchMemoriesFts(query, limit = 10, operator = "AND") {
    const tokens = query.trim().split(/\s+/).map((token) => token.replace(/[^a-zA-Z0-9_]/g, "")).filter((token) => token.length >= 2).slice(0, 12);
    if (tokens.length === 0) return [];
    const safeExpr = tokens.map((token) => `"${token}"`).join(` ${operator} `);
    const rows = this.db.prepare(
      `SELECT m.*
         FROM memories_fts f
         JOIN memories m ON m.rowid = f.rowid
         WHERE memories_fts MATCH ?
         ORDER BY bm25(memories_fts), m.updated_at DESC
         LIMIT ?`
    ).all(safeExpr, limit);
    return rows.map(mapMemoryRow);
  }
  // --- Providers & Models ---
  upsertProvider(provider, onlyIfMissing = false) {
    const now = Date.now();
    const sql = onlyIfMissing ? `INSERT INTO providers (id, kind, vendor, display_name, enabled, config_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO NOTHING` : `INSERT INTO providers (id, kind, vendor, display_name, enabled, config_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           kind = excluded.kind,
           vendor = excluded.vendor,
           display_name = excluded.display_name,
           enabled = excluded.enabled,
           config_json = excluded.config_json,
           updated_at = excluded.updated_at`;
    this.db.prepare(sql).run(
      provider.id,
      provider.kind,
      provider.vendor,
      provider.displayName,
      provider.enabled ? 1 : 0,
      provider.configJson,
      now
    );
  }
  listProviders() {
    const rows = this.db.prepare("SELECT * FROM providers ORDER BY kind ASC, display_name ASC").all();
    return rows.map(mapProviderRow);
  }
  setProviderEnabled(providerId, enabled) {
    const now = Date.now();
    const result = this.db.prepare("UPDATE providers SET enabled = ?, updated_at = ? WHERE id = ?").run(enabled ? 1 : 0, now, providerId);
    if (Number(result.changes) === 0) {
      throw new Error(`Provider not found: ${providerId}`);
    }
  }
  upsertProviderModel(model, onlyIfMissing = false) {
    const now = Date.now();
    const sql = onlyIfMissing ? `INSERT INTO provider_models (
           model_key, provider_id, model_id, display_name, context_window,
           supports_tools, supports_vision, cost_tier, status, cooldown_until,
           rpm_limit, rpd_limit, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(model_key) DO NOTHING` : `INSERT INTO provider_models (
           model_key, provider_id, model_id, display_name, context_window,
           supports_tools, supports_vision, cost_tier, status, cooldown_until,
           rpm_limit, rpd_limit, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(model_key) DO UPDATE SET
           provider_id = excluded.provider_id,
           model_id = excluded.model_id,
           display_name = excluded.display_name,
           context_window = excluded.context_window,
           supports_tools = excluded.supports_tools,
           supports_vision = excluded.supports_vision,
           cost_tier = excluded.cost_tier,
           rpm_limit = excluded.rpm_limit,
           rpd_limit = excluded.rpd_limit,
           updated_at = excluded.updated_at`;
    this.db.prepare(sql).run(
      model.modelKey,
      model.providerId,
      model.modelId,
      model.displayName,
      model.contextWindow,
      model.supportsTools ? 1 : 0,
      model.supportsVision ? 1 : 0,
      model.costTier,
      model.status,
      model.cooldownUntil,
      model.rpmLimit,
      model.rpdLimit,
      now
    );
  }
  listProviderModels() {
    const rows = this.db.prepare("SELECT * FROM provider_models ORDER BY provider_id ASC, display_name ASC").all();
    return rows.map(mapProviderModelRow);
  }
  getProviderModel(modelKey) {
    const row = this.db.prepare("SELECT * FROM provider_models WHERE model_key = ?").get(modelKey);
    return row ? mapProviderModelRow(row) : null;
  }
  updateProviderModelHealth(modelKey, status, cooldownUntil) {
    const now = Date.now();
    const result = this.db.prepare("UPDATE provider_models SET status = ?, cooldown_until = ?, updated_at = ? WHERE model_key = ?").run(status, cooldownUntil, now, modelKey);
    if (Number(result.changes) === 0) {
      throw new Error(`Provider model not found: ${modelKey}`);
    }
  }
  deleteProviderModel(modelKey) {
    this.db.prepare("DELETE FROM aa_model_aliases WHERE model_key = ?").run(modelKey);
    this.db.prepare("DELETE FROM quota_events WHERE model_key = ?").run(modelKey);
    const result = this.db.prepare("DELETE FROM provider_models WHERE model_key = ?").run(modelKey);
    return Number(result.changes) > 0;
  }
  // --- Artificial Analysis ---
  upsertAaModels(models) {
    if (models.length === 0) return;
    const stmt = this.db.prepare(`
      INSERT INTO aa_models (
        slug, name, creator, intelligence_index, coding_index, agentic_index,
        median_tps, price_input_1m, price_output_1m, raw_json, fetched_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        name = excluded.name,
        creator = excluded.creator,
        intelligence_index = excluded.intelligence_index,
        coding_index = excluded.coding_index,
        agentic_index = excluded.agentic_index,
        median_tps = excluded.median_tps,
        price_input_1m = excluded.price_input_1m,
        price_output_1m = excluded.price_output_1m,
        raw_json = excluded.raw_json,
        fetched_at = excluded.fetched_at
    `);
    this.db.exec("BEGIN;");
    try {
      for (const m of models) {
        stmt.run(
          m.slug,
          m.name,
          m.creator,
          m.intelligenceIndex,
          m.codingIndex,
          m.agenticIndex,
          m.medianTps,
          m.priceInput1m,
          m.priceOutput1m,
          m.rawJson,
          m.fetchedAt
        );
      }
      this.db.exec("COMMIT;");
    } catch (err) {
      this.db.exec("ROLLBACK;");
      throw err;
    }
  }
  listAaModels() {
    const rows = this.db.prepare("SELECT * FROM aa_models ORDER BY COALESCE(intelligence_index, -1) DESC, name ASC").all();
    return rows.map(mapAaModelRow);
  }
  getAaModelCount() {
    const row = this.db.prepare("SELECT COUNT(*) AS count FROM aa_models").get();
    return row.count;
  }
  clearAaModels() {
    this.db.exec("DELETE FROM aa_models;");
  }
  upsertAaAlias(modelKey, aaSlug, confidence, manualOverride = false) {
    this.db.prepare(
      `INSERT INTO aa_model_aliases (model_key, aa_slug, confidence, manual_override)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(model_key) DO UPDATE SET
           aa_slug = excluded.aa_slug,
           confidence = excluded.confidence,
           manual_override = excluded.manual_override`
    ).run(modelKey, aaSlug, confidence, manualOverride ? 1 : 0);
  }
  listAaAliases() {
    const rows = this.db.prepare("SELECT model_key, aa_slug, confidence, manual_override FROM aa_model_aliases").all();
    return rows.map((r) => ({
      modelKey: r.model_key,
      aaSlug: r.aa_slug,
      confidence: r.confidence,
      manualOverride: r.manual_override === 1
    }));
  }
  // --- Quota Events ---
  insertQuotaEvent(input) {
    const id = node_crypto.randomUUID();
    const createdAt = input.createdAt ?? Date.now();
    this.db.prepare(
      `INSERT INTO quota_events (id, model_key, event_type, details, reset_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, input.modelKey, input.eventType, input.details ?? null, input.resetAt ?? null, createdAt);
  }
  countQuotaEventsSince(modelKey, eventType, sinceMs) {
    const row = this.db.prepare(
      `SELECT COUNT(*) AS count FROM quota_events
         WHERE model_key = ? AND event_type = ? AND created_at >= ?`
    ).get(modelKey, eventType, sinceMs);
    return row.count;
  }
  listRecentQuotaEvents(limit = 50) {
    const rows = this.db.prepare(
      `SELECT id, model_key, event_type, details, reset_at, created_at
         FROM quota_events
         ORDER BY created_at DESC
         LIMIT ?`
    ).all(limit);
    return rows.map((r) => ({
      id: r.id,
      modelKey: r.model_key,
      eventType: r.event_type,
      details: r.details,
      resetAt: r.reset_at,
      createdAt: r.created_at
    }));
  }
  // --- Artifacts & Versions ---
  upsertArtifactVersion(input) {
    const now = Date.now();
    const title = input.title.trim() || "Untitled Artifact";
    const language = input.language ?? null;
    let existing;
    if (input.id) {
      existing = this.db.prepare("SELECT id, current_version FROM artifacts WHERE id = ? AND thread_id = ?").get(input.id, input.threadId);
    }
    if (!existing) {
      existing = this.db.prepare(
        "SELECT id, current_version FROM artifacts WHERE thread_id = ? AND LOWER(TRIM(title)) = LOWER(?)"
      ).get(input.threadId, title);
    }
    let artifactId;
    if (existing) {
      artifactId = existing.id;
      const nextVersion = existing.current_version + 1;
      this.db.exec("BEGIN;");
      try {
        this.db.prepare(
          `UPDATE artifacts
             SET title = ?, artifact_type = ?, language = ?, current_version = ?, updated_at = ?
             WHERE id = ?`
        ).run(title, input.artifactType, language, nextVersion, now, artifactId);
        this.db.prepare(
          `INSERT INTO artifact_versions (id, artifact_id, version, content, authored_by_model, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
        ).run(
          node_crypto.randomUUID(),
          artifactId,
          nextVersion,
          input.content,
          input.authoredByModel ?? null,
          now
        );
        this.db.exec("COMMIT;");
      } catch (err) {
        this.db.exec("ROLLBACK;");
        throw err;
      }
    } else {
      artifactId = input.id?.trim() || node_crypto.randomUUID();
      this.db.exec("BEGIN;");
      try {
        this.db.prepare(
          `INSERT INTO artifacts (id, thread_id, title, artifact_type, language, current_version, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
        ).run(artifactId, input.threadId, title, input.artifactType, language, now, now);
        this.db.prepare(
          `INSERT INTO artifact_versions (id, artifact_id, version, content, authored_by_model, created_at)
             VALUES (?, ?, 1, ?, ?, ?)`
        ).run(node_crypto.randomUUID(), artifactId, input.content, input.authoredByModel ?? null, now);
        this.db.exec("COMMIT;");
      } catch (err) {
        this.db.exec("ROLLBACK;");
        throw err;
      }
    }
    const result = this.getArtifactWithVersions(artifactId);
    if (!result) {
      throw new Error("Failed to load persisted artifact");
    }
    return result;
  }
  getArtifactWithVersions(artifactId) {
    const row = this.db.prepare(
      `SELECT id, thread_id, title, artifact_type, language, current_version, created_at, updated_at
         FROM artifacts WHERE id = ?`
    ).get(artifactId);
    if (!row) return null;
    const versionRows = this.db.prepare(
      `SELECT id, artifact_id, version, content, authored_by_model, created_at
         FROM artifact_versions
         WHERE artifact_id = ?
         ORDER BY version ASC`
    ).all(artifactId);
    const versions = versionRows.map((v) => ({
      id: v.id,
      artifactId: v.artifact_id,
      version: v.version,
      content: v.content,
      authoredByModel: v.authored_by_model,
      createdAt: v.created_at
    }));
    const artifact = {
      id: row.id,
      threadId: row.thread_id,
      title: row.title,
      artifactType: row.artifact_type,
      language: row.language,
      currentVersion: row.current_version,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    return {
      ...artifact,
      versions
    };
  }
  listArtifactsByThread(threadId) {
    const rows = this.db.prepare("SELECT id FROM artifacts WHERE thread_id = ? ORDER BY updated_at DESC").all(threadId);
    return rows.map((r) => this.getArtifactWithVersions(r.id)).filter((item) => item !== null);
  }
  deleteArtifact(artifactId) {
    const result = this.db.prepare("DELETE FROM artifacts WHERE id = ?").run(artifactId);
    return Number(result.changes) > 0;
  }
  // --- MCP Servers ---
  listMcpServers() {
    const rows = this.db.prepare("SELECT * FROM mcp_servers ORDER BY name ASC").all();
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      transport: r.transport,
      config: JSON.parse(r.config_json),
      enabled: r.enabled === 1,
      permissionMode: r.permission_mode,
      updatedAt: r.updated_at
    }));
  }
  getMcpServer(id) {
    const r = this.db.prepare("SELECT * FROM mcp_servers WHERE id = ?").get(id);
    if (!r) return null;
    return {
      id: r.id,
      name: r.name,
      transport: r.transport,
      config: JSON.parse(r.config_json),
      enabled: r.enabled === 1,
      permissionMode: r.permission_mode,
      updatedAt: r.updated_at
    };
  }
  upsertMcpServer(input) {
    const name = input.name.trim();
    if (!name) {
      throw new Error("MCP server name cannot be empty");
    }
    const now = Date.now();
    const byId = input.id ? this.getMcpServer(input.id) : null;
    const byName = !byId ? this.db.prepare("SELECT id FROM mcp_servers WHERE LOWER(TRIM(name)) = LOWER(?)").get(name) : void 0;
    const existing = byId ?? (byName ? this.getMcpServer(byName.id) : null);
    const id = existing?.id ?? input.id?.trim() ?? node_crypto.randomUUID();
    const enabled = input.enabled !== void 0 ? input.enabled ? 1 : 0 : existing ? existing.enabled ? 1 : 0 : 1;
    const permissionMode = input.permissionMode ?? existing?.permissionMode ?? "ask";
    this.db.prepare(
      `INSERT INTO mcp_servers (id, name, transport, config_json, enabled, permission_mode, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           transport = excluded.transport,
           config_json = excluded.config_json,
           enabled = excluded.enabled,
           permission_mode = excluded.permission_mode,
           updated_at = excluded.updated_at`
    ).run(id, name, input.transport, JSON.stringify(input.config), enabled, permissionMode, now);
    const saved = this.getMcpServer(id);
    if (!saved) {
      throw new Error("Failed to save MCP server");
    }
    return saved;
  }
  setMcpServerEnabled(id, enabled) {
    const now = Date.now();
    const result = this.db.prepare("UPDATE mcp_servers SET enabled = ?, updated_at = ? WHERE id = ?").run(enabled ? 1 : 0, now, id);
    if (Number(result.changes) === 0) {
      throw new Error(`MCP server not found: ${id}`);
    }
    return this.getMcpServer(id);
  }
  setMcpServerPermissionMode(id, mode) {
    const now = Date.now();
    const result = this.db.prepare("UPDATE mcp_servers SET permission_mode = ?, updated_at = ? WHERE id = ?").run(mode, now, id);
    if (Number(result.changes) === 0) {
      throw new Error(`MCP server not found: ${id}`);
    }
    return this.getMcpServer(id);
  }
  deleteMcpServer(id) {
    const result = this.db.prepare("DELETE FROM mcp_servers WHERE id = ?").run(id);
    return Number(result.changes) > 0;
  }
  close() {
    this.db.close();
  }
}
const IPC_CHANNELS = {
  APP_GET_SYSTEM_INFO: "app:get-system-info",
  THREADS_LIST: "threads:list",
  THREADS_GET: "threads:get",
  THREADS_CREATE: "threads:create",
  THREADS_RENAME: "threads:rename",
  THREADS_DELETE: "threads:delete",
  SETTINGS_GET_ALL: "settings:get-all",
  SETTINGS_SET: "settings:set",
  AA_GET_LEADERBOARD: "aa:get-leaderboard",
  AA_SET_API_KEY: "aa:set-api-key",
  AA_CLEAR_API_KEY: "aa:clear-api-key",
  AA_SYNC_NOW: "aa:sync-now",
  AA_SET_MANUAL_ALIAS: "aa:set-manual-alias",
  QUOTA_GET_SNAPSHOT: "quota:get-snapshot",
  QUOTA_TOGGLE_PROVIDER: "quota:toggle-provider",
  QUOTA_SIMULATE_COOLDOWN: "quota:simulate-cooldown",
  QUOTA_CLEAR_COOLDOWN: "quota:clear-cooldown",
  ROUTER_SIMULATE: "router:simulate",
  MEMORY_LIST: "memory:list",
  MEMORY_SEARCH: "memory:search",
  MEMORY_ADD: "memory:add",
  MEMORY_UPDATE: "memory:update",
  MEMORY_DELETE: "memory:delete",
  MEMORY_PREVIEW_HANDOFF: "memory:preview-handoff",
  PROVIDERS_GET_STATUS: "providers:get-status",
  PROVIDERS_SET_TOKEN: "providers:set-token",
  PROVIDERS_CLEAR_TOKEN: "providers:clear-token",
  CHAT_LIST_MESSAGES: "chat:list-messages",
  CHAT_SEND_MESSAGE: "chat:send-message",
  CHAT_ABORT: "chat:abort",
  CHAT_STREAM_EVENT: "chat:stream-event",
  WEBTABS_SET_LAYOUT: "webtabs:set-layout",
  WEBTABS_NAVIGATE: "webtabs:navigate",
  WEBTABS_LOAD_URL: "webtabs:load-url",
  WEBTABS_CLEAR_SESSION: "webtabs:clear-session",
  WEBTABS_COPY_HANDOFF: "webtabs:copy-handoff",
  WEBTABS_CAPTURE_REPLY: "webtabs:capture-reply",
  WEBTABS_GET_STATUSES: "webtabs:get-statuses",
  WEBTABS_PROBE_ALL: "webtabs:probe-all",
  WEBTABS_PROBE_TAB: "webtabs:probe-tab",
  WEBTABS_DISCOVER_MODELS: "webtabs:discover-models",
  WEBTABS_STATUS_CHANGED: "webtabs:status-changed",
  ARTIFACTS_LIST_BY_THREAD: "artifacts:list-by-thread",
  ARTIFACTS_UPSERT: "artifacts:upsert",
  ARTIFACTS_DELETE: "artifacts:delete",
  MCP_LIST_SERVERS: "mcp:list-servers",
  MCP_UPSERT_SERVER: "mcp:upsert-server",
  MCP_DELETE_SERVER: "mcp:delete-server",
  MCP_CONNECT_SERVER: "mcp:connect-server",
  MCP_DISCONNECT_SERVER: "mcp:disconnect-server",
  MCP_SET_PERMISSION: "mcp:set-permission",
  MCP_TOGGLE_SERVER: "mcp:toggle-server",
  MCP_LIST_TOOLS: "mcp:list-tools",
  MCP_CALL_TOOL: "mcp:call-tool",
  MCP_IMPORT_CLAUDE_CONFIG: "mcp:import-claude-config",
  MCP_DETECT_CLAUDE_CONFIG: "mcp:detect-claude-config",
  MCP_RESOLVE_APPROVAL: "mcp:resolve-approval",
  CODE_PICK_WORKSPACE: "code:pick-workspace",
  CODE_SET_THREAD_WORKSPACE: "code:set-thread-workspace",
  CODE_LIST_TREE: "code:list-tree",
  CODE_READ_FILE: "code:read-file",
  CODE_LIST_CHANGES: "code:list-changes",
  CODE_UNDO_CHANGE: "code:undo-change",
  CODE_RUN_COMMAND: "code:run-command"
};
const EXPLICIT_ARTIFACT_REGEX = /<switchboard_artifact\s+([^>]*)>([\s\S]*?)<\/switchboard_artifact>/gi;
const FENCED_CODE_REGEX = /(```|````)([a-zA-Z0-9_+#.-]*)\r?\n([\s\S]*?)\1/g;
const LANG_ALIASES = {
  py: "python",
  python3: "python",
  js: "javascript",
  node: "javascript",
  nodejs: "javascript",
  ts: "typescript",
  "c++": "cpp",
  cxx: "cpp",
  cc: "cpp",
  "c#": "csharp",
  cs: "csharp",
  "f#": "fsharp",
  rb: "ruby",
  rs: "rust",
  kt: "kotlin",
  golang: "go",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  terminal: "bash",
  pwsh: "powershell",
  ps1: "powershell",
  bat: "batch",
  cmd: "batch",
  yml: "yaml",
  md: "markdown",
  docker: "dockerfile",
  make: "makefile",
  tf: "hcl",
  terraform: "hcl",
  proto: "protobuf",
  tex: "latex",
  assembly: "asm"
};
const SHELL_RUN_LANGS = /* @__PURE__ */ new Set([
  "bash",
  "sh",
  "shell",
  "zsh",
  "console",
  "terminal",
  "cmd",
  "bat",
  "batch",
  "powershell",
  "pwsh"
]);
const NON_CODE_LANGS = /* @__PURE__ */ new Set(["text", "txt", "plaintext", "output", "log"]);
const LANG_FILE_EXTS = {
  python: ["py"],
  cpp: ["cpp", "cc", "cxx", "hpp", "h"],
  c: ["c", "h"],
  csharp: ["cs"],
  fsharp: ["fs"],
  javascript: ["js", "mjs", "cjs"],
  typescript: ["ts", "mts"],
  jsx: ["jsx"],
  tsx: ["tsx"],
  rust: ["rs"],
  go: ["go"],
  java: ["java"],
  sql: ["sql"],
  html: ["html", "htm"],
  css: ["css"],
  scss: ["scss"],
  sass: ["sass"],
  bash: ["sh", "bash", "zsh"],
  powershell: ["ps1"],
  batch: ["bat", "cmd"],
  json: ["json"],
  yaml: ["yaml", "yml"],
  toml: ["toml"],
  xml: ["xml"],
  ruby: ["rb"],
  php: ["php"],
  swift: ["swift"],
  kotlin: ["kt", "kts"],
  scala: ["scala"],
  dart: ["dart"],
  r: ["r"],
  lua: ["lua"],
  perl: ["pl"],
  elixir: ["ex", "exs"],
  haskell: ["hs"],
  zig: ["zig"],
  solidity: ["sol"],
  vue: ["vue"],
  svelte: ["svelte"],
  graphql: ["graphql", "gql"],
  prisma: ["prisma"],
  hcl: ["tf", "hcl"],
  markdown: ["md"],
  csv: ["csv"],
  tsv: ["tsv"]
};
const LANG_TITLES = {
  python: "Python Code",
  cpp: "C++ Code",
  c: "C Code",
  csharp: "C# Code",
  fsharp: "F# Code",
  javascript: "JavaScript Code",
  typescript: "TypeScript Code",
  jsx: "React JSX Component",
  tsx: "React TSX Component",
  rust: "Rust Code",
  go: "Go Code",
  java: "Java Code",
  sql: "SQL Query",
  html: "HTML Document",
  css: "CSS Stylesheet",
  scss: "SCSS Stylesheet",
  bash: "Bash Script",
  powershell: "PowerShell Script",
  batch: "Batch Script",
  json: "JSON Data",
  yaml: "YAML Config",
  toml: "TOML Config",
  xml: "XML Document",
  ruby: "Ruby Code",
  php: "PHP Code",
  swift: "Swift Code",
  kotlin: "Kotlin Code",
  scala: "Scala Code",
  dart: "Dart Code",
  dockerfile: "Dockerfile",
  makefile: "Makefile",
  hcl: "Terraform Config",
  graphql: "GraphQL Schema",
  prisma: "Prisma Schema",
  csv: "CSV Spreadsheet",
  tsv: "TSV Spreadsheet"
};
function normalizeArtifactLang(rawLang) {
  const clean = (rawLang ?? "").trim().toLowerCase();
  if (!clean) return "";
  return LANG_ALIASES[clean] ?? clean;
}
function parseAttributes(attrString) {
  const attrs = {};
  const attrRegex = /([a-zA-Z_][a-zA-Z0-9_-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = attrRegex.exec(attrString)) !== null) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? "";
  }
  return attrs;
}
function normalizeArtifactType(rawType, language) {
  const lower = (rawType ?? "").trim().toLowerCase();
  if (lower === "html" || lower === "svg" || lower === "mermaid" || lower === "markdown" || lower === "code" || lower === "image" || lower === "pdf" || lower === "docx" || lower === "xlsx" || lower === "pptx" || lower === "csv" || lower === "file") {
    return lower;
  }
  if (lower === "word" || lower === "doc" || lower === "docm" || lower === "dotx" || lower === "rtf" || lower === "odt") {
    return "docx";
  }
  if (lower === "excel" || lower === "xls" || lower === "xlsm" || lower === "xltx" || lower === "ods" || lower === "spreadsheet") {
    return "xlsx";
  }
  if (lower === "powerpoint" || lower === "ppt" || lower === "pptm" || lower === "potx" || lower === "ppsx" || lower === "odp" || lower === "slides") {
    return "pptx";
  }
  if (lower === "tsv") return "csv";
  if (lower === "img" || lower === "png" || lower === "jpg" || lower === "jpeg" || lower === "webp" || lower === "gif") {
    return "image";
  }
  const langLower = normalizeArtifactLang(language ?? void 0);
  if (langLower === "html") return "html";
  if (langLower === "svg") return "svg";
  if (langLower === "mermaid") return "mermaid";
  if (langLower === "markdown") return "markdown";
  if (langLower === "csv" || langLower === "tsv") return "csv";
  return "code";
}
function makeUniqueTitle(base, usedTitles) {
  let candidate = base;
  let n = 2;
  while (usedTitles.has(candidate.toLowerCase())) {
    candidate = `${base} ${n}`;
    n += 1;
  }
  usedTitles.add(candidate.toLowerCase());
  return candidate;
}
function inferTitleFromCode(lang, content, index, fullText, usedTitles) {
  const firstLine = content.split(/\r?\n/)[0]?.trim() ?? "";
  const commentFileMatch = firstLine.match(
    /^(?:\/\/|#|<!--|\/\*|--)\s*([A-Za-z0-9_.-]+\.[A-Za-z0-9]{1,8})/
  );
  if (commentFileMatch?.[1] && !usedTitles.has(commentFileMatch[1].toLowerCase())) {
    usedTitles.add(commentFileMatch[1].toLowerCase());
    return commentFileMatch[1];
  }
  const exts = LANG_FILE_EXTS[lang];
  if (exts && exts.length > 0 && fullText) {
    const extPattern = exts.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const proseFileRegex = new RegExp(`\\b([A-Za-z0-9_-]+\\.(?:${extPattern}))\\b`, "gi");
    let fileMatch;
    while ((fileMatch = proseFileRegex.exec(fullText)) !== null) {
      const candidate = fileMatch[1];
      if (!usedTitles.has(candidate.toLowerCase())) {
        usedTitles.add(candidate.toLowerCase());
        return candidate;
      }
    }
  }
  if (lang === "mermaid") return makeUniqueTitle(`Diagram ${index}`, usedTitles);
  if (lang === "svg") return makeUniqueTitle(`Vector Graphic ${index}`, usedTitles);
  if (lang === "html") return makeUniqueTitle(`Interactive Preview ${index}`, usedTitles);
  if (lang === "markdown") return makeUniqueTitle(`Markdown Document ${index}`, usedTitles);
  if (LANG_TITLES[lang]) return makeUniqueTitle(LANG_TITLES[lang], usedTitles);
  if (lang) return makeUniqueTitle(`${lang.toUpperCase()} Code`, usedTitles);
  return makeUniqueTitle(`Code Snippet ${index}`, usedTitles);
}
function extractAndPersistArtifacts(db2, params) {
  const artifactRefs = [];
  let explicitMatches = 0;
  let cleanedText = params.text.replace(
    EXPLICIT_ARTIFACT_REGEX,
    (_full, attrRaw, innerContent) => {
      explicitMatches += 1;
      const attrs = parseAttributes(attrRaw);
      const content = innerContent.trim();
      if (!content) return "";
      const language = attrs.language?.trim() || null;
      const artifactType = normalizeArtifactType(attrs.type, language);
      const title = attrs.title?.trim() || `${artifactType.toUpperCase()} Artifact ${explicitMatches}`;
      const saved = db2.upsertArtifactVersion({
        id: attrs.id?.trim() || void 0,
        threadId: params.threadId,
        title,
        artifactType,
        language,
        content,
        authoredByModel: params.authoredByModel
      });
      artifactRefs.push({
        type: "artifact_ref",
        artifactId: saved.id,
        title: saved.title,
        version: saved.currentVersion
      });
      return "";
    }
  );
  cleanedText = cleanedText.replace(/\n{3,}/g, "\n\n").trim();
  if (explicitMatches === 0) {
    const scannedBlocks = [];
    let match;
    FENCED_CODE_REGEX.lastIndex = 0;
    while ((match = FENCED_CODE_REGEX.exec(params.text)) !== null) {
      const lang = normalizeArtifactLang(match[2]);
      const content = (match[3] ?? "").trim();
      if (!content) continue;
      scannedBlocks.push({
        start: match.index,
        end: match.index + match[0].length,
        lang,
        content
      });
    }
    const hasPrimaryCodeBlock = scannedBlocks.some((b) => {
      if (b.lang === "mermaid" || b.lang === "svg" || b.lang === "html" || b.lang === "xml" && b.content.startsWith("<svg")) {
        return true;
      }
      return Boolean(b.lang && !NON_CODE_LANGS.has(b.lang) && !SHELL_RUN_LANGS.has(b.lang));
    });
    const usedTitles = /* @__PURE__ */ new Set();
    const spansToStrip = [];
    let idx = 0;
    for (const block of scannedBlocks) {
      const { lang, content, start, end } = block;
      const lineCount = content.split(/\r?\n/).length;
      let artifactType = null;
      if (lang === "mermaid") {
        artifactType = "mermaid";
      } else if (lang === "svg" || lang === "xml" && content.startsWith("<svg")) {
        artifactType = "svg";
      } else if (lang === "html" && /<!doctype html|<html|<body|<div|<style|<script|<head|<svg/i.test(content)) {
        artifactType = "html";
      } else if (lang === "markdown" && lineCount >= 3) {
        artifactType = "markdown";
      } else if ((lang === "csv" || lang === "tsv") && lineCount >= 2) {
        artifactType = "csv";
      } else if (lang && !NON_CODE_LANGS.has(lang) && !SHELL_RUN_LANGS.has(lang)) {
        artifactType = "code";
      } else if (SHELL_RUN_LANGS.has(lang)) {
        if (lineCount >= 2 || content.startsWith("#!") || /\b(for|while|if|function|case)\b|\|\s*\w+/.test(content) || !hasPrimaryCodeBlock && content.length >= 12) {
          artifactType = "code";
        }
      } else if (!lang && lineCount >= 2 && /[=(){};]|^\s*(?:def |class |function |const |let |var |import |from |#include|SELECT |CREATE |public |private |fn |func |package )/m.test(
        content
      )) {
        artifactType = "code";
      }
      if (!artifactType) continue;
      idx += 1;
      const title = inferTitleFromCode(lang || artifactType, content, idx, params.text, usedTitles);
      const saved = db2.upsertArtifactVersion({
        threadId: params.threadId,
        title,
        artifactType,
        language: lang || null,
        content,
        authoredByModel: params.authoredByModel
      });
      artifactRefs.push({
        type: "artifact_ref",
        artifactId: saved.id,
        title: saved.title,
        version: saved.currentVersion
      });
      if (artifactType === "code") {
        spansToStrip.push({ start, end });
      }
    }
    if (spansToStrip.length > 0) {
      let cursor = 0;
      const kept = [];
      for (const span of spansToStrip) {
        kept.push(params.text.slice(cursor, span.start));
        cursor = span.end;
      }
      kept.push(params.text.slice(cursor));
      cleanedText = kept.join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    }
  }
  if (!cleanedText && artifactRefs.length > 0) {
    cleanedText = `Generated ${artifactRefs.map((r) => `**${r.title}** (v${r.version})`).join(", ")}.`;
  }
  return {
    cleanedText,
    artifactRefs
  };
}
const TARGET_CLIS = ["claude", "codex", "gemini", "copilot", "gh", "agy", "ollama"];
const CACHE_TTL_MS = 6e4;
const cliPathCache = /* @__PURE__ */ new Map();
function isExecutableFile(candidate) {
  try {
    if (!node_fs.existsSync(candidate)) return false;
    const st = node_fs.statSync(candidate);
    if (!st.isFile()) return false;
    if (process.platform !== "win32") {
      node_fs.accessSync(candidate, node_fs.constants.X_OK);
    }
    return true;
  } catch {
    return false;
  }
}
function findExecutableOnPath(command) {
  const trimmed = command.trim();
  if (!trimmed) return null;
  const now = Date.now();
  const cached = cliPathCache.get(trimmed);
  if (cached && now - cached.checkedAt < CACHE_TTL_MS) {
    return cached.path;
  }
  const rawPath = process.env.PATH || process.env.Path || "";
  const pathDirs = rawPath.split(node_path.delimiter).map((d) => d.trim().replace(/^"|"$/g, "")).filter(Boolean);
  let found = null;
  if (process.platform === "win32") {
    const rawExts = (process.env.PATHEXT || ".COM;.EXE;.BAT;.CMD").split(";").map((e) => e.trim()).filter(Boolean);
    const cmdExt = node_path.extname(trimmed).toLowerCase();
    const suffixes = cmdExt && rawExts.some((e) => e.toLowerCase() === cmdExt) ? [""] : ["", ...rawExts];
    outer: for (const dir of pathDirs) {
      for (const suffix of suffixes) {
        const candidate = node_path.join(dir, `${trimmed}${suffix}`);
        if (isExecutableFile(candidate)) {
          found = candidate;
          break outer;
        }
      }
    }
  } else {
    for (const dir of pathDirs) {
      const candidate = node_path.join(dir, trimmed);
      if (isExecutableFile(candidate)) {
        found = candidate;
        break;
      }
    }
  }
  cliPathCache.set(trimmed, { path: found, checkedAt: now });
  return found;
}
async function detectInstalledClis() {
  return TARGET_CLIS.map((name) => {
    const resolved = findExecutableOnPath(name);
    return {
      name,
      installed: Boolean(resolved),
      path: resolved
    };
  });
}
function assertNonEmptyString(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} must be a non-empty string`);
  }
  return value.trim();
}
function assertWebTabId(value) {
  if (value === "web-claude" || value === "web-chatgpt" || value === "web-gemini") {
    return value;
  }
  throw new Error(`Invalid web tab id: ${String(value)}`);
}
function registerIpcHandlers(services) {
  const {
    db: db2,
    secrets,
    aaService,
    quotaLedger,
    router,
    memoryEngine,
    registry,
    orchestrator,
    webTabManager: webTabManager2,
    mcpHost: mcpHost2,
    codeAgent
  } = services;
  electron.ipcMain.handle(IPC_CHANNELS.APP_GET_SYSTEM_INFO, async () => {
    const detectedClis = await detectInstalledClis();
    return {
      appVersion: electron.app.getVersion(),
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      platform: process.platform,
      dbPath: db2.dbPath,
      schemaVersion: db2.getSchemaVersion(),
      tablesCount: db2.getTableCount(),
      encryptionAvailable: secrets.isEncryptionAvailable(),
      detectedClis
    };
  });
  electron.ipcMain.handle(IPC_CHANNELS.THREADS_LIST, () => db2.listThreads());
  electron.ipcMain.handle(IPC_CHANNELS.THREADS_GET, (_event, id) => {
    return db2.getThread(assertNonEmptyString(id, "id"));
  });
  electron.ipcMain.handle(IPC_CHANNELS.THREADS_CREATE, (_event, input) => {
    return db2.createThread(input ?? {});
  });
  electron.ipcMain.handle(IPC_CHANNELS.THREADS_RENAME, (_event, input) => {
    const id = assertNonEmptyString(input?.id, "id");
    const title = assertNonEmptyString(input?.title, "title");
    return db2.renameThread(id, title);
  });
  electron.ipcMain.handle(IPC_CHANNELS.THREADS_DELETE, (_event, id) => {
    const validId = assertNonEmptyString(id, "id");
    return { ok: db2.deleteThread(validId) };
  });
  electron.ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_ALL, () => db2.getSettings());
  electron.ipcMain.handle(
    IPC_CHANNELS.SETTINGS_SET,
    (_event, key, value) => {
      if (key !== "activeMode" && key !== "defaultRoutingProfile" && key !== "sidebarCollapsed" && key !== "theme") {
        throw new Error(`Unsupported setting key: ${String(key)}`);
      }
      const updated = db2.setSetting(key, value);
      if (key === "theme") {
        electron.nativeTheme.themeSource = value;
        const bg = electron.nativeTheme.shouldUseDarkColors ? "#191918" : "#F7F6F2";
        for (const win of electron.BrowserWindow.getAllWindows()) {
          if (!win.isDestroyed()) {
            win.setBackgroundColor(bg);
          }
        }
      }
      return updated;
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.AA_GET_LEADERBOARD, () => {
    return aaService.getLeaderboard();
  });
  electron.ipcMain.handle(IPC_CHANNELS.AA_SET_API_KEY, (_event, apiKey) => {
    aaService.setApiKey(assertNonEmptyString(apiKey, "apiKey"));
    return { ok: true };
  });
  electron.ipcMain.handle(IPC_CHANNELS.AA_CLEAR_API_KEY, () => {
    aaService.clearApiKey();
    return { ok: true };
  });
  electron.ipcMain.handle(IPC_CHANNELS.AA_SYNC_NOW, async () => {
    return aaService.syncFromApi();
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.AA_SET_MANUAL_ALIAS,
    (_event, modelKey, aaSlug) => {
      aaService.setManualAlias(
        assertNonEmptyString(modelKey, "modelKey"),
        assertNonEmptyString(aaSlug, "aaSlug")
      );
      return { ok: true };
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.QUOTA_GET_SNAPSHOT, () => {
    return quotaLedger.getSnapshot();
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.QUOTA_TOGGLE_PROVIDER,
    (_event, providerId, enabled) => {
      db2.setProviderEnabled(assertNonEmptyString(providerId, "providerId"), Boolean(enabled));
      return quotaLedger.getSnapshot();
    }
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.QUOTA_SIMULATE_COOLDOWN,
    (_event, modelKey, durationSeconds, reason) => {
      const key = assertNonEmptyString(modelKey, "modelKey");
      const seconds = typeof durationSeconds === "number" && Number.isFinite(durationSeconds) ? durationSeconds : 120;
      const text = typeof reason === "string" && reason.trim() ? reason.trim() : void 0;
      quotaLedger.simulateCooldown(key, seconds, text);
      return quotaLedger.getSnapshot();
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.QUOTA_CLEAR_COOLDOWN, (_event, modelKey) => {
    quotaLedger.clearCooldown(assertNonEmptyString(modelKey, "modelKey"));
    return quotaLedger.getSnapshot();
  });
  electron.ipcMain.handle(IPC_CHANNELS.ROUTER_SIMULATE, (_event, input) => {
    const prompt = assertNonEmptyString(input?.prompt, "prompt");
    return router.selectRoute({
      ...input,
      prompt
    });
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.MEMORY_LIST,
    (_event, scope) => {
      return db2.listMemories(scope);
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.MEMORY_SEARCH, (_event, query) => {
    const q = typeof query === "string" ? query.trim() : "";
    if (!q) return db2.listMemories();
    return db2.searchMemoriesFts(q, 30, "OR");
  });
  electron.ipcMain.handle(IPC_CHANNELS.MEMORY_ADD, (_event, input) => {
    return db2.insertMemory({
      ...input,
      content: assertNonEmptyString(input?.content, "content")
    });
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.MEMORY_UPDATE,
    (_event, id, patch) => {
      return db2.updateMemory(assertNonEmptyString(id, "id"), patch ?? {});
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.MEMORY_DELETE, (_event, id) => {
    return { ok: db2.deleteMemory(assertNonEmptyString(id, "id")) };
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.MEMORY_PREVIEW_HANDOFF,
    (_event, threadId, currentPrompt, switchingFromModelKey) => {
      const validThreadId = assertNonEmptyString(threadId, "threadId");
      const prompt = typeof currentPrompt === "string" ? currentPrompt : "";
      const fromKey = typeof switchingFromModelKey === "string" ? switchingFromModelKey : null;
      return memoryEngine.compileContextForTarget({
        threadId: validThreadId,
        currentPrompt: prompt,
        targetModelKey: "web-chatgpt:gpt-6.2-sol",
        targetContextWindow: 256e3,
        switchingFromModelKey: fromKey
      });
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.PROVIDERS_GET_STATUS, async () => {
    return registry.getProviderStatuses();
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.PROVIDERS_SET_TOKEN,
    async (_event, providerId, token) => {
      registry.setProviderToken(
        assertNonEmptyString(providerId, "providerId"),
        assertNonEmptyString(token, "token")
      );
      return registry.getProviderStatuses();
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.PROVIDERS_CLEAR_TOKEN, async (_event, providerId) => {
    registry.clearProviderToken(assertNonEmptyString(providerId, "providerId"));
    return registry.getProviderStatuses();
  });
  electron.ipcMain.handle(IPC_CHANNELS.CHAT_LIST_MESSAGES, (_event, threadId) => {
    return db2.listMessages(assertNonEmptyString(threadId, "threadId"), 200);
  });
  electron.ipcMain.handle(IPC_CHANNELS.CHAT_SEND_MESSAGE, async (event, input) => {
    const threadId = assertNonEmptyString(input?.threadId, "threadId");
    const rawPrompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
    const MAX_ATTACHMENTS = 6;
    const MAX_BASE64_LEN = 205e5;
    const rawAttachments = Array.isArray(input?.attachments) ? input.attachments.slice(0, MAX_ATTACHMENTS) : [];
    const attachments = [];
    for (const item of rawAttachments) {
      if (!item || typeof item.name !== "string" || typeof item.dataBase64 !== "string") continue;
      if (item.dataBase64.length === 0 || item.dataBase64.length > MAX_BASE64_LEN) continue;
      const mimeType = typeof item.mimeType === "string" && item.mimeType.trim() ? item.mimeType.trim() : "application/octet-stream";
      const kind = item.kind === "image" || mimeType.startsWith("image/") ? "image" : "file";
      attachments.push({
        id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `${Date.now()}`,
        name: item.name.trim().slice(0, 200) || "attachment",
        mimeType,
        size: typeof item.size === "number" && Number.isFinite(item.size) ? Math.max(0, item.size) : 0,
        kind,
        dataBase64: item.dataBase64,
        textContent: typeof item.textContent === "string" ? item.textContent.slice(0, 64e3) : null
      });
    }
    if (!rawPrompt && attachments.length === 0) {
      throw new Error("prompt must be a non-empty string or include attachments");
    }
    return orchestrator.sendMessage(
      {
        threadId,
        prompt: rawPrompt,
        profile: input?.profile,
        pinnedModelKey: input?.pinnedModelKey,
        workspacePath: input?.workspacePath,
        codePermissionMode: input?.codePermissionMode,
        codeExecutionEngine: input?.codeExecutionEngine,
        nativeCliProviderId: input?.nativeCliProviderId,
        temporary: Boolean(input?.temporary),
        ephemeralHistory: Array.isArray(input?.ephemeralHistory) ? input.ephemeralHistory : void 0,
        attachments
      },
      (streamEvent) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send(IPC_CHANNELS.CHAT_STREAM_EVENT, streamEvent);
        }
      }
    );
  });
  electron.ipcMain.handle(IPC_CHANNELS.CHAT_ABORT, (_event, requestId) => {
    return { ok: orchestrator.abort(assertNonEmptyString(requestId, "requestId")) };
  });
  electron.ipcMain.handle(IPC_CHANNELS.WEBTABS_SET_LAYOUT, (_event, input) => {
    const activeTabId = assertWebTabId(input?.activeTabId);
    return webTabManager2.setLayout({
      visible: Boolean(input?.visible),
      activeTabId,
      bounds: input?.bounds
    });
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.WEBTABS_NAVIGATE,
    (_event, tabId, action) => {
      const validTab = assertWebTabId(tabId);
      if (action !== "back" && action !== "forward" && action !== "reload" && action !== "home") {
        throw new Error(`Invalid navigation action: ${String(action)}`);
      }
      return webTabManager2.navigate(validTab, action);
    }
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.WEBTABS_LOAD_URL,
    (_event, tabId, url) => {
      return webTabManager2.loadUrl(assertWebTabId(tabId), assertNonEmptyString(url, "url"));
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.WEBTABS_CLEAR_SESSION, (_event, tabId) => {
    return webTabManager2.clearSession(assertWebTabId(tabId));
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.WEBTABS_COPY_HANDOFF,
    (_event, threadId, targetTabId, currentPrompt) => {
      const validThreadId = assertNonEmptyString(threadId, "threadId");
      const validTab = assertWebTabId(targetTabId);
      const prompt = typeof currentPrompt === "string" ? currentPrompt : "";
      const compiled = memoryEngine.compileContextForTarget({
        threadId: validThreadId,
        currentPrompt: prompt,
        targetModelKey: validTab,
        targetContextWindow: 128e3,
        switchingFromModelKey: "switchboard-router"
      });
      electron.clipboard.writeText(compiled.handoffMarkdown);
      return {
        ok: true,
        estimatedTokens: compiled.estimatedTokens,
        markdown: compiled.handoffMarkdown
      };
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.WEBTABS_CAPTURE_REPLY, (_event, input) => {
    const threadId = assertNonEmptyString(input?.threadId, "threadId");
    const tabId = assertWebTabId(input?.tabId);
    const assistantReply = assertNonEmptyString(input?.assistantReply, "assistantReply");
    if (input?.userPrompt?.trim()) {
      db2.appendMessage({
        threadId,
        role: "user",
        blocks: [{ type: "text", text: input.userPrompt.trim() }],
        inputTokens: memoryEngine.estimateTokens(input.userPrompt.trim())
      });
    }
    const extracted = extractAndPersistArtifacts(db2, {
      threadId,
      text: assistantReply,
      authoredByModel: tabId
    });
    const blocks = [];
    if (extracted.cleanedText) {
      blocks.push({ type: "text", text: extracted.cleanedText });
    }
    for (const ref of extracted.artifactRefs) {
      blocks.push(ref);
    }
    const saved = db2.appendMessage({
      threadId,
      role: "assistant",
      providerId: tabId,
      modelId: tabId,
      routingReason: `Captured from ${tabId} Web Tab`,
      blocks,
      outputTokens: memoryEngine.estimateTokens(assistantReply)
    });
    memoryEngine.updateRollingStateExtractive(threadId);
    return saved;
  });
  electron.ipcMain.handle(IPC_CHANNELS.WEBTABS_GET_STATUSES, () => {
    return webTabManager2.getCachedStatuses();
  });
  electron.ipcMain.handle(IPC_CHANNELS.WEBTABS_PROBE_ALL, (_event, loadIfNeeded) => {
    return webTabManager2.probeAllTabs(Boolean(loadIfNeeded));
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.WEBTABS_PROBE_TAB,
    (_event, tabId, loadIfNeeded) => {
      return webTabManager2.probeTab(assertWebTabId(tabId), Boolean(loadIfNeeded));
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.WEBTABS_DISCOVER_MODELS, (_event, tabId) => {
    return webTabManager2.discoverModels(assertWebTabId(tabId));
  });
  electron.ipcMain.handle(IPC_CHANNELS.ARTIFACTS_LIST_BY_THREAD, (_event, threadId) => {
    return db2.listArtifactsByThread(assertNonEmptyString(threadId, "threadId"));
  });
  electron.ipcMain.handle(IPC_CHANNELS.ARTIFACTS_UPSERT, (_event, input) => {
    const threadId = assertNonEmptyString(input?.threadId, "threadId");
    const title = assertNonEmptyString(input?.title, "title");
    const content = assertNonEmptyString(input?.content, "content");
    return db2.upsertArtifactVersion({
      id: input?.id,
      threadId,
      title,
      artifactType: input?.artifactType ?? "code",
      language: input?.language ?? null,
      content,
      authoredByModel: input?.authoredByModel ?? "user"
    });
  });
  electron.ipcMain.handle(IPC_CHANNELS.ARTIFACTS_DELETE, (_event, artifactId) => {
    return { ok: db2.deleteArtifact(assertNonEmptyString(artifactId, "artifactId")) };
  });
  electron.ipcMain.handle(IPC_CHANNELS.MCP_LIST_SERVERS, () => {
    return mcpHost2.listServerStatuses();
  });
  electron.ipcMain.handle(IPC_CHANNELS.MCP_UPSERT_SERVER, (_event, input) => {
    db2.upsertMcpServer({
      id: input?.id,
      name: assertNonEmptyString(input?.name, "name"),
      transport: input?.transport === "streamable_http" ? "streamable_http" : "stdio",
      config: input?.config,
      enabled: input?.enabled,
      permissionMode: input?.permissionMode
    });
    return mcpHost2.listServerStatuses();
  });
  electron.ipcMain.handle(IPC_CHANNELS.MCP_DELETE_SERVER, async (_event, serverId) => {
    const id = assertNonEmptyString(serverId, "serverId");
    await mcpHost2.disconnectServer(id).catch(() => {
    });
    db2.deleteMcpServer(id);
    return mcpHost2.listServerStatuses();
  });
  electron.ipcMain.handle(IPC_CHANNELS.MCP_CONNECT_SERVER, async (_event, serverId) => {
    return mcpHost2.connectServer(assertNonEmptyString(serverId, "serverId"));
  });
  electron.ipcMain.handle(IPC_CHANNELS.MCP_DISCONNECT_SERVER, async (_event, serverId) => {
    return mcpHost2.disconnectServer(assertNonEmptyString(serverId, "serverId"));
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.MCP_SET_PERMISSION,
    (_event, serverId, mode) => {
      if (mode !== "always_allow" && mode !== "ask" && mode !== "deny") {
        throw new Error(`Invalid permission mode: ${String(mode)}`);
      }
      db2.setMcpServerPermissionMode(assertNonEmptyString(serverId, "serverId"), mode);
      return mcpHost2.listServerStatuses();
    }
  );
  electron.ipcMain.handle(
    IPC_CHANNELS.MCP_TOGGLE_SERVER,
    async (_event, serverId, enabled) => {
      const id = assertNonEmptyString(serverId, "serverId");
      const flag = Boolean(enabled);
      db2.setMcpServerEnabled(id, flag);
      if (!flag) {
        await mcpHost2.disconnectServer(id).catch(() => {
        });
      }
      return mcpHost2.listServerStatuses();
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.MCP_LIST_TOOLS, () => {
    return mcpHost2.getActiveTools();
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.MCP_CALL_TOOL,
    async (_event, qualifiedName, args) => {
      return mcpHost2.callTool(
        assertNonEmptyString(qualifiedName, "qualifiedName"),
        args && typeof args === "object" ? args : {}
      );
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.MCP_IMPORT_CLAUDE_CONFIG, (_event, rawJson) => {
    const result = mcpHost2.importClaudeDesktopJson(assertNonEmptyString(rawJson, "rawJson"));
    return {
      importedCount: result.importedCount,
      servers: mcpHost2.listServerStatuses()
    };
  });
  electron.ipcMain.handle(IPC_CHANNELS.MCP_DETECT_CLAUDE_CONFIG, () => {
    return mcpHost2.detectLocalClaudeDesktopConfig();
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.MCP_RESOLVE_APPROVAL,
    (_event, approvalId, decision) => {
      if (decision !== "allow_once" && decision !== "allow_always" && decision !== "deny") {
        throw new Error(`Invalid approval decision: ${String(decision)}`);
      }
      const id = assertNonEmptyString(approvalId, "approvalId");
      const resolved = mcpHost2.resolveApproval(id, decision) || orchestrator.resolveLocalApproval(id, decision);
      return { ok: resolved };
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.CODE_PICK_WORKSPACE, async () => {
    const res = await electron.dialog.showOpenDialog({
      properties: ["openDirectory", "createDirectory"],
      title: "Select Project Folder for Code Mode"
    });
    return {
      canceled: res.canceled || res.filePaths.length === 0,
      path: res.canceled ? null : res.filePaths[0] ?? null
    };
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.CODE_SET_THREAD_WORKSPACE,
    (_event, threadId, workspacePath) => {
      return db2.setThreadWorkspace(
        assertNonEmptyString(threadId, "threadId"),
        assertNonEmptyString(workspacePath, "workspacePath")
      );
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.CODE_LIST_TREE, (_event, workspacePath) => {
    return codeAgent.listTree(assertNonEmptyString(workspacePath, "workspacePath"));
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.CODE_READ_FILE,
    (_event, workspacePath, relativePath) => {
      return codeAgent.readFile(
        assertNonEmptyString(workspacePath, "workspacePath"),
        assertNonEmptyString(relativePath, "relativePath")
      );
    }
  );
  electron.ipcMain.handle(IPC_CHANNELS.CODE_LIST_CHANGES, (_event, threadId) => {
    return codeAgent.listChanges(assertNonEmptyString(threadId, "threadId"));
  });
  electron.ipcMain.handle(IPC_CHANNELS.CODE_UNDO_CHANGE, (_event, changeId) => {
    return codeAgent.undoChange(assertNonEmptyString(changeId, "changeId"));
  });
  electron.ipcMain.handle(
    IPC_CHANNELS.CODE_RUN_COMMAND,
    (_event, threadId, workspacePath, command) => {
      return codeAgent.runCommand(
        assertNonEmptyString(threadId, "threadId"),
        assertNonEmptyString(workspacePath, "workspacePath"),
        assertNonEmptyString(command, "command")
      );
    }
  );
}
function slugifyServerName(name) {
  const clean = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return clean || "mcp";
}
function sanitizeEnv(extra) {
  const merged = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === "string") {
      merged[k] = v;
    }
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (typeof v === "string") {
        merged[k] = v;
      }
    }
  }
  return merged;
}
class McpHost {
  constructor(db2) {
    this.db = db2;
  }
  connections = /* @__PURE__ */ new Map();
  pendingApprovals = /* @__PURE__ */ new Map();
  listServerStatuses() {
    return this.db.listMcpServers().map((server) => {
      const conn = this.connections.get(server.id);
      return {
        server,
        state: conn?.state ?? "disconnected",
        error: conn?.error ?? null,
        tools: conn?.tools ?? []
      };
    });
  }
  async connectServer(serverId) {
    const server = this.db.getMcpServer(serverId);
    if (!server) {
      throw new Error(`MCP server not found: ${serverId}`);
    }
    await this.disconnectServer(serverId);
    const client = new index_js.Client({
      name: "switchboard-desktop",
      version: "0.1.0"
    });
    let transport;
    if (server.transport === "stdio") {
      const cfg = server.config;
      if (!cfg.command?.trim()) {
        throw new Error(`MCP server '${server.name}' is missing stdio command`);
      }
      transport = new stdio_js.StdioClientTransport({
        command: cfg.command.trim(),
        args: Array.isArray(cfg.args) ? cfg.args : [],
        env: sanitizeEnv(cfg.env),
        cwd: cfg.cwd?.trim() || void 0,
        stderr: "pipe"
      });
    } else {
      const cfg = server.config;
      if (!cfg.url?.trim()) {
        throw new Error(`MCP server '${server.name}' is missing Streamable HTTP url`);
      }
      transport = new streamableHttp_js.StreamableHTTPClientTransport(
        new URL(cfg.url.trim()),
        cfg.headers ? { requestInit: { headers: cfg.headers } } : void 0
      );
    }
    const runtime = {
      client,
      transport,
      state: "connecting",
      error: null,
      tools: []
    };
    this.connections.set(serverId, runtime);
    try {
      await client.connect(transport);
      const listed = await client.listTools();
      const prefix = slugifyServerName(server.name);
      runtime.tools = (listed.tools ?? []).map((t) => ({
        serverId: server.id,
        serverName: server.name,
        name: t.name,
        qualifiedName: `${prefix}__${t.name}`,
        description: t.description ?? "",
        inputSchema: t.inputSchema ?? {
          type: "object",
          properties: {}
        }
      }));
      runtime.state = "connected";
      runtime.error = null;
    } catch (err) {
      runtime.state = "error";
      runtime.error = err instanceof Error ? err.message : String(err);
      try {
        await transport.close();
      } catch {
      }
    }
    return {
      server: this.db.getMcpServer(serverId) ?? server,
      state: runtime.state,
      error: runtime.error,
      tools: runtime.tools
    };
  }
  async disconnectServer(serverId) {
    const conn = this.connections.get(serverId);
    if (conn) {
      try {
        await conn.client.close();
      } catch {
      }
      try {
        await conn.transport.close();
      } catch {
      }
      this.connections.delete(serverId);
    }
    const server = this.db.getMcpServer(serverId);
    if (!server) {
      throw new Error(`MCP server not found: ${serverId}`);
    }
    return {
      server,
      state: "disconnected",
      error: null,
      tools: []
    };
  }
  async disconnectAll() {
    const ids = [...this.connections.keys()];
    await Promise.all(ids.map((id) => this.disconnectServer(id)));
  }
  getActiveTools() {
    const servers = new Map(this.db.listMcpServers().map((s) => [s.id, s]));
    const tools = [];
    for (const [serverId, conn] of this.connections.entries()) {
      const server = servers.get(serverId);
      if (!server || !server.enabled || conn.state !== "connected") continue;
      tools.push(...conn.tools);
    }
    return tools;
  }
  findTool(qualifiedName) {
    const servers = new Map(this.db.listMcpServers().map((s) => [s.id, s]));
    for (const [serverId, conn] of this.connections.entries()) {
      const server = servers.get(serverId);
      if (!server || !server.enabled || conn.state !== "connected") continue;
      const tool = conn.tools.find(
        (t) => t.qualifiedName === qualifiedName || t.name === qualifiedName
      );
      if (tool) {
        return { server, tool };
      }
    }
    return null;
  }
  async callTool(qualifiedName, args) {
    const started = Date.now();
    const match = this.findTool(qualifiedName);
    if (!match) {
      return {
        ok: false,
        output: `MCP tool '${qualifiedName}' is not connected or enabled.`,
        isError: true,
        durationMs: Date.now() - started
      };
    }
    const conn = this.connections.get(match.server.id);
    if (!conn || conn.state !== "connected") {
      return {
        ok: false,
        output: `MCP server '${match.server.name}' is not connected.`,
        isError: true,
        durationMs: Date.now() - started
      };
    }
    try {
      const res = await conn.client.callTool({
        name: match.tool.name,
        arguments: args
      });
      const content = Array.isArray(res.content) ? res.content : [];
      const textParts = content.map((item) => {
        if (item && typeof item === "object" && "text" in item && typeof item.text === "string") {
          return item.text;
        }
        return JSON.stringify(item);
      });
      const output = textParts.join("\n") || JSON.stringify(res);
      const isError = Boolean(res.isError);
      return {
        ok: !isError,
        output,
        isError,
        durationMs: Date.now() - started
      };
    } catch (err) {
      return {
        ok: false,
        output: err instanceof Error ? err.message : String(err),
        isError: true,
        durationMs: Date.now() - started
      };
    }
  }
  importClaudeDesktopJson(rawJson) {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== "object" || !parsed.mcpServers || typeof parsed.mcpServers !== "object") {
      throw new Error('Invalid config: expected top-level "mcpServers" object');
    }
    const serverIds = [];
    for (const [name, entry] of Object.entries(parsed.mcpServers)) {
      if (!entry || typeof entry !== "object") continue;
      if (typeof entry.url === "string" && entry.url.trim()) {
        const saved = this.db.upsertMcpServer({
          name,
          transport: "streamable_http",
          config: {
            url: entry.url.trim(),
            headers: entry.headers
          }
        });
        serverIds.push(saved.id);
      } else if (typeof entry.command === "string" && entry.command.trim()) {
        const saved = this.db.upsertMcpServer({
          name,
          transport: "stdio",
          config: {
            command: entry.command.trim(),
            args: Array.isArray(entry.args) ? entry.args.map(String) : [],
            env: entry.env,
            cwd: entry.cwd
          }
        });
        serverIds.push(saved.id);
      }
    }
    return {
      importedCount: serverIds.length,
      serverIds
    };
  }
  detectLocalClaudeDesktopConfig() {
    const configPath = process.platform === "win32" ? node_path.join(process.env.APPDATA || node_path.join(node_os.homedir(), "AppData", "Roaming"), "Claude", "claude_desktop_config.json") : process.platform === "darwin" ? node_path.join(node_os.homedir(), "Library", "Application Support", "Claude", "claude_desktop_config.json") : node_path.join(node_os.homedir(), ".config", "Claude", "claude_desktop_config.json");
    if (!node_fs.existsSync(configPath)) {
      return { found: false, path: configPath, rawJson: null };
    }
    try {
      const rawJson = node_fs.readFileSync(configPath, "utf-8");
      return { found: true, path: configPath, rawJson };
    } catch {
      return { found: false, path: configPath, rawJson: null };
    }
  }
  requestApproval(approvalId, signal) {
    if (signal.aborted) {
      return Promise.resolve("deny");
    }
    return new Promise((resolve) => {
      const onAbort = () => {
        this.pendingApprovals.delete(approvalId);
        resolve("deny");
      };
      signal.addEventListener("abort", onAbort, { once: true });
      this.pendingApprovals.set(approvalId, {
        resolve: (decision) => {
          signal.removeEventListener("abort", onAbort);
          resolve(decision);
        },
        cleanup: () => {
          signal.removeEventListener("abort", onAbort);
        }
      });
    });
  }
  resolveApproval(approvalId, decision) {
    const pending = this.pendingApprovals.get(approvalId);
    if (!pending) return false;
    this.pendingApprovals.delete(approvalId);
    pending.resolve(decision);
    return true;
  }
}
const TOOL_CALL_REGEX = /<switchboard_tool_call\s+([^>]*)>([\s\S]*?)<\/switchboard_tool_call>/gi;
function parseToolNameAttr(attrString) {
  const match = attrString.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  const raw = (match?.[1] ?? match?.[2] ?? "").trim();
  return raw || null;
}
function buildMcpToolsSystemPrompt(tools) {
  if (tools.length === 0) return "";
  const toolDescriptions = tools.map((tool) => {
    const schemaStr = JSON.stringify(tool.inputSchema ?? { type: "object", properties: {} });
    return `- ${tool.qualifiedName}: ${tool.description || "No description"} | schema=${schemaStr}`;
  }).join("\n");
  return [
    "## Connected MCP Plugin Tools",
    "You may invoke any connected tool below by emitting one or more tags in this exact format:",
    '<switchboard_tool_call name="TOOL_NAME">{"arg": "value"}</switchboard_tool_call>',
    "When you emit tool calls, wait for their results before giving your final answer.",
    toolDescriptions
  ].join("\n");
}
function parseToolCalls(text) {
  const toolCalls = [];
  let cleanedText = text.replace(
    TOOL_CALL_REGEX,
    (_full, attrRaw, bodyRaw) => {
      const qualifiedName = parseToolNameAttr(attrRaw);
      if (!qualifiedName) return "";
      let args = {};
      const trimmedBody = bodyRaw.trim();
      if (trimmedBody) {
        try {
          const parsed = JSON.parse(trimmedBody);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            args = parsed;
          }
        } catch {
          args = { raw: trimmedBody };
        }
      }
      toolCalls.push({
        id: node_crypto.randomUUID(),
        qualifiedName,
        args
      });
      return "";
    }
  );
  cleanedText = cleanedText.replace(/\n{3,}/g, "\n\n").trim();
  return { cleanedText, toolCalls };
}
const FILE_PATH_REGEX = /(?<![A-Za-z0-9_])[A-Za-z]:[\\/](?!\/)[^\s"'`<>|]+|(?:src|tests|electron|shared|app|lib|components)\/[A-Za-z0-9_.\-/]+/g;
function sanitizeTextForHandoff(text, maxChars) {
  if (!text) return "";
  let cleaned = text.replace(/!\[[^\]]*\]\([^)]+\)/g, "").replace(/data:image\/[^\s)]+/gi, "").replace(/https?:\/\/[^\s)>\]"']+/gi, (url) => {
    if (url.length <= 100) return url;
    try {
      const parsed = new URL(url);
      return `${parsed.origin}/...`;
    } catch {
      return `${url.slice(0, 60)}...`;
    }
  }).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (maxChars && cleaned.length > maxChars) {
    cleaned = `${cleaned.slice(0, Math.max(0, maxChars - 3)).trimEnd()}...`;
  }
  return cleaned;
}
function extractTextFromMessage(msg) {
  return msg.blocks.map((block) => {
    if (block.type === "text") return block.text;
    if (block.type === "thinking") return `[thinking] ${block.text}`;
    if (block.type === "tool_use") return `[tool:${block.name}] ${JSON.stringify(block.input)}`;
    if (block.type === "tool_result") return `[tool_result] ${block.output}`;
    if (block.type === "artifact_ref") return `[artifact:${block.title} v${block.version}]`;
    if (block.type === "switch_notice") {
      return `[switched ${block.fromModel} -> ${block.toModel}: ${block.reason}]`;
    }
    return "";
  }).filter(Boolean).join("\n");
}
function uniquePush(target, item, maxItems) {
  const clean = item.trim();
  if (!clean || target.includes(clean)) return;
  if (target.length < maxItems) {
    target.push(clean);
  }
}
class SharedMemoryEngine {
  constructor(db2) {
    this.db = db2;
  }
  estimateTokens(text) {
    if (!text) return 0;
    return Math.ceil(text.length / 4);
  }
  updateRollingStateExtractive(threadId) {
    const messages = this.db.listMessages(threadId, 200);
    const existing = this.db.getThreadState(threadId);
    const state = existing?.summary ? {
      goal: existing.summary.goal,
      decisions: [...existing.summary.decisions],
      completedSteps: [...existing.summary.completedSteps],
      pendingSteps: [...existing.summary.pendingSteps],
      activeArtifacts: [...existing.summary.activeArtifacts],
      touchedFiles: existing.summary.touchedFiles.filter((f) => !f.includes("://")),
      keyFacts: [...existing.summary.keyFacts],
      previousModels: [...existing.summary.previousModels]
    } : {
      goal: "",
      decisions: [],
      completedSteps: [],
      pendingSteps: [],
      activeArtifacts: [],
      touchedFiles: [],
      keyFacts: [],
      previousModels: []
    };
    const lastProcessedIndex = existing?.lastSummarizedMsgId ? messages.findIndex((m) => m.id === existing.lastSummarizedMsgId) : -1;
    const deltaMessages = lastProcessedIndex >= 0 ? messages.slice(lastProcessedIndex + 1) : messages;
    for (const msg of deltaMessages) {
      const text = extractTextFromMessage(msg);
      if (msg.role === "user" && !state.goal) {
        const firstLine = text.split(/\r?\n/)[0]?.trim() ?? "";
        state.goal = firstLine.slice(0, 240);
      }
      if (msg.providerId || msg.modelId) {
        const modelLabel = [msg.providerId, msg.modelId].filter(Boolean).join(":");
        uniquePush(state.previousModels, modelLabel, 12);
      }
      for (const block of msg.blocks) {
        if (block.type === "artifact_ref") {
          uniquePush(state.activeArtifacts, `${block.title} (v${block.version})`, 10);
        }
      }
      const fileMatches = sanitizeTextForHandoff(text).match(FILE_PATH_REGEX) ?? [];
      for (const match of fileMatches) {
        uniquePush(state.touchedFiles, match, 15);
      }
      const lines = text.split(/\r?\n/);
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        if (/^(?:decision|decided|constraint|requirement|architecture):/i.test(line)) {
          uniquePush(state.decisions, line.slice(0, 200), 12);
        } else if (/^(?:done|completed|implemented|verified):/i.test(line)) {
          uniquePush(state.completedSteps, line.slice(0, 200), 12);
        } else if (/^(?:todo|next|pending|remaining):/i.test(line)) {
          uniquePush(state.pendingSteps, line.slice(0, 200), 12);
        } else if (/^(?:fact|note|important):/i.test(line)) {
          uniquePush(state.keyFacts, line.slice(0, 200), 12);
        }
      }
    }
    const lastMsgId = messages[messages.length - 1]?.id ?? existing?.lastSummarizedMsgId ?? null;
    this.db.upsertThreadState(threadId, state, lastMsgId);
    return state;
  }
  compileContextForTarget(options) {
    const thread = this.db.getThread(options.threadId);
    const allMessages = this.db.listMessages(options.threadId, 200);
    const existingState = this.db.getThreadState(options.threadId);
    const lastMsgId = allMessages[allMessages.length - 1]?.id ?? null;
    const handoffState = !existingState || existingState.lastSummarizedMsgId !== lastMsgId ? this.updateRollingStateExtractive(options.threadId) : existingState.summary;
    const pinnedMemories = this.db.listPinnedMemories(8);
    const ftsMatches = this.db.searchMemoriesFts(options.currentPrompt, 8, "OR");
    const seenMemoryIds = /* @__PURE__ */ new Set();
    const retrievedMemories = [];
    for (const mem of [...pinnedMemories, ...ftsMatches]) {
      if (seenMemoryIds.has(mem.id)) continue;
      seenMemoryIds.add(mem.id);
      retrievedMemories.push(mem);
      if (retrievedMemories.length >= 10) break;
    }
    const historyBudget = Math.max(1024, Math.floor(options.targetContextWindow * 0.65));
    const maxRecent = options.maxRecentMessages ?? 20;
    const selectedReversed = [];
    let historyTokens = 0;
    for (let i = allMessages.length - 1; i >= 0; i--) {
      if (selectedReversed.length >= maxRecent) break;
      const msg = allMessages[i];
      const msgText = extractTextFromMessage(msg);
      const msgTokens = this.estimateTokens(msgText) + 12;
      if (historyTokens + msgTokens > historyBudget && selectedReversed.length > 0) {
        break;
      }
      selectedReversed.push(msg);
      historyTokens += msgTokens;
    }
    const recentMessages = selectedReversed.reverse();
    const omittedMessagesCount = Math.max(0, allMessages.length - recentMessages.length);
    const includeHandoffSummary = Boolean(options.switchingFromModelKey) || omittedMessagesCount > 0;
    const systemSections = [
      `You are continuing thread "${thread?.title ?? options.threadId}" on model ${options.targetModelKey}.`,
      'When generating standalone deliverables (HTML apps, SVG graphics, Mermaid diagrams, Markdown docs, or substantial files), wrap them in <switchboard_artifact title="Descriptive Title" type="html|svg|mermaid|markdown|code" language="..."></switchboard_artifact> so Switchboard renders and versions them in the Artifacts panel.'
    ];
    const threadArtifacts = this.db.listArtifactsByThread(options.threadId);
    if (threadArtifacts.length > 0) {
      systemSections.push(
        "## Active Thread Artifacts\n" + threadArtifacts.map(
          (a) => `- id="${a.id}" title="${a.title}" type=${a.artifactType} (currently v${a.currentVersion}) — reuse the same title or id to create v${a.currentVersion + 1}`
        ).join("\n")
      );
    }
    if (retrievedMemories.length > 0) {
      systemSections.push(
        "## Shared Persistent Memory Pool\n" + retrievedMemories.map((m) => `- [${m.scope}${m.pinned ? ", pinned" : ""}] ${m.content}`).join("\n")
      );
    }
    if (includeHandoffSummary) {
      const stateLines = [];
      if (options.switchingFromModelKey) {
        stateLines.push(`- Handoff Reason: Continuing seamlessly after ${options.switchingFromModelKey}`);
      }
      if (handoffState.goal) stateLines.push(`- Goal: ${handoffState.goal.slice(0, 160)}`);
      if (handoffState.decisions.length > 0) {
        stateLines.push(
          `- Decisions: ${handoffState.decisions.slice(-5).map((d) => d.slice(0, 140)).join(" | ")}`
        );
      }
      if (handoffState.completedSteps.length > 0) {
        stateLines.push(
          `- Completed: ${handoffState.completedSteps.slice(-5).map((c) => c.slice(0, 140)).join(" | ")}`
        );
      }
      if (handoffState.pendingSteps.length > 0) {
        stateLines.push(
          `- Pending: ${handoffState.pendingSteps.slice(-5).map((p) => p.slice(0, 140)).join(" | ")}`
        );
      }
      if (handoffState.activeArtifacts.length > 0) {
        stateLines.push(`- Artifacts: ${handoffState.activeArtifacts.slice(-6).join(", ")}`);
      }
      if (handoffState.touchedFiles.length > 0) {
        stateLines.push(`- Files: ${handoffState.touchedFiles.slice(0, 6).join(", ")}`);
      }
      if (handoffState.previousModels.length > 0) {
        stateLines.push(`- Prior Models in Thread: ${handoffState.previousModels.slice(-6).join(" -> ")}`);
      }
      if (omittedMessagesCount > 0) {
        stateLines.push(`- Omitted Earlier Turns: ${omittedMessagesCount} (compressed above)`);
      }
      if (stateLines.length > 0) {
        systemSections.push("## Thread Continuity Handoff\n" + stateLines.join("\n"));
      }
    }
    const systemContext = systemSections.join("\n\n");
    const compactTranscriptMessages = recentMessages.slice(-6);
    const recentTranscript = compactTranscriptMessages.map(
      (m) => `**${m.role.toUpperCase()}**${m.modelId ? ` (${m.modelId})` : ""}: ${sanitizeTextForHandoff(extractTextFromMessage(m), 400)}`
    ).join("\n\n");
    const handoffMarkdown = [
      `# Switchboard Context Handoff -> ${options.targetModelKey}`,
      systemContext,
      recentTranscript ? `## Recent Turns (${compactTranscriptMessages.length})
${recentTranscript}` : "",
      options.currentPrompt.trim() ? `## Current Request
${options.currentPrompt.trim()}` : ""
    ].filter(Boolean).join("\n\n");
    const estimatedTokens = this.estimateTokens(systemContext) + historyTokens + this.estimateTokens(options.currentPrompt);
    return {
      threadId: options.threadId,
      targetModelKey: options.targetModelKey,
      systemContext,
      recentMessages,
      omittedMessagesCount,
      handoffState,
      retrievedMemories,
      estimatedTokens,
      handoffMarkdown
    };
  }
}
class ProviderExecutionError extends Error {
  providerId;
  modelKey;
  httpStatus;
  headers;
  isQuotaError;
  isAuthError;
  isUnavailable;
  constructor(message, options) {
    super(message);
    this.name = "ProviderExecutionError";
    this.providerId = options.providerId;
    this.modelKey = options.modelKey;
    this.httpStatus = options.httpStatus;
    this.headers = options.headers;
    this.isQuotaError = Boolean(options.isQuotaError);
    this.isAuthError = Boolean(options.isAuthError);
    this.isUnavailable = Boolean(options.isUnavailable);
  }
}
function extractMessagePlainText(msg) {
  return msg.blocks.map((block) => {
    if (block.type === "text") return block.text;
    if (block.type === "tool_result") return block.output;
    if (block.type === "artifact_ref") return `[Artifact: ${block.title} v${block.version}]`;
    if (block.type === "attachment") return `[Attachment: ${block.name}]`;
    return "";
  }).filter(Boolean).join("\n");
}
const ONE_MINUTE_MS = 6e4;
const ONE_HOUR_MS = 36e5;
const ONE_DAY_MS = 864e5;
function parseDurationToMs(raw) {
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.ceil(Number(trimmed) * 1e3);
  }
  let totalMs = 0;
  let matched = false;
  const hours = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/);
  if (hours) {
    totalMs += Number(hours[1]) * ONE_HOUR_MS;
    matched = true;
  }
  const mins = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)(?!s)/);
  if (mins) {
    totalMs += Number(mins[1]) * ONE_MINUTE_MS;
    matched = true;
  }
  const secs = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)/);
  if (secs) {
    totalMs += Number(secs[1]) * 1e3;
    matched = true;
  }
  return matched ? Math.max(1e3, Math.ceil(totalMs)) : null;
}
function normalizeHeaders(headers) {
  const out = {};
  if (!headers) return out;
  for (const [k, v] of Object.entries(headers)) {
    if (typeof v === "string" && v.trim()) {
      out[k.toLowerCase()] = v.trim();
    }
  }
  return out;
}
function parseQuotaError(errorText, headers, now = Date.now()) {
  const h = normalizeHeaders(headers);
  const retryAfter = h["retry-after"];
  const resetRequests = h["x-ratelimit-reset-requests"] ?? h["x-ratelimit-reset"];
  if (retryAfter) {
    const durationMs = parseDurationToMs(retryAfter);
    if (durationMs !== null) {
      return {
        isQuotaError: true,
        status: durationMs >= ONE_HOUR_MS ? "exhausted" : "cooldown",
        resetAt: now + durationMs,
        reason: `HTTP Retry-After (${retryAfter})`
      };
    }
    const parsedDate = Date.parse(retryAfter);
    if (!Number.isNaN(parsedDate) && parsedDate > now) {
      return {
        isQuotaError: true,
        status: parsedDate - now >= ONE_HOUR_MS ? "exhausted" : "cooldown",
        resetAt: parsedDate,
        reason: `HTTP Retry-After (${retryAfter})`
      };
    }
  }
  if (resetRequests) {
    const durationMs = parseDurationToMs(resetRequests);
    if (durationMs !== null) {
      return {
        isQuotaError: true,
        status: durationMs >= ONE_HOUR_MS ? "exhausted" : "cooldown",
        resetAt: now + durationMs,
        reason: `Rate limit reset header (${resetRequests})`
      };
    }
  }
  const lower = errorText.toLowerCase();
  const isQuotaPattern = /\b429\b/.test(lower) || lower.includes("resource_exhausted") || lower.includes("rate_limit") || lower.includes("rate limit") || lower.includes("quota exceeded") || lower.includes("too many requests") || lower.includes("hit your limit") || lower.includes("usage limit") || lower.includes("resets in");
  if (!isQuotaPattern) {
    return {
      isQuotaError: false,
      status: "cooldown",
      resetAt: now,
      reason: ""
    };
  }
  const durationPhrase = errorText.match(
    /(?:resets?\s+in|try\s+again\s+in|wait|retry\s+after)\s+([0-9]+\s*(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)(?:\s*[0-9]+\s*(?:minutes?|mins?|m|seconds?|secs?|s))?)/i
  );
  if (durationPhrase?.[1]) {
    const ms = parseDurationToMs(durationPhrase[1]);
    if (ms !== null) {
      return {
        isQuotaError: true,
        status: ms >= ONE_HOUR_MS ? "exhausted" : "cooldown",
        resetAt: now + ms,
        reason: `Limit reached (${durationPhrase[0]})`
      };
    }
  }
  const isDailyOrSessionLimit = lower.includes("daily") || lower.includes("per day") || lower.includes("hit your limit") || lower.includes("usage limit");
  return {
    isQuotaError: true,
    status: isDailyOrSessionLimit ? "exhausted" : "cooldown",
    resetAt: now + (isDailyOrSessionLimit ? ONE_HOUR_MS : ONE_MINUTE_MS),
    reason: errorText.slice(0, 140) || "Rate limit / quota reached"
  };
}
class QuotaLedger {
  constructor(db2) {
    this.db = db2;
  }
  refreshExpiredCooldowns(now = Date.now()) {
    const models = this.db.listProviderModels();
    const recovered = [];
    for (const model of models) {
      if ((model.status === "cooldown" || model.status === "exhausted") && model.cooldownUntil !== null && model.cooldownUntil <= now) {
        this.db.updateProviderModelHealth(model.modelKey, "healthy", null);
        this.db.insertQuotaEvent({
          modelKey: model.modelKey,
          eventType: "cooldown_cleared",
          details: "Cooldown window expired automatically",
          createdAt: now
        });
        recovered.push(model.modelKey);
      }
    }
    return recovered;
  }
  recordRequest(modelKey, inputTokens = 0, outputTokens = 0, now = Date.now()) {
    const model = this.db.getProviderModel(modelKey);
    if (!model) {
      throw new Error(`Provider model not found: ${modelKey}`);
    }
    this.db.insertQuotaEvent({
      modelKey,
      eventType: "request",
      details: JSON.stringify({ inputTokens, outputTokens }),
      createdAt: now
    });
    const rpmUsed = this.db.countQuotaEventsSince(modelKey, "request", now - ONE_MINUTE_MS);
    const rpdUsed = this.db.countQuotaEventsSince(modelKey, "request", now - ONE_DAY_MS);
    if (model.rpdLimit !== null && rpdUsed >= model.rpdLimit) {
      const resetAt = now + ONE_HOUR_MS;
      this.db.updateProviderModelHealth(modelKey, "exhausted", resetAt);
      this.db.insertQuotaEvent({
        modelKey,
        eventType: "exhausted",
        details: `Daily limit reached (${rpdUsed}/${model.rpdLimit})`,
        resetAt,
        createdAt: now
      });
      return;
    }
    if (model.rpmLimit !== null && rpmUsed >= model.rpmLimit) {
      const resetAt = now + ONE_MINUTE_MS;
      this.db.updateProviderModelHealth(modelKey, "cooldown", resetAt);
      this.db.insertQuotaEvent({
        modelKey,
        eventType: "cooldown",
        details: `RPM cap reached (${rpmUsed}/${model.rpmLimit})`,
        resetAt,
        createdAt: now
      });
    }
  }
  reportRateLimit(modelKey, info, now = Date.now()) {
    const model = this.db.getProviderModel(modelKey);
    if (!model) {
      throw new Error(`Provider model not found: ${modelKey}`);
    }
    const parsed = parseQuotaError(info.errorText ?? "", info.headers, now);
    let resetAt = info.resetAt ?? parsed.resetAt;
    if (info.retryAfterSeconds !== void 0) {
      resetAt = now + Math.max(1, info.retryAfterSeconds) * 1e3;
    }
    if (resetAt <= now) {
      resetAt = now + ONE_MINUTE_MS;
    }
    const status = resetAt - now >= ONE_HOUR_MS || parsed.status === "exhausted" ? "exhausted" : "cooldown";
    const reason = info.errorText?.trim() || parsed.reason || "Rate limited";
    this.db.updateProviderModelHealth(modelKey, status, resetAt);
    this.db.insertQuotaEvent({
      modelKey,
      eventType: status === "exhausted" ? "exhausted" : "429",
      details: reason,
      resetAt,
      createdAt: now
    });
  }
  simulateCooldown(modelKey, durationSeconds, reason = "Simulated 429 rate limit", now = Date.now()) {
    const seconds = Math.max(5, Math.min(86400, durationSeconds));
    this.reportRateLimit(
      modelKey,
      {
        retryAfterSeconds: seconds,
        errorText: reason
      },
      now
    );
  }
  clearCooldown(modelKey, now = Date.now()) {
    const model = this.db.getProviderModel(modelKey);
    if (!model) {
      throw new Error(`Provider model not found: ${modelKey}`);
    }
    this.db.updateProviderModelHealth(modelKey, "healthy", null);
    this.db.insertQuotaEvent({
      modelKey,
      eventType: "cooldown_cleared",
      details: "Manually cleared cooldown",
      createdAt: now
    });
  }
  getUsageForModel(modelKey, now = Date.now()) {
    return {
      rpmUsed: this.db.countQuotaEventsSince(modelKey, "request", now - ONE_MINUTE_MS),
      rpdUsed: this.db.countQuotaEventsSince(modelKey, "request", now - ONE_DAY_MS)
    };
  }
  getSnapshot(now = Date.now()) {
    this.refreshExpiredCooldowns(now);
    const providers = this.db.listProviders();
    const providersById = new Map(providers.map((p) => [p.id, p]));
    const rawModels = this.db.listProviderModels();
    const models = rawModels.map((model) => {
      const provider = providersById.get(model.providerId);
      const { rpmUsed, rpdUsed } = this.getUsageForModel(model.modelKey, now);
      const cooldownRemainingSec = model.cooldownUntil && model.cooldownUntil > now ? Math.ceil((model.cooldownUntil - now) / 1e3) : 0;
      return {
        ...model,
        providerName: provider?.displayName ?? model.providerId,
        providerKind: provider?.kind ?? "free_endpoint",
        providerVendor: provider?.vendor ?? "google",
        providerEnabled: provider?.enabled ?? false,
        rpmUsed,
        rpdUsed,
        cooldownRemainingSec
      };
    });
    const programmatic = models.filter((m) => m.providerKind !== "web_tab");
    const healthyProgrammatic = programmatic.filter(
      (m) => m.providerEnabled && m.status === "healthy"
    ).length;
    const cooldownOrExhausted = programmatic.filter(
      (m) => m.status === "cooldown" || m.status === "exhausted"
    ).length;
    const enabledWebTabs = providers.filter((p) => p.kind === "web_tab" && p.enabled).length;
    return {
      providers,
      models,
      summary: {
        totalProgrammatic: programmatic.length,
        healthyProgrammatic,
        cooldownOrExhausted,
        enabledWebTabs
      },
      generatedAt: now
    };
  }
}
class ConversationOrchestrator {
  constructor(db2, registry, router, quotaLedger, memoryEngine, mcpHost2, codeAgent) {
    this.db = db2;
    this.registry = registry;
    this.router = router;
    this.quotaLedger = quotaLedger;
    this.memoryEngine = memoryEngine;
    this.mcpHost = mcpHost2;
    this.codeAgent = codeAgent;
  }
  activeRequests = /* @__PURE__ */ new Map();
  completionPromises = /* @__PURE__ */ new Map();
  localPendingApprovals = /* @__PURE__ */ new Map();
  resolveLocalApproval(approvalId, decision) {
    const resolver = this.localPendingApprovals.get(approvalId);
    if (!resolver) return false;
    this.localPendingApprovals.delete(approvalId);
    resolver(decision);
    return true;
  }
  requestToolApproval(approvalId, signal) {
    if (this.mcpHost) {
      return this.mcpHost.requestApproval(approvalId, signal);
    }
    if (signal.aborted) {
      return Promise.resolve("deny");
    }
    return new Promise((resolve) => {
      const onAbort = () => {
        this.localPendingApprovals.delete(approvalId);
        resolve("deny");
      };
      signal.addEventListener("abort", onAbort, { once: true });
      this.localPendingApprovals.set(approvalId, (decision) => {
        signal.removeEventListener("abort", onAbort);
        resolve(decision);
      });
    });
  }
  async sendMessage(input, emit) {
    const rawPrompt = (input.prompt ?? "").trim();
    const attachments = input.attachments ?? [];
    if (!rawPrompt && attachments.length === 0) {
      throw new Error("Prompt cannot be empty");
    }
    const prompt = rawPrompt || "Please analyze the attached file(s).";
    const userBlocks = [];
    if (rawPrompt) {
      userBlocks.push({ type: "text", text: rawPrompt });
    }
    for (const att of attachments) {
      const previewDataUrl = att.dataBase64.length <= 14e6 ? `data:${att.mimeType};base64,${att.dataBase64}` : null;
      userBlocks.push({
        type: "attachment",
        id: att.id,
        name: att.name,
        mimeType: att.mimeType,
        size: att.size,
        kind: att.kind,
        previewDataUrl
      });
    }
    const titleSeed = rawPrompt || (attachments.length > 0 ? `Attached: ${attachments.map((a) => a.name).join(", ")}` : "New Conversation");
    const isTemporary = Boolean(input.temporary);
    let priorMessages;
    let userMessage;
    let threadMode = "chat";
    let profile = input.profile ?? "smart_stretcher";
    let pinnedModelKey = input.pinnedModelKey ?? null;
    let workspacePath = input.workspacePath ?? null;
    if (isTemporary) {
      const now = Date.now();
      priorMessages = (input.ephemeralHistory ?? []).map((item, idx) => ({
        id: `temp-hist-${now}-${idx}`,
        threadId: input.threadId,
        role: item.role,
        blocks: [{ type: "text", text: item.text }],
        providerId: item.providerId ?? null,
        modelId: item.modelId ?? null,
        routingReason: null,
        inputTokens: 0,
        outputTokens: 0,
        createdAt: now - (input.ephemeralHistory?.length ?? 0) + idx
      }));
      userMessage = {
        id: node_crypto.randomUUID(),
        threadId: input.threadId,
        role: "user",
        blocks: userBlocks,
        providerId: null,
        modelId: null,
        routingReason: null,
        inputTokens: this.memoryEngine.estimateTokens(prompt),
        outputTokens: 0,
        createdAt: now
      };
    } else {
      const thread = this.db.getThread(input.threadId);
      if (!thread) {
        throw new Error(`Thread not found: ${input.threadId}`);
      }
      priorMessages = this.db.listMessages(input.threadId, 200);
      userMessage = this.db.appendMessage({
        threadId: input.threadId,
        role: "user",
        blocks: userBlocks,
        inputTokens: this.memoryEngine.estimateTokens(prompt)
      });
      if (priorMessages.length === 0 && (thread.title === "New Conversation" || thread.title === "Untitled Workspace")) {
        const compactTitle = titleSeed.replace(/\s+/g, " ").slice(0, 52);
        if (compactTitle) {
          this.db.renameThread(thread.id, compactTitle);
        }
      }
      threadMode = thread.mode;
      profile = input.profile ?? thread.routingProfile;
      pinnedModelKey = input.pinnedModelKey ?? thread.pinnedModelKey;
      workspacePath = input.workspacePath ?? thread.workspacePath ?? null;
    }
    const requestId = node_crypto.randomUUID();
    const controller = new AbortController();
    this.activeRequests.set(requestId, controller);
    const runPromise = this.executeTurn({
      requestId,
      threadId: input.threadId,
      threadMode,
      prompt,
      profile,
      pinnedModelKey,
      workspacePath,
      temporary: isTemporary,
      attachments,
      codePermissionMode: input.codePermissionMode ?? "ask",
      codeExecutionEngine: input.codeExecutionEngine ?? "universal",
      nativeCliProviderId: input.nativeCliProviderId ?? null,
      priorMessageCount: priorMessages.length,
      priorMessages,
      signal: controller.signal,
      emit
    }).finally(() => {
      this.activeRequests.delete(requestId);
      this.completionPromises.delete(requestId);
    });
    this.completionPromises.set(requestId, runPromise);
    return {
      requestId,
      userMessage
    };
  }
  async waitForRequest(requestId) {
    const pending = this.completionPromises.get(requestId);
    if (pending) {
      await pending;
    }
  }
  abort(requestId) {
    const controller = this.activeRequests.get(requestId);
    if (!controller) return false;
    controller.abort();
    return true;
  }
  async executeWorkspaceTool(params) {
    if (!this.codeAgent) {
      return { output: "CodeAgentService is unavailable.", isError: true };
    }
    const {
      qualifiedName,
      args,
      threadId,
      workspacePath,
      authoredByModel,
      requestId,
      signal,
      emit
    } = params;
    try {
      if (qualifiedName === "workspace__list_files") {
        const files = this.codeAgent.listFlatFiles(workspacePath, 200);
        return {
          output: files.length > 0 ? files.join("\n") : "(empty workspace)",
          isError: false
        };
      }
      if (qualifiedName === "workspace__read_file") {
        const res = this.codeAgent.readFile(
          workspacePath,
          String(args.path ?? ""),
          typeof args.startLine === "number" ? args.startLine : void 0,
          typeof args.endLine === "number" ? args.endLine : void 0
        );
        return {
          output: `File: ${res.relativePath}${res.truncated ? " (truncated)" : ""}
${res.content}`,
          isError: false
        };
      }
      if (qualifiedName === "workspace__search_files") {
        const hits = this.codeAgent.searchFiles(
          workspacePath,
          String(args.query ?? ""),
          typeof args.extension === "string" ? args.extension : void 0
        );
        return {
          output: hits.length > 0 ? hits.map((h) => `${h.relativePath}:${h.line}: ${h.text}`).join("\n") : "No matches found.",
          isError: false
        };
      }
      if (qualifiedName === "workspace__write_file") {
        const change = this.codeAgent.writeFileWithSnapshot({
          threadId,
          workspaceRoot: workspacePath,
          relPath: String(args.path ?? ""),
          content: String(args.content ?? ""),
          authoredByModel
        });
        emit({ type: "code_file_changed", requestId, threadId, change });
        return {
          output: `Wrote ${change.relativePath} (+${change.addedCount} / -${change.removedCount})`,
          isError: false
        };
      }
      if (qualifiedName === "workspace__edit_file") {
        const change = this.codeAgent.editFileWithSnapshot({
          threadId,
          workspaceRoot: workspacePath,
          relPath: String(args.path ?? ""),
          target: String(args.target ?? ""),
          replacement: String(args.replacement ?? ""),
          authoredByModel
        });
        emit({ type: "code_file_changed", requestId, threadId, change });
        return {
          output: `Edited ${change.relativePath} (+${change.addedCount} / -${change.removedCount})`,
          isError: false
        };
      }
      if (qualifiedName === "workspace__run_command") {
        const result = await this.codeAgent.runCommand(
          threadId,
          workspacePath,
          String(args.command ?? ""),
          signal
        );
        emit({ type: "code_command_output", requestId, threadId, result });
        const output = [
          `exitCode=${result.exitCode ?? "null"} (${result.durationMs}ms)`,
          result.stdout ? `STDOUT:
${result.stdout}` : "",
          result.stderr ? `STDERR:
${result.stderr}` : ""
        ].filter(Boolean).join("\n");
        return {
          output,
          isError: result.exitCode !== 0
        };
      }
      return { output: `Unknown workspace tool: ${qualifiedName}`, isError: true };
    } catch (err) {
      return {
        output: err instanceof Error ? err.message : String(err),
        isError: true
      };
    }
  }
  async executeTurn(params) {
    const {
      requestId,
      threadId,
      threadMode,
      prompt,
      pinnedModelKey,
      workspacePath,
      codeExecutionEngine,
      nativeCliProviderId,
      priorMessageCount,
      priorMessages,
      signal,
      emit
    } = params;
    const temporary = Boolean(params.temporary);
    const attachments = params.attachments ?? [];
    const requiresVision = attachments.some((a) => a.kind === "image");
    const attachedChars = attachments.reduce(
      (sum, att) => sum + (att.textContent ? att.textContent.length : 512),
      0
    );
    const profile = params.profile ?? "smart_stretcher";
    let sessionCodePermission = params.codePermissionMode;
    const unavailableKeys = await this.registry.getUnavailableModelKeys();
    const failedKeys = [];
    let failoverNotice = null;
    const lastAssistant = [...priorMessages].reverse().find((m) => m.role === "assistant" && m.providerId && m.modelId);
    const hasPriorFailover = priorMessages.some(
      (m) => m.role === "assistant" && m.blocks.some((b) => b.type === "switch_notice")
    );
    let stickyFallbackProviderId = hasPriorFailover && lastAssistant?.providerId ? lastAssistant.providerId : null;
    let switchingFromModelKey = lastAssistant ? `${lastAssistant.providerId}:${lastAssistant.modelId}` : null;
    const isCodeWorkspaceActive = Boolean(threadMode === "code" && workspacePath && this.codeAgent);
    const isNativeCliDelegation = Boolean(
      isCodeWorkspaceActive && codeExecutionEngine === "native_cli" && nativeCliProviderId
    );
    const expandedPrompt = isCodeWorkspaceActive && workspacePath && this.codeAgent ? this.codeAgent.expandAtFileMentions(workspacePath, prompt) : prompt;
    const mcpTools = this.mcpHost?.getActiveTools() ?? [];
    const workspaceTools = isCodeWorkspaceActive && !isNativeCliDelegation && this.codeAgent ? this.codeAgent.getBuiltInWorkspaceTools() : [];
    const activeTools = [...workspaceTools, ...mcpTools];
    const toolsSystemSection = buildMcpToolsSystemPrompt(activeTools);
    const collectedBlocks = [];
    const toolTranscriptMessages = [];
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    const maxToolRounds = isCodeWorkspaceActive ? 8 : 5;
    const maxAttempts = 12;
    let streamedText = "";
    let streamedThinking = "";
    let lastWebActionTabId = void 0;
    for (let toolRound = 0; toolRound < maxToolRounds; toolRound++) {
      let roundSucceeded = false;
      const roundPrompt = toolRound === 0 ? expandedPrompt : "Use the tool results provided in the conversation above to continue and complete the task.";
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (signal.aborted) {
          emit({ type: "aborted", requestId, threadId, partialMessage: null });
          return;
        }
        let effectiveProfile = profile;
        let effectivePinnedKey = pinnedModelKey;
        if (isNativeCliDelegation && nativeCliProviderId && attempt === 0 && failedKeys.length === 0) {
          const nativeModel = this.db.listProviderModels().find(
            (m) => m.providerId === nativeCliProviderId && m.status === "healthy" && !unavailableKeys.includes(m.modelKey)
          );
          if (nativeModel) {
            effectiveProfile = "manual_pin";
            effectivePinnedKey = nativeModel.modelKey;
          }
        }
        let decision = this.router.selectRoute({
          prompt: roundPrompt,
          profile: effectiveProfile,
          mode: threadMode,
          pinnedModelKey: effectivePinnedKey,
          preferredProviderId: stickyFallbackProviderId,
          attachedChars: toolRound === 0 ? attachedChars : 0,
          threadMessageCount: priorMessageCount + toolTranscriptMessages.length,
          requiresTools: activeTools.length > 0,
          requiresVision: toolRound === 0 && requiresVision,
          excludeModelKeys: [...unavailableKeys, ...failedKeys],
          includeWebTabs: true
        });
        if (!decision.selected && (activeTools.length > 0 || toolRound === 0 && requiresVision)) {
          decision = this.router.selectRoute({
            prompt: roundPrompt,
            profile: effectiveProfile,
            mode: threadMode,
            pinnedModelKey: effectivePinnedKey,
            preferredProviderId: stickyFallbackProviderId,
            attachedChars: toolRound === 0 ? attachedChars : 0,
            threadMessageCount: priorMessageCount + toolTranscriptMessages.length,
            requiresTools: false,
            requiresVision: false,
            excludeModelKeys: [...unavailableKeys, ...failedKeys],
            includeWebTabs: true
          });
        }
        if (!decision.selected) {
          const handoffMarkdown = temporary ? "" : this.memoryEngine.compileContextForTarget({
            threadId,
            currentPrompt: prompt,
            targetModelKey: "web-tab",
            targetContextWindow: 128e3,
            switchingFromModelKey
          }).handoffMarkdown;
          const isExhausted = failedKeys.length > 0 || unavailableKeys.length === 0;
          emit({
            type: "error",
            requestId,
            threadId,
            code: failedKeys.length > 0 ? "all_quotas_exhausted" : "no_providers_configured",
            message: isExhausted ? "All active AI providers hit limits or need verification. Sign in or switch to another Web Tab below to continue with full context." : "No signed-in Web Tabs, CLIs, or free API keys are ready yet. Sign in to Claude.ai, ChatGPT, or Gemini in Web Tabs (no API key needed), or configure a key/CLI in Settings.",
            handoffMarkdown,
            webFallbackSuggestions: decision.webFallbackSuggestions,
            actionTabId: lastWebActionTabId
          });
          return;
        }
        const candidate = decision.selected;
        const adapter = this.registry.getAdapter(candidate.providerId);
        if (!adapter) {
          failedKeys.push(candidate.modelKey);
          continue;
        }
        const isFailoverAttempt = failoverNotice !== null;
        const compiled = temporary ? {
          systemContext: "",
          recentMessages: priorMessages.slice(-8),
          estimatedTokens: this.memoryEngine.estimateTokens(roundPrompt)
        } : this.memoryEngine.compileContextForTarget({
          threadId,
          currentPrompt: roundPrompt,
          targetModelKey: candidate.modelKey,
          targetContextWindow: candidate.contextWindow,
          switchingFromModelKey: switchingFromModelKey && switchingFromModelKey !== candidate.modelKey ? switchingFromModelKey : null
        });
        const workspaceSystemPrefix = isCodeWorkspaceActive && workspacePath ? `Active Coding Workspace: ${workspacePath}
Prefer reading/searching files before editing, and keep changes minimal and clean.` : "";
        const systemContext = [compiled.systemContext, workspaceSystemPrefix, toolsSystemSection].filter(Boolean).join("\n\n");
        emit({
          type: "route_selected",
          requestId,
          threadId,
          candidate,
          classification: decision.classification,
          reasonSummary: decision.reasonSummary,
          isFailover: isFailoverAttempt,
          switchedFrom: failoverNotice?.fromModel ?? null
        });
        streamedText = "";
        streamedThinking = "";
        let confirmedModelId = null;
        try {
          const result = await adapter.streamTurn(
            {
              threadId,
              providerId: candidate.providerId,
              modelId: candidate.modelId,
              modelKey: candidate.modelKey,
              systemContext,
              recentMessages: [...compiled.recentMessages, ...toolTranscriptMessages],
              currentPrompt: roundPrompt,
              workspacePath,
              temporary,
              attachments: toolRound === 0 ? attachments : void 0,
              signal
            },
            (ev) => {
              if (ev.type === "delta") {
                streamedText += ev.text;
                emit({ type: "delta", requestId, threadId, text: ev.text });
              } else if (ev.type === "thinking") {
                streamedThinking += ev.text;
                emit({ type: "thinking", requestId, threadId, text: ev.text });
              } else if (ev.type === "status") {
                emit({ type: "bridge_status", requestId, threadId, status: ev.message });
              } else if (ev.type === "model_confirmed") {
                confirmedModelId = ev.modelId;
                emit({
                  type: "model_confirmed",
                  requestId,
                  threadId,
                  providerId: candidate.providerId,
                  modelId: ev.modelId,
                  displayName: ev.displayName,
                  note: ev.note
                });
              }
            }
          );
          const finalText = result.text || streamedText;
          const finalThinking = result.thinking ?? (streamedThinking || void 0);
          const effectiveModelId = result.actualModelId || confirmedModelId || candidate.modelId;
          const effectiveDisplayName = result.actualModelLabel ? `${result.actualModelLabel} (${candidate.providerName})` : candidate.displayName;
          const effectiveRoutingReason = result.modelSwitchNote ? `${result.modelSwitchNote} • ${decision.reasonSummary}` : decision.reasonSummary;
          this.quotaLedger.recordRequest(
            candidate.modelKey,
            result.inputTokens,
            result.outputTokens
          );
          totalInputTokens += result.inputTokens || compiled.estimatedTokens;
          totalOutputTokens += result.outputTokens || this.memoryEngine.estimateTokens(finalText);
          if (failoverNotice) {
            collectedBlocks.push({
              type: "switch_notice",
              fromModel: failoverNotice.fromModel,
              toModel: effectiveDisplayName,
              reason: failoverNotice.reason
            });
            failoverNotice = null;
          }
          if (finalThinking) {
            collectedBlocks.push({ type: "thinking", text: finalThinking });
          }
          const parsedTools = parseToolCalls(finalText);
          if (parsedTools.toolCalls.length > 0 && (this.mcpHost || isCodeWorkspaceActive) && toolRound < maxToolRounds - 1) {
            if (parsedTools.cleanedText) {
              collectedBlocks.push({ type: "text", text: parsedTools.cleanedText });
            }
            toolTranscriptMessages.push({
              id: node_crypto.randomUUID(),
              threadId,
              role: "assistant",
              blocks: [{ type: "text", text: finalText }],
              providerId: candidate.providerId,
              modelId: candidate.modelId,
              routingReason: decision.reasonSummary,
              inputTokens: 0,
              outputTokens: 0,
              createdAt: Date.now()
            });
            const resultLines = [];
            for (const call of parsedTools.toolCalls) {
              collectedBlocks.push({
                type: "tool_use",
                id: call.id,
                name: call.qualifiedName,
                input: call.args
              });
              let toolOutput = "";
              let toolIsError = false;
              if (call.qualifiedName.startsWith("workspace__") && isCodeWorkspaceActive && workspacePath && this.codeAgent) {
                const isMutating = this.codeAgent.isMutatingWorkspaceTool(call.qualifiedName);
                let approved = !isMutating || sessionCodePermission === "auto_approve";
                if (!approved) {
                  const approvalId = node_crypto.randomUUID();
                  emit({
                    type: "tool_approval_required",
                    requestId,
                    threadId,
                    approvalId,
                    serverId: "workspace",
                    serverName: "Code Workspace",
                    toolName: call.qualifiedName.replace("workspace__", ""),
                    qualifiedName: call.qualifiedName,
                    args: call.args
                  });
                  const decisionVal = await this.requestToolApproval(approvalId, signal);
                  if (decisionVal === "allow_always") {
                    sessionCodePermission = "auto_approve";
                    approved = true;
                  } else if (decisionVal === "allow_once") {
                    approved = true;
                  } else {
                    approved = false;
                  }
                }
                if (!approved) {
                  toolIsError = true;
                  toolOutput = `User denied workspace operation '${call.qualifiedName}'.`;
                } else {
                  emit({
                    type: "tool_call_started",
                    requestId,
                    threadId,
                    toolUseId: call.id,
                    qualifiedName: call.qualifiedName,
                    args: call.args
                  });
                  const wsRes = await this.executeWorkspaceTool({
                    qualifiedName: call.qualifiedName,
                    args: call.args,
                    threadId,
                    workspacePath,
                    authoredByModel: candidate.modelKey,
                    requestId,
                    signal,
                    emit
                  });
                  toolOutput = wsRes.output;
                  toolIsError = wsRes.isError;
                  emit({
                    type: "tool_call_result",
                    requestId,
                    threadId,
                    toolUseId: call.id,
                    qualifiedName: call.qualifiedName,
                    output: toolOutput,
                    isError: toolIsError
                  });
                }
              } else if (this.mcpHost) {
                const match = this.mcpHost.findTool(call.qualifiedName);
                if (!match) {
                  toolIsError = true;
                  toolOutput = `Unknown or disconnected MCP tool: ${call.qualifiedName}`;
                } else if (match.server.permissionMode === "deny") {
                  toolIsError = true;
                  toolOutput = `Execution of '${call.qualifiedName}' denied by server policy.`;
                } else {
                  let approved = match.server.permissionMode === "always_allow";
                  if (!approved) {
                    const approvalId = node_crypto.randomUUID();
                    emit({
                      type: "tool_approval_required",
                      requestId,
                      threadId,
                      approvalId,
                      serverId: match.server.id,
                      serverName: match.server.name,
                      toolName: match.tool.name,
                      qualifiedName: match.tool.qualifiedName,
                      args: call.args
                    });
                    const decisionVal = await this.requestToolApproval(approvalId, signal);
                    if (decisionVal === "allow_always") {
                      this.db.setMcpServerPermissionMode(match.server.id, "always_allow");
                      approved = true;
                    } else if (decisionVal === "allow_once") {
                      approved = true;
                    } else {
                      approved = false;
                    }
                  }
                  if (!approved) {
                    toolIsError = true;
                    toolOutput = `User denied execution of '${call.qualifiedName}'.`;
                  } else {
                    emit({
                      type: "tool_call_started",
                      requestId,
                      threadId,
                      toolUseId: call.id,
                      qualifiedName: match.tool.qualifiedName,
                      args: call.args
                    });
                    const callRes = await this.mcpHost.callTool(match.tool.qualifiedName, call.args);
                    toolOutput = callRes.output;
                    toolIsError = callRes.isError;
                    emit({
                      type: "tool_call_result",
                      requestId,
                      threadId,
                      toolUseId: call.id,
                      qualifiedName: match.tool.qualifiedName,
                      output: toolOutput,
                      isError: toolIsError
                    });
                  }
                }
              } else {
                toolIsError = true;
                toolOutput = `No handler available for tool '${call.qualifiedName}'.`;
              }
              collectedBlocks.push({
                type: "tool_result",
                toolUseId: call.id,
                output: toolOutput,
                isError: toolIsError
              });
              resultLines.push(
                `Tool ${call.qualifiedName} (${toolIsError ? "error" : "ok"}):
${toolOutput}`
              );
            }
            toolTranscriptMessages.push({
              id: node_crypto.randomUUID(),
              threadId,
              role: "user",
              blocks: [{ type: "text", text: resultLines.join("\n\n") }],
              providerId: null,
              modelId: null,
              routingReason: null,
              inputTokens: 0,
              outputTokens: 0,
              createdAt: Date.now()
            });
            switchingFromModelKey = candidate.modelKey;
            roundSucceeded = true;
            break;
          }
          const rawFinal = parsedTools.cleanedText || finalText;
          let savedMessage;
          if (temporary) {
            if (rawFinal) {
              collectedBlocks.push({ type: "text", text: rawFinal });
            }
            savedMessage = {
              id: node_crypto.randomUUID(),
              threadId,
              role: "assistant",
              blocks: collectedBlocks,
              providerId: candidate.providerId,
              modelId: effectiveModelId,
              routingReason: effectiveRoutingReason,
              inputTokens: totalInputTokens,
              outputTokens: totalOutputTokens,
              createdAt: Date.now()
            };
          } else {
            const extracted = extractAndPersistArtifacts(this.db, {
              threadId,
              text: rawFinal,
              authoredByModel: `${candidate.providerId}:${effectiveModelId}`
            });
            if (extracted.cleanedText) {
              collectedBlocks.push({ type: "text", text: extracted.cleanedText });
            }
            for (const ref of extracted.artifactRefs) {
              collectedBlocks.push(ref);
            }
            savedMessage = this.db.appendMessage({
              threadId,
              role: "assistant",
              blocks: collectedBlocks,
              providerId: candidate.providerId,
              modelId: effectiveModelId,
              routingReason: effectiveRoutingReason,
              inputTokens: totalInputTokens,
              outputTokens: totalOutputTokens
            });
            this.memoryEngine.updateRollingStateExtractive(threadId);
          }
          emit({
            type: "done",
            requestId,
            threadId,
            message: savedMessage
          });
          return;
        } catch (err) {
          if (signal.aborted) {
            let partialMessage = null;
            if (streamedText.trim()) {
              if (temporary) {
                partialMessage = {
                  id: node_crypto.randomUUID(),
                  threadId,
                  role: "assistant",
                  blocks: [
                    ...collectedBlocks,
                    { type: "text", text: `${streamedText}

[Generation stopped]` }
                  ],
                  providerId: candidate.providerId,
                  modelId: confirmedModelId || candidate.modelId,
                  routingReason: `${decision.reasonSummary} (aborted)`,
                  inputTokens: totalInputTokens,
                  outputTokens: totalOutputTokens,
                  createdAt: Date.now()
                };
              } else {
                partialMessage = this.db.appendMessage({
                  threadId,
                  role: "assistant",
                  blocks: [
                    ...collectedBlocks,
                    { type: "text", text: `${streamedText}

[Generation stopped]` }
                  ],
                  providerId: candidate.providerId,
                  modelId: confirmedModelId || candidate.modelId,
                  routingReason: `${decision.reasonSummary} (aborted)`
                });
                this.memoryEngine.updateRollingStateExtractive(threadId);
              }
            }
            emit({ type: "aborted", requestId, threadId, partialMessage });
            return;
          }
          const errMessage = err instanceof Error ? err.message : String(err);
          const parsedQuota = parseQuotaError(
            errMessage,
            err instanceof ProviderExecutionError ? err.headers : void 0
          );
          const isQuota = err instanceof ProviderExecutionError && err.isQuotaError || parsedQuota.isQuotaError;
          const isAuth = err instanceof ProviderExecutionError && err.isAuthError;
          if (isQuota) {
            this.quotaLedger.reportRateLimit(candidate.modelKey, {
              errorText: errMessage,
              headers: err instanceof ProviderExecutionError ? err.headers : void 0
            });
          } else if (isAuth) {
            this.db.updateProviderModelHealth(candidate.modelKey, "unauthenticated", null);
          }
          if (candidate.providerKind === "web_tab" && (isAuth || err instanceof ProviderExecutionError && err.isUnavailable)) {
            if (candidate.providerId === "web-claude" || candidate.providerId === "web-chatgpt" || candidate.providerId === "web-gemini") {
              lastWebActionTabId = candidate.providerId;
            }
          }
          const reason = isQuota ? parsedQuota.reason || "Rate limit / quota reached" : isAuth ? "Authentication error" : errMessage.slice(0, 120);
          failedKeys.push(candidate.modelKey);
          if (stickyFallbackProviderId && candidate.providerId === stickyFallbackProviderId) {
            stickyFallbackProviderId = null;
          }
          switchingFromModelKey = candidate.modelKey;
          failoverNotice = {
            fromModel: candidate.displayName,
            reason
          };
          emit({
            type: "failover",
            requestId,
            threadId,
            fromModelKey: candidate.modelKey,
            fromDisplayName: candidate.displayName,
            reason
          });
        }
      }
      if (!roundSucceeded) {
        break;
      }
    }
    const finalRouteCheck = this.router.selectRoute({
      prompt,
      profile,
      mode: threadMode,
      pinnedModelKey,
      threadMessageCount: priorMessageCount + toolTranscriptMessages.length,
      excludeModelKeys: [...unavailableKeys, ...failedKeys]
    });
    const fallbackHandoff = temporary ? "" : this.memoryEngine.compileContextForTarget({
      threadId,
      currentPrompt: prompt,
      targetModelKey: "web-tab",
      targetContextWindow: 128e3,
      switchingFromModelKey
    }).handoffMarkdown;
    emit({
      type: "error",
      requestId,
      threadId,
      code: "all_quotas_exhausted",
      message: "Reached maximum failover attempts across available models.",
      handoffMarkdown: fallbackHandoff,
      webFallbackSuggestions: finalRouteCheck.webFallbackSuggestions,
      actionTabId: lastWebActionTabId
    });
  }
}
const CATALOG_SEED_VERSION = 2;
const CATALOG_SEED_VERSION_KEY = "catalog:seedVersion";
const DEFAULT_PROVIDERS = [
  {
    id: "free-google-aistudio",
    kind: "free_endpoint",
    vendor: "google",
    displayName: "Google AI Studio (Free Tier)",
    enabled: true,
    configJson: JSON.stringify({ baseUrl: "https://generativelanguage.googleapis.com/v1beta" })
  },
  {
    id: "free-github-models",
    kind: "free_endpoint",
    vendor: "github",
    displayName: "OpenAI-Compatible Free Endpoint",
    enabled: true,
    configJson: JSON.stringify({ baseUrl: "https://models.github.ai/inference" })
  },
  {
    id: "cli-claude",
    kind: "cli",
    vendor: "anthropic",
    displayName: "Claude Code CLI (Subscription)",
    enabled: true,
    configJson: JSON.stringify({ command: "claude" })
  },
  {
    id: "cli-codex",
    kind: "cli",
    vendor: "openai",
    displayName: "OpenAI Codex CLI (Subscription)",
    enabled: true,
    configJson: JSON.stringify({ command: "codex" })
  },
  {
    id: "cli-gemini",
    kind: "cli",
    vendor: "google",
    displayName: "Gemini CLI (OAuth / Code Assist)",
    enabled: true,
    configJson: JSON.stringify({ command: "gemini" })
  },
  {
    id: "cli-copilot",
    kind: "cli",
    vendor: "github",
    displayName: "GitHub Copilot CLI (Subscription)",
    enabled: true,
    configJson: JSON.stringify({ command: "copilot" })
  },
  {
    id: "web-claude",
    kind: "web_tab",
    vendor: "anthropic",
    displayName: "Claude Web (Free / Pro Web Tab)",
    enabled: true,
    configJson: JSON.stringify({ url: "https://claude.ai" })
  },
  {
    id: "web-chatgpt",
    kind: "web_tab",
    vendor: "openai",
    displayName: "ChatGPT Web (Free / Plus Web Tab)",
    enabled: true,
    configJson: JSON.stringify({ url: "https://chatgpt.com" })
  },
  {
    id: "web-gemini",
    kind: "web_tab",
    vendor: "google",
    displayName: "Gemini Web (Free Web Tab)",
    enabled: true,
    configJson: JSON.stringify({ url: "https://gemini.google.com" })
  }
];
const DEFAULT_PROVIDER_MODELS = [
  // Google AI Studio Free Tier
  {
    modelKey: "free-google-aistudio:gemini-4-neon",
    providerId: "free-google-aistudio",
    modelId: "gemini-4-neon",
    displayName: "Gemini 4 Neon (AI Studio)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "free_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 5,
    rpdLimit: 100
  },
  {
    modelKey: "free-google-aistudio:gemini-4-hydrogen",
    providerId: "free-google-aistudio",
    modelId: "gemini-4-hydrogen",
    displayName: "Gemini 4 Hydrogen (AI Studio)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "free_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 15,
    rpdLimit: 500
  },
  {
    modelKey: "free-google-aistudio:gemini-3.8-flash",
    providerId: "free-google-aistudio",
    modelId: "gemini-3.8-flash",
    displayName: "Gemini 3.8 Flash (AI Studio)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "free_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 30,
    rpdLimit: 1500
  },
  // OpenAI-Compatible Free Endpoint (Legacy GitHub Models ID preserved)
  {
    modelKey: "free-github-models:openai/gpt-6.2-sol",
    providerId: "free-github-models",
    modelId: "openai/gpt-6.2-sol",
    displayName: "GPT-6.2 Sol (Free Endpoint)",
    contextWindow: 256e3,
    supportsTools: true,
    supportsVision: true,
    costTier: "free_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 10,
    rpdLimit: 50
  },
  {
    modelKey: "free-github-models:openai/gpt-6-luna",
    providerId: "free-github-models",
    modelId: "openai/gpt-6-luna",
    displayName: "GPT-6 Luna (Free Endpoint)",
    contextWindow: 256e3,
    supportsTools: true,
    supportsVision: true,
    costTier: "free_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 20,
    rpdLimit: 200
  },
  // Claude Code CLI (Subscription)
  {
    modelKey: "cli-claude:claude-fable-5-2",
    providerId: "cli-claude",
    modelId: "claude-fable-5-2",
    displayName: "Claude Fable 5.2 (Claude Code)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 15,
    rpdLimit: 80
  },
  {
    modelKey: "cli-claude:claude-opus-5-5",
    providerId: "cli-claude",
    modelId: "claude-opus-5-5",
    displayName: "Claude Opus 5.5 (Claude Code)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 20,
    rpdLimit: 120
  },
  {
    modelKey: "cli-claude:claude-sonnet-5-5",
    providerId: "cli-claude",
    modelId: "claude-sonnet-5-5",
    displayName: "Claude Sonnet 5.5 (Claude Code)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_flagship",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 30,
    rpdLimit: 300
  },
  {
    modelKey: "cli-claude:claude-haiku-5-5",
    providerId: "cli-claude",
    modelId: "claude-haiku-5-5",
    displayName: "Claude Haiku 5.5 (Claude Code)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 50,
    rpdLimit: 800
  },
  // OpenAI Codex CLI (Subscription)
  {
    modelKey: "cli-codex:gpt-6.2-astra",
    providerId: "cli-codex",
    modelId: "gpt-6.2-astra",
    displayName: "GPT-6.2 Astra (Codex CLI)",
    contextWindow: 4e5,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_flagship",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 200
  },
  {
    modelKey: "cli-codex:gpt-6.2-sol",
    providerId: "cli-codex",
    modelId: "gpt-6.2-sol",
    displayName: "GPT-6.2 Sol (Codex CLI)",
    contextWindow: 256e3,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 40,
    rpdLimit: 500
  },
  // Gemini CLI
  {
    modelKey: "cli-gemini:gemini-4-neon",
    providerId: "cli-gemini",
    modelId: "gemini-4-neon",
    displayName: "Gemini 4 Neon (Gemini CLI)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_flagship",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 20,
    rpdLimit: 300
  },
  {
    modelKey: "cli-gemini:gemini-4-carbon",
    providerId: "cli-gemini",
    modelId: "gemini-4-carbon",
    displayName: "Gemini 4 Carbon (Gemini CLI)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 12,
    rpdLimit: 150
  },
  {
    modelKey: "cli-gemini:gemini-4-hydrogen",
    providerId: "cli-gemini",
    modelId: "gemini-4-hydrogen",
    displayName: "Gemini 4 Hydrogen (Gemini CLI)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 60,
    rpdLimit: 1e3
  },
  // GitHub Copilot CLI
  {
    modelKey: "cli-copilot:claude-sonnet-5-5",
    providerId: "cli-copilot",
    modelId: "claude-sonnet-5-5",
    displayName: "Claude Sonnet 5.5 (Copilot CLI)",
    contextWindow: 1e6,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_flagship",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 250
  },
  {
    modelKey: "cli-copilot:gpt-6.2-sol",
    providerId: "cli-copilot",
    modelId: "gpt-6.2-sol",
    displayName: "GPT-6.2 Sol (Copilot CLI)",
    contextWindow: 256e3,
    supportsTools: true,
    supportsVision: true,
    costTier: "subscription_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 40,
    rpdLimit: 600
  },
  // Embedded Web Chat Bridge Models (Claude.ai, ChatGPT, Gemini Web)
  {
    modelKey: "web-claude:claude-fable-5-2",
    providerId: "web-claude",
    modelId: "claude-fable-5-2",
    displayName: "Claude Fable 5.2 (Claude.ai)",
    contextWindow: 1e6,
    supportsTools: false,
    supportsVision: true,
    costTier: "subscription_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 5,
    rpdLimit: 20
  },
  {
    modelKey: "web-claude:claude-opus-5-5",
    providerId: "web-claude",
    modelId: "claude-opus-5-5",
    displayName: "Claude Opus 5.5 (Claude.ai)",
    contextWindow: 1e6,
    supportsTools: false,
    supportsVision: true,
    costTier: "subscription_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 6,
    rpdLimit: 25
  },
  {
    modelKey: "web-claude:claude-sonnet-5-5",
    providerId: "web-claude",
    modelId: "claude-sonnet-5-5",
    displayName: "Claude Sonnet 5.5 (Claude.ai)",
    contextWindow: 1e6,
    supportsTools: false,
    supportsVision: true,
    costTier: "free_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 10,
    rpdLimit: 45
  },
  {
    modelKey: "web-claude:claude-haiku-5-5",
    providerId: "web-claude",
    modelId: "claude-haiku-5-5",
    displayName: "Claude Haiku 5.5 (Claude.ai)",
    contextWindow: 1e6,
    supportsTools: false,
    supportsVision: true,
    costTier: "free_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 18,
    rpdLimit: 120
  },
  {
    modelKey: "web-chatgpt:gpt-6.2-astra",
    providerId: "web-chatgpt",
    modelId: "gpt-6.2-astra",
    displayName: "GPT-6.2 Astra (ChatGPT Web)",
    contextWindow: 4e5,
    supportsTools: false,
    supportsVision: true,
    costTier: "subscription_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 6,
    rpdLimit: 30
  },
  {
    modelKey: "web-chatgpt:gpt-6.2-sol",
    providerId: "web-chatgpt",
    modelId: "gpt-6.2-sol",
    displayName: "GPT-6.2 Sol (ChatGPT Web)",
    contextWindow: 256e3,
    supportsTools: false,
    supportsVision: true,
    costTier: "free_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 12,
    rpdLimit: 60
  },
  {
    modelKey: "web-chatgpt:gpt-6-luna",
    providerId: "web-chatgpt",
    modelId: "gpt-6-luna",
    displayName: "GPT-6 Luna (ChatGPT Web)",
    contextWindow: 256e3,
    supportsTools: false,
    supportsVision: true,
    costTier: "free_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 200
  },
  {
    modelKey: "web-gemini:gemini-4-neon",
    providerId: "web-gemini",
    modelId: "gemini-4-neon",
    displayName: "Gemini 4 Neon (Gemini Web)",
    contextWindow: 1e6,
    supportsTools: false,
    supportsVision: true,
    costTier: "free_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 8,
    rpdLimit: 50
  },
  {
    modelKey: "web-gemini:gemini-4-carbon",
    providerId: "web-gemini",
    modelId: "gemini-4-carbon",
    displayName: "Gemini 4 Carbon (Gemini Web)",
    contextWindow: 1e6,
    supportsTools: false,
    supportsVision: true,
    costTier: "subscription_scarce",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 6,
    rpdLimit: 30
  },
  {
    modelKey: "web-gemini:gemini-4-hydrogen",
    providerId: "web-gemini",
    modelId: "gemini-4-hydrogen",
    displayName: "Gemini 4 Hydrogen (Gemini Web)",
    contextWindow: 1e6,
    supportsTools: false,
    supportsVision: true,
    costTier: "free_generous",
    status: "healthy",
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 250
  }
];
const LEGACY_RETIRED_MODEL_KEYS = [
  "web-claude:claude-web",
  "web-chatgpt:chatgpt-web",
  "web-gemini:gemini-web",
  "free-google-aistudio:gemini-2.5-pro",
  "free-google-aistudio:gemini-2.5-flash",
  "free-google-aistudio:gemini-2.5-flash-lite",
  "free-github-models:openai/gpt-4.1",
  "free-github-models:openai/gpt-4.1-mini",
  "free-github-models:openai/o4-mini",
  "free-github-models:deepseek/DeepSeek-R1",
  "cli-claude:claude-opus-4-5",
  "cli-claude:claude-sonnet-4-5",
  "cli-claude:claude-haiku-4-5",
  "cli-codex:gpt-5",
  "cli-codex:o4-mini",
  "cli-gemini:gemini-2.5-pro",
  "cli-gemini:gemini-2.5-flash",
  "cli-copilot:claude-sonnet-4-5",
  "cli-copilot:gpt-4.1",
  "web-claude:claude-sonnet-4-5",
  "web-claude:claude-opus-4-5",
  "web-claude:claude-haiku-4-5",
  "web-chatgpt:gpt-5",
  "web-chatgpt:o4-mini",
  "web-chatgpt:gpt-4.1-mini",
  "web-gemini:gemini-2.5-pro",
  "web-gemini:gemini-2.5-flash"
];
function readStoredSeedVersion(db2) {
  const raw = db2.getRawAppSetting(CATALOG_SEED_VERSION_KEY);
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}
function seedDefaultProviderCatalog(db2) {
  const storedVersion = readStoredSeedVersion(db2);
  if (storedVersion >= CATALOG_SEED_VERSION && db2.listProviders().length >= DEFAULT_PROVIDERS.length && db2.listProviderModels().length > 0) {
    return;
  }
  for (const provider of DEFAULT_PROVIDERS) {
    db2.upsertProvider(provider, true);
  }
  if (storedVersion < CATALOG_SEED_VERSION) {
    for (const legacyKey of LEGACY_RETIRED_MODEL_KEYS) {
      db2.deleteProviderModel(legacyKey);
    }
    const existingWebTabModels = new Set(
      db2.listProviderModels().filter((m) => m.providerId.startsWith("web-")).map((m) => m.providerId)
    );
    for (const model of DEFAULT_PROVIDER_MODELS) {
      if (model.providerId.startsWith("web-") && existingWebTabModels.has(model.providerId)) {
        continue;
      }
      db2.upsertProviderModel(model, false);
    }
    db2.setRawAppSetting(CATALOG_SEED_VERSION_KEY, JSON.stringify(CATALOG_SEED_VERSION));
    return;
  }
  for (const model of DEFAULT_PROVIDER_MODELS) {
    if (!model.providerId.startsWith("web-")) {
      db2.upsertProviderModel(model, true);
    }
  }
}
async function defaultLocateCli(command) {
  return findExecutableOnPath(command);
}
function buildCliStdinPrompt(req) {
  const sections = [];
  if (req.systemContext.trim()) {
    sections.push(`### System & Shared Context
${req.systemContext.trim()}`);
  }
  const historyLines = [];
  for (const msg of req.recentMessages) {
    const body = extractMessagePlainText(msg).trim();
    if (!body) continue;
    historyLines.push(`${msg.role.toUpperCase()}: ${body}`);
  }
  if (historyLines.length > 0) {
    sections.push(`### Conversation History
${historyLines.join("\n\n")}`);
  }
  if (req.attachments && req.attachments.length > 0) {
    const attSections = req.attachments.map((att) => {
      if (att.textContent && att.textContent.trim()) {
        return `[Attached File: ${att.name}]
${att.textContent.slice(0, 32e3)}`;
      }
      return `[Attached ${att.kind === "image" ? "Image" : "File"}: ${att.name} (${att.mimeType}, ${att.size} bytes)]`;
    });
    sections.push(`### Attached Files
${attSections.join("\n\n")}`);
  }
  sections.push(`### Current User Prompt
${req.currentPrompt.trim()}`);
  return sections.join("\n\n");
}
function isAuthErrorText(text) {
  const lower = text.toLowerCase();
  return lower.includes("not logged in") || lower.includes("login required") || lower.includes("please log in") || lower.includes("authentication") || lower.includes("unauthenticated") || lower.includes("unauthorized") || lower.includes("invalid api key") || lower.includes("run `claude login`") || lower.includes("gh auth login");
}
async function runCliProcess(config) {
  const locate = config.locateCliImpl ?? defaultLocateCli;
  const binaryPath = await locate(config.command);
  if (!binaryPath) {
    throw new ProviderExecutionError(
      `CLI '${config.command}' is not installed or not on PATH.`,
      {
        providerId: config.providerId,
        modelKey: config.req.modelKey,
        isUnavailable: true
      }
    );
  }
  const spawnFn = config.spawnImpl ?? node_child_process.spawn;
  const isWindowsBatch = process.platform === "win32" && /\.(cmd|bat)$/i.test(binaryPath);
  const spawnCmd = isWindowsBatch ? "cmd.exe" : binaryPath;
  const spawnArgs = isWindowsBatch ? ["/d", "/s", "/c", binaryPath, ...config.args] : config.args;
  const child = spawnFn(spawnCmd, spawnArgs, {
    cwd: config.req.workspacePath || void 0,
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true
  });
  const stdinPrompt = buildCliStdinPrompt(config.req);
  let stdoutBuffer = "";
  let rawStdout = "";
  let rawStderr = "";
  let text = "";
  let thinking = "";
  let inputTokens = 0;
  let outputTokens = 0;
  const handleStdoutLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const parsed = config.onLine(trimmed, config.onEvent);
    if (parsed.text) text += parsed.text;
    if (parsed.thinking) thinking += parsed.thinking;
    if (typeof parsed.inputTokens === "number") inputTokens = parsed.inputTokens;
    if (typeof parsed.outputTokens === "number") outputTokens = parsed.outputTokens;
    if (!parsed.handled) {
      text += (text ? "\n" : "") + trimmed;
      config.onEvent({ type: "delta", text: (text ? "\n" : "") + trimmed });
    }
  };
  return await new Promise((resolve, reject) => {
    const onAbort = () => {
      try {
        child.kill();
      } catch {
      }
      reject(new Error("Aborted"));
    };
    if (config.req.signal.aborted) {
      onAbort();
      return;
    }
    config.req.signal.addEventListener("abort", onAbort, { once: true });
    child.stdout?.on("data", (chunk) => {
      const str = chunk.toString();
      rawStdout += str;
      stdoutBuffer += str;
      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() ?? "";
      for (const line of lines) {
        handleStdoutLine(line);
      }
    });
    child.stderr?.on("data", (chunk) => {
      rawStderr += chunk.toString();
    });
    child.on("error", (err) => {
      config.req.signal.removeEventListener("abort", onAbort);
      reject(
        new ProviderExecutionError(`Failed to run ${config.command}: ${err.message}`, {
          providerId: config.providerId,
          modelKey: config.req.modelKey,
          isUnavailable: true
        })
      );
    });
    child.on("close", (code) => {
      config.req.signal.removeEventListener("abort", onAbort);
      if (stdoutBuffer.trim()) {
        handleStdoutLine(stdoutBuffer);
      }
      if (code === 0) {
        resolve({
          text: text.trim() || rawStdout.trim(),
          thinking: thinking || void 0,
          inputTokens,
          outputTokens
        });
        return;
      }
      const combinedError = `${rawStderr}
${rawStdout}`.trim() || `${config.command} exited with code ${code}`;
      const quotaInfo = parseQuotaError(combinedError);
      const isAuth = isAuthErrorText(combinedError);
      reject(
        new ProviderExecutionError(combinedError, {
          providerId: config.providerId,
          modelKey: config.req.modelKey,
          isQuotaError: quotaInfo.isQuotaError,
          isAuthError: isAuth
        })
      );
    });
    child.stdin?.end(stdinPrompt);
  });
}
class BaseCliAdapter {
  constructor(spawnImpl, locateCliImpl) {
    this.spawnImpl = spawnImpl;
    this.locateCliImpl = locateCliImpl;
  }
  kind = "cli";
  async checkAvailability() {
    const locate = this.locateCliImpl ?? defaultLocateCli;
    const cliPath = await locate(this.command);
    return {
      ready: Boolean(cliPath),
      hasToken: false,
      cliInstalled: Boolean(cliPath),
      cliPath,
      statusMessage: cliPath ? `Detected '${this.command}' CLI (${cliPath})` : `Install '${this.command}' CLI and sign in via vendor OAuth`
    };
  }
}
class ClaudeCliAdapter extends BaseCliAdapter {
  providerId = "cli-claude";
  vendor = "anthropic";
  command = "claude";
  streamTurn(req, onEvent) {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ["-p", "--output-format", "stream-json", "--verbose", "--model", req.modelId],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        if (!line.startsWith("{")) return { handled: false };
        try {
          const obj = JSON.parse(line);
          if (obj.type === "content_block_delta") {
            if (obj.delta?.type === "text_delta" && obj.delta.text) {
              emit({ type: "delta", text: obj.delta.text });
              return { handled: true, text: obj.delta.text };
            }
            if (obj.delta?.type === "thinking_delta" && obj.delta.thinking) {
              emit({ type: "thinking", text: obj.delta.thinking });
              return { handled: true, thinking: obj.delta.thinking };
            }
          }
          if (obj.type === "assistant" && Array.isArray(obj.message?.content)) {
            const joined = obj.message.content.filter((b) => b.type === "text" && typeof b.text === "string").map((b) => b.text).join("");
            if (joined) {
              emit({ type: "delta", text: joined });
              return { handled: true, text: joined };
            }
          }
          if (obj.type === "result") {
            return {
              handled: true,
              inputTokens: obj.usage?.input_tokens,
              outputTokens: obj.usage?.output_tokens
            };
          }
          return { handled: true };
        } catch {
          return { handled: false };
        }
      }
    });
  }
}
class CodexCliAdapter extends BaseCliAdapter {
  providerId = "cli-codex";
  vendor = "openai";
  command = "codex";
  streamTurn(req, onEvent) {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ["exec", "--json", "--model", req.modelId, "-"],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        if (!line.startsWith("{")) return { handled: false };
        try {
          const obj = JSON.parse(line);
          if (obj.type === "item.delta" && typeof obj.delta === "string" && obj.delta) {
            emit({ type: "delta", text: obj.delta });
            return { handled: true, text: obj.delta };
          }
          if (obj.type === "item.completed" && obj.item?.type === "agent_message" && typeof obj.item.text === "string") {
            emit({ type: "delta", text: obj.item.text });
            return { handled: true, text: obj.item.text };
          }
          if (obj.type === "turn.completed") {
            return {
              handled: true,
              inputTokens: obj.usage?.input_tokens,
              outputTokens: obj.usage?.output_tokens
            };
          }
          return { handled: true };
        } catch {
          return { handled: false };
        }
      }
    });
  }
}
class GeminiCliAdapter extends BaseCliAdapter {
  providerId = "cli-gemini";
  vendor = "google";
  command = "gemini";
  streamTurn(req, onEvent) {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ["-p", "", "--output-format", "stream-json", "--model", req.modelId],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        if (!line.startsWith("{")) return { handled: false };
        try {
          const obj = JSON.parse(line);
          if (obj.type === "message" && obj.role === "assistant" && typeof obj.content === "string" && obj.content) {
            emit({ type: "delta", text: obj.content });
            return { handled: true, text: obj.content };
          }
          if (obj.type === "result") {
            return {
              handled: true,
              inputTokens: obj.stats?.input_tokens,
              outputTokens: obj.stats?.output_tokens
            };
          }
          return { handled: true };
        } catch {
          return { handled: false };
        }
      }
    });
  }
}
class CopilotCliAdapter extends BaseCliAdapter {
  providerId = "cli-copilot";
  vendor = "github";
  command = "copilot";
  streamTurn(req, onEvent) {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ["--model", req.modelId],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        emit({ type: "delta", text: line + "\n" });
        return { handled: true, text: line + "\n" };
      }
    });
  }
}
async function parseSseStream(body, onData) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let dataLines = [];
  const flushEvent = () => {
    if (dataLines.length === 0) return;
    const payload = dataLines.join("\n");
    dataLines = [];
    if (payload && payload !== "[DONE]") {
      onData(payload);
    }
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line === "") {
        flushEvent();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
  }
  buffer += decoder.decode();
  if (buffer) {
    for (const line of buffer.split(/\r?\n/)) {
      if (line === "") {
        flushEvent();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
  }
  flushEvent();
}
const GITHUB_MODELS_SECRET_KEY = "provider:free-github-models:token";
const GITHUB_MODELS_ENDPOINT = "https://models.github.ai/inference/chat/completions";
function collectHeaders$1(headers) {
  const out = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}
class GitHubModelsAdapter {
  constructor(secrets, fetchImpl = fetch) {
    this.secrets = secrets;
    this.fetchImpl = fetchImpl;
  }
  providerId = "free-github-models";
  kind = "free_endpoint";
  vendor = "github";
  getToken() {
    try {
      const token = this.secrets.getSecret(GITHUB_MODELS_SECRET_KEY);
      return token?.trim() || null;
    } catch {
      return null;
    }
  }
  async checkAvailability() {
    const hasToken = Boolean(this.getToken());
    return {
      ready: hasToken,
      hasToken,
      cliInstalled: false,
      cliPath: null,
      statusMessage: hasToken ? "GitHub PAT configured (free inference tier)" : "Add a GitHub PAT with models:read permission in Settings"
    };
  }
  async streamTurn(req, onEvent) {
    const token = this.getToken();
    if (!token) {
      throw new ProviderExecutionError("GitHub Models PAT is not configured.", {
        providerId: this.providerId,
        modelKey: req.modelKey,
        isAuthError: true,
        isUnavailable: true
      });
    }
    const messages = [];
    if (req.systemContext.trim()) {
      messages.push({ role: "system", content: req.systemContext.trim() });
    }
    const recentFiltered = req.recentMessages.filter((m, idx, arr) => {
      if (idx === arr.length - 1 && m.role === "user") {
        const textOnly = m.blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
        const hasAttachment = m.blocks.some((b) => b.type === "attachment");
        if (textOnly === req.currentPrompt.trim()) return false;
        if (!textOnly && hasAttachment && (req.attachments?.length ?? 0) > 0) return false;
      }
      return true;
    });
    for (const msg of recentFiltered) {
      const content = extractMessagePlainText(msg).trim();
      if (!content) continue;
      if (msg.role === "user" || msg.role === "assistant") {
        messages.push({ role: msg.role, content });
      }
    }
    const attachments = req.attachments ?? [];
    const textFileNotes = attachments.filter((a) => a.kind !== "image").map(
      (a) => a.textContent && a.textContent.trim() ? `[Attached File: ${a.name}]
${a.textContent.slice(0, 32e3)}` : `[Attached File: ${a.name} (${a.mimeType}, ${a.size} bytes)]`
    );
    const combinedPrompt = textFileNotes.length > 0 ? `${textFileNotes.join("\n\n")}

${req.currentPrompt}` : req.currentPrompt;
    const imageAttachments = attachments.filter((a) => a.kind === "image");
    if (imageAttachments.length > 0) {
      const parts = [
        { type: "text", text: combinedPrompt },
        ...imageAttachments.map((img) => ({
          type: "image_url",
          image_url: { url: `data:${img.mimeType};base64,${img.dataBase64}` }
        }))
      ];
      messages.push({ role: "user", content: parts });
    } else {
      const lastMsg = messages[messages.length - 1];
      if (!lastMsg || lastMsg.role !== "user" || lastMsg.content !== combinedPrompt.trim()) {
        messages.push({ role: "user", content: combinedPrompt });
      }
    }
    const response = await this.fetchImpl(GITHUB_MODELS_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream"
      },
      body: JSON.stringify({
        model: req.modelId,
        messages,
        stream: true,
        stream_options: { include_usage: true }
      }),
      signal: req.signal
    });
    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      const headers = collectHeaders$1(response.headers);
      const parsedQuota = parseQuotaError(
        `HTTP ${response.status} ${bodyText}`,
        headers
      );
      const isQuotaError = response.status === 429 || parsedQuota.isQuotaError;
      const isAuthError = response.status === 401 || response.status === 403;
      throw new ProviderExecutionError(
        `GitHub Models HTTP ${response.status}: ${bodyText || response.statusText}`,
        {
          providerId: this.providerId,
          modelKey: req.modelKey,
          httpStatus: response.status,
          headers,
          isQuotaError,
          isAuthError
        }
      );
    }
    if (!response.body) {
      throw new ProviderExecutionError("GitHub Models returned an empty response body.", {
        providerId: this.providerId,
        modelKey: req.modelKey
      });
    }
    let text = "";
    let thinking = "";
    let inputTokens = 0;
    let outputTokens = 0;
    await parseSseStream(response.body, (data) => {
      try {
        const parsed = JSON.parse(data);
        const delta = parsed.choices?.[0]?.delta;
        if (typeof delta?.reasoning_content === "string" && delta.reasoning_content) {
          thinking += delta.reasoning_content;
          onEvent({ type: "thinking", text: delta.reasoning_content });
        }
        if (typeof delta?.content === "string" && delta.content) {
          text += delta.content;
          onEvent({ type: "delta", text: delta.content });
        }
        if (parsed.usage) {
          if (typeof parsed.usage.prompt_tokens === "number") {
            inputTokens = parsed.usage.prompt_tokens;
          }
          if (typeof parsed.usage.completion_tokens === "number") {
            outputTokens = parsed.usage.completion_tokens;
          }
        }
      } catch {
      }
    });
    return {
      text,
      thinking: thinking || void 0,
      inputTokens,
      outputTokens
    };
  }
}
const GOOGLE_AI_STUDIO_SECRET_KEY = "provider:free-google-aistudio:token";
function collectHeaders(headers) {
  const out = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}
class GoogleAiStudioAdapter {
  constructor(secrets, fetchImpl = fetch) {
    this.secrets = secrets;
    this.fetchImpl = fetchImpl;
  }
  providerId = "free-google-aistudio";
  kind = "free_endpoint";
  vendor = "google";
  getToken() {
    try {
      const token = this.secrets.getSecret(GOOGLE_AI_STUDIO_SECRET_KEY);
      return token?.trim() || null;
    } catch {
      return null;
    }
  }
  async checkAvailability() {
    const hasToken = Boolean(this.getToken());
    return {
      ready: hasToken,
      hasToken,
      cliInstalled: false,
      cliPath: null,
      statusMessage: hasToken ? "Google AI Studio API key configured (free tier)" : "Add a free Google AI Studio key in Settings"
    };
  }
  async streamTurn(req, onEvent) {
    const token = this.getToken();
    if (!token) {
      throw new ProviderExecutionError("Google AI Studio API key is not configured.", {
        providerId: this.providerId,
        modelKey: req.modelKey,
        isAuthError: true,
        isUnavailable: true
      });
    }
    const contents = [];
    const pushRoleText = (role, text2) => {
      const last = contents[contents.length - 1];
      if (last && last.role === role) {
        last.parts.push({ text: text2 });
      } else {
        contents.push({ role, parts: [{ text: text2 }] });
      }
    };
    const recentFiltered = req.recentMessages.filter((m, idx, arr) => {
      if (idx === arr.length - 1 && m.role === "user") {
        const textOnly = m.blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
        const hasAttachment = m.blocks.some((b) => b.type === "attachment");
        if (textOnly === req.currentPrompt.trim()) return false;
        if (!textOnly && hasAttachment && (req.attachments?.length ?? 0) > 0) return false;
      }
      return true;
    });
    for (const msg of recentFiltered) {
      const text2 = extractMessagePlainText(msg).trim();
      if (!text2) continue;
      if (msg.role === "user") {
        pushRoleText("user", text2);
      } else if (msg.role === "assistant") {
        pushRoleText("model", text2);
      }
    }
    const lastContent = contents[contents.length - 1];
    const lastPart = lastContent?.parts[lastContent.parts.length - 1];
    const lastText = lastPart && "text" in lastPart ? lastPart.text : void 0;
    if (!lastContent || lastContent.role !== "user" || lastText !== req.currentPrompt) {
      pushRoleText("user", req.currentPrompt);
    }
    if (req.attachments && req.attachments.length > 0) {
      const targetTurn = contents[contents.length - 1];
      if (targetTurn && targetTurn.role === "user") {
        for (const att of req.attachments) {
          if (att.kind === "image") {
            targetTurn.parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.dataBase64
              }
            });
          } else if (att.textContent && att.textContent.trim()) {
            targetTurn.parts.push({
              text: `[Attached File: ${att.name}]
${att.textContent.slice(0, 32e3)}`
            });
          } else {
            targetTurn.parts.push({
              text: `[Attached Binary File: ${att.name} (${att.mimeType}, ${att.size} bytes)]`
            });
          }
        }
      }
    }
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(req.modelId)}:streamGenerateContent?alt=sse`;
    const bodyPayload = {
      contents
    };
    if (req.systemContext.trim()) {
      bodyPayload.systemInstruction = {
        parts: [{ text: req.systemContext.trim() }]
      };
    }
    const response = await this.fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "x-goog-api-key": token,
        "Content-Type": "application/json",
        Accept: "text/event-stream"
      },
      body: JSON.stringify(bodyPayload),
      signal: req.signal
    });
    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      const headers = collectHeaders(response.headers);
      const parsedQuota = parseQuotaError(
        `HTTP ${response.status} ${bodyText}`,
        headers
      );
      const isQuotaError = response.status === 429 || bodyText.includes("RESOURCE_EXHAUSTED") || parsedQuota.isQuotaError;
      const isAuthError = response.status === 401 || response.status === 403;
      throw new ProviderExecutionError(
        `Google AI Studio HTTP ${response.status}: ${bodyText || response.statusText}`,
        {
          providerId: this.providerId,
          modelKey: req.modelKey,
          httpStatus: response.status,
          headers,
          isQuotaError,
          isAuthError
        }
      );
    }
    if (!response.body) {
      throw new ProviderExecutionError("Google AI Studio returned an empty response body.", {
        providerId: this.providerId,
        modelKey: req.modelKey
      });
    }
    let text = "";
    let thinking = "";
    let inputTokens = 0;
    let outputTokens = 0;
    await parseSseStream(response.body, (data) => {
      try {
        const parsed = JSON.parse(data);
        const parts = parsed.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (typeof part.text !== "string" || !part.text) continue;
          if (part.thought) {
            thinking += part.text;
            onEvent({ type: "thinking", text: part.text });
          } else {
            text += part.text;
            onEvent({ type: "delta", text: part.text });
          }
        }
        if (parsed.usageMetadata) {
          if (typeof parsed.usageMetadata.promptTokenCount === "number") {
            inputTokens = parsed.usageMetadata.promptTokenCount;
          }
          if (typeof parsed.usageMetadata.candidatesTokenCount === "number") {
            outputTokens = parsed.usageMetadata.candidatesTokenCount;
          }
        }
      } catch {
      }
    });
    return {
      text,
      thinking: thinking || void 0,
      inputTokens,
      outputTokens
    };
  }
}
const SITE_DOM_PROFILES = {
  "web-claude": {
    tabId: "web-claude",
    displayName: "Claude.ai",
    homeUrl: "https://claude.ai",
    newChatUrl: "https://claude.ai/new",
    temporaryChatUrl: "https://claude.ai/new?incognito",
    loginHosts: ["accounts.google.com", "appleid.apple.com", "login.microsoftonline.com"],
    newChatSelectors: [
      'a[href="/new"]',
      'a[aria-label*="New chat" i]',
      'button[aria-label*="New chat" i]',
      'button[data-testid="new-chat-button"]'
    ],
    temporaryChatSelectors: [
      'button[aria-label*="incognito" i]',
      'button[data-testid*="incognito" i]',
      'a[href*="incognito"]'
    ],
    temporaryChatActiveSelectors: [
      '[data-testid*="incognito" i]',
      'button[aria-label*="Exit incognito" i]',
      'button[aria-label*="Leave incognito" i]'
    ],
    composerSelectors: [
      'div.ProseMirror[contenteditable="true"]',
      '[data-testid="chat-input"][contenteditable="true"]',
      'fieldset div[contenteditable="true"]',
      'div[role="textbox"][contenteditable="true"]',
      'textarea[placeholder*="Claude" i]',
      "textarea"
    ],
    sendButtonSelectors: [
      'button[aria-label*="Send Message" i]',
      'button[aria-label*="Send" i]',
      'button[data-testid="send-button"]',
      'fieldset button[type="submit"]'
    ],
    stopButtonSelectors: [
      'button[data-testid="stop-button"]',
      'button[aria-label="Stop" i]',
      'button[aria-label^="Stop " i]',
      'button[aria-label*="Stop response" i]'
    ],
    assistantMessageSelectors: [
      '[data-testid="assistant-message"]',
      "div.font-claude-response",
      "div.font-claude-message",
      "[data-is-streaming]"
    ],
    streamingIndicatorSelectors: [
      '[data-is-streaming="true"]',
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop response" i]'
    ],
    modelPickerButtonSelectors: [
      'button[data-testid="model-selector-dropdown"]',
      'button[aria-label*="model" i]',
      'fieldset button[aria-haspopup="menu"]',
      'fieldset button[aria-haspopup="listbox"]',
      'form button[aria-haspopup="menu"]',
      'form button[aria-haspopup="listbox"]'
    ],
    modelMenuItemSelectors: [
      '[role="menuitem"]',
      '[role="menuitemradio"]',
      '[role="option"]',
      "[data-radix-collection-item]"
    ],
    modelAliases: {
      "claude-fable-5-2": ["fable 5.2", "fable", "claude fable"],
      "claude-opus-5-5": ["opus 5.5", "opus 5", "claude opus", "opus"],
      "claude-sonnet-5-5": ["sonnet 5.5", "sonnet 5", "claude sonnet", "sonnet"],
      "claude-haiku-5-5": ["haiku 5.5", "haiku 5", "claude haiku", "haiku"]
    }
  },
  "web-chatgpt": {
    tabId: "web-chatgpt",
    displayName: "ChatGPT Web",
    homeUrl: "https://chatgpt.com",
    newChatUrl: "https://chatgpt.com/",
    temporaryChatUrl: "https://chatgpt.com/?temporary-chat=true",
    loginHosts: ["auth.openai.com", "auth0.openai.com", "accounts.google.com", "login.live.com"],
    newChatSelectors: [
      'a[data-testid="create-new-chat-button"]',
      'button[data-testid="create-new-chat-button"]',
      'a[aria-label*="New chat" i]',
      'button[aria-label*="New chat" i]',
      'a[href="/"]'
    ],
    temporaryChatSelectors: [
      'button[aria-label*="temporary chat" i]',
      'button[data-testid*="temporary-chat" i]'
    ],
    temporaryChatActiveSelectors: [
      '[data-testid*="temporary-chat-active" i]',
      'button[aria-label*="Turn off temporary chat" i]'
    ],
    composerSelectors: [
      '#prompt-textarea[contenteditable="true"]',
      "div#prompt-textarea",
      "textarea#prompt-textarea",
      'form div[contenteditable="true"][role="textbox"]',
      'textarea[placeholder*="Message" i]',
      "textarea"
    ],
    sendButtonSelectors: [
      'button[data-testid="send-button"]',
      'button[aria-label*="Send prompt" i]',
      'button[aria-label*="Send" i]',
      'form button[type="submit"]'
    ],
    stopButtonSelectors: [
      'button[data-testid="stop-button"]',
      'button[aria-label="Stop" i]',
      'button[aria-label^="Stop " i]',
      'button[aria-label*="Stop streaming" i]',
      'button[aria-label*="Stop generating" i]'
    ],
    assistantMessageSelectors: [
      '[data-message-author-role="assistant"]',
      '[data-turn="assistant"]',
      '[data-role="assistant"]',
      'article[data-turn="assistant"]',
      '[data-testid^="conversation-turn-"]:has([data-message-author-role="assistant"])',
      ".agent-turn"
    ],
    assistantContentSelectors: [".markdown", ".prose", "[data-message-content]"],
    streamingIndicatorSelectors: [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop streaming" i]',
      ".result-streaming",
      '[data-message-author-role="assistant"][data-is-streaming="true"]'
    ],
    modelPickerButtonSelectors: [
      'button[data-testid="model-switcher-dropdown-button"]',
      'button[aria-label*="Model selector" i]',
      'button[aria-label*="Select model" i]'
    ],
    modelMenuItemSelectors: [
      '[role="menuitem"]',
      '[role="menuitemradio"]',
      '[role="option"]',
      '[data-testid^="model-switcher-"]'
    ],
    modelAliases: {
      "gpt-6.2-astra": ["gpt-6.2 astra", "astra", "gpt-6.2", "gpt-6 astra", "pro", "thinking"],
      "gpt-6.2-sol": ["gpt-6.2 sol", "sol", "auto", "gpt-6"],
      "gpt-6-luna": ["gpt-6 luna", "luna", "instant", "fast", "light"]
    }
  },
  "web-gemini": {
    tabId: "web-gemini",
    displayName: "Gemini Web",
    homeUrl: "https://gemini.google.com",
    newChatUrl: "https://gemini.google.com/app",
    loginHosts: ["accounts.google.com"],
    newChatSelectors: [
      'a[href="/app"]',
      'button[aria-label*="New chat" i]',
      'a[aria-label*="New chat" i]',
      '[data-test-id="new-chat-button"]'
    ],
    temporaryChatSelectors: [
      'button[aria-label*="Temporary chat" i]',
      'button[data-test-id*="temporary-chat" i]',
      '[mattooltip*="Temporary chat" i]'
    ],
    temporaryChatActiveSelectors: [
      '[data-test-id*="temporary-chat-banner" i]',
      'button[aria-label*="Exit temporary chat" i]'
    ],
    composerSelectors: [
      'rich-textarea div.ql-editor[contenteditable="true"]',
      'div.ql-editor[contenteditable="true"][role="textbox"]',
      'rich-textarea div[contenteditable="true"]',
      'div[role="textbox"][aria-label*="prompt" i]',
      "textarea"
    ],
    sendButtonSelectors: [
      'button[aria-label*="Send message" i]',
      "button.send-button",
      'button[mattooltip*="Send" i]',
      'button[aria-label*="Send" i]'
    ],
    stopButtonSelectors: [
      'button[aria-label*="Stop generating" i]',
      'button[aria-label*="Stop response" i]',
      'button[aria-label="Stop" i]',
      'button[aria-label^="Stop " i]',
      "button.stop-button"
    ],
    assistantMessageSelectors: ["model-response", "message-content .markdown"],
    assistantContentSelectors: ["message-content .markdown", ".model-response-text", "message-content"],
    streamingIndicatorSelectors: [
      'button[aria-label*="Stop generating" i]',
      'button[aria-label*="Stop response" i]',
      'model-response[aria-busy="true"]',
      ".loading-indicator"
    ],
    modelPickerButtonSelectors: [
      'button[data-test-id="bard-mode-menu-button"]',
      "bard-mode-switcher button",
      '[data-test-id*="mode-switcher"] button',
      '[data-test-id*="model-selector"] button',
      "button.input-area-switch",
      "button.gds-mode-switch-button",
      'button[aria-label*="mode picker" i]',
      'button[aria-label*="model picker" i]',
      'button[aria-label*="Switch model" i]',
      'button[aria-label*="Choose model" i]',
      'button[aria-label*="Select model" i]'
    ],
    modelMenuItemSelectors: [
      '[role="menuitem"]',
      '[role="menuitemradio"]',
      '[role="option"]',
      "button.mat-mdc-menu-item",
      ".mat-mdc-menu-content button"
    ],
    modelAliases: {
      "gemini-4-neon": ["4 neon", "gemini 4 neon", "neon", "thinking"],
      "gemini-4-carbon": ["4 carbon", "gemini 4 carbon", "carbon", "pro", "deep research"],
      "gemini-4-hydrogen": ["4 hydrogen", "gemini 4 hydrogen", "hydrogen", "fast", "flash"]
    }
  }
};
const ICON_LIGATURE_RE = /\b(keyboard_arrow_down|keyboard_arrow_up|arrow_drop_down|arrow_drop_up|expand_more|expand_less|chevron_down|chevron_right|check_circle|check|auto_awesome|spark|sparkles|bolt|lock|verified)\b/gi;
const GENERIC_UI_MENU_LABELS = /* @__PURE__ */ new Set([
  "upgrade",
  "upgrade plan",
  "upgrade to plus",
  "upgrade to pro",
  "get plus",
  "get pro",
  "settings",
  "help",
  "help & faq",
  "temporary chat",
  "learn more",
  "manage",
  "compare plans",
  "more",
  "tools",
  "attach",
  "new chat"
]);
const GENERIC_MODE_NAMES = /* @__PURE__ */ new Set(["fast", "thinking", "pro", "auto", "instant", "flash", "standard"]);
function cleanModelLabel(raw) {
  return raw.replace(ICON_LIGATURE_RE, " ").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
}
function slugifyWebModelId(label) {
  return cleanModelLabel(label).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "web-model";
}
function extractSpecificModelFromSubtitle(subtitle) {
  const match = subtitle.match(
    /\b((?:Gemini|Claude)\s+\d+(?:\.\d+)?(?:\s+[A-Za-z0-9.-]+){0,2}|GPT-\d+(?:\.\d+)?(?:\s+[A-Za-z0-9.-]+){0,2}|o\d+(?:-mini|-pro)?)\b/i
  );
  return match?.[1] ? cleanModelLabel(match[1]) : null;
}
function parseDiscoveredModelOption(rawLines, locked, selected) {
  const cleanedLines = rawLines.map(cleanModelLabel).filter(Boolean);
  if (cleanedLines.length === 0) return null;
  const rawTitle = cleanedLines[0];
  const titleLower = rawTitle.toLowerCase();
  if (GENERIC_UI_MENU_LABELS.has(titleLower)) {
    return null;
  }
  if (titleLower.startsWith("upgrade to ") || titleLower.startsWith("manage ")) {
    return null;
  }
  const subtitle = cleanedLines.length > 1 ? cleanModelLabel(cleanedLines.slice(1).join(" ")) || null : null;
  const matchAliases = /* @__PURE__ */ new Set([titleLower]);
  let label = rawTitle;
  if (GENERIC_MODE_NAMES.has(titleLower) && subtitle) {
    const specific = extractSpecificModelFromSubtitle(subtitle);
    if (specific) {
      matchAliases.add(specific.toLowerCase());
      label = specific.toLowerCase().includes(titleLower) ? specific : `${specific} (${rawTitle})`;
    }
  } else if (subtitle) {
    const specific = extractSpecificModelFromSubtitle(subtitle);
    if (specific && !titleLower.includes(specific.toLowerCase())) {
      matchAliases.add(specific.toLowerCase());
    }
  }
  return {
    label,
    rawTitle,
    subtitle,
    matchAliases: [...matchAliases],
    locked,
    selected
  };
}
function stripImageUrlsAndBoilerplate(text) {
  if (!text) return "";
  return text.replace(/!\[[^\]]*\]\([^)]+\)/g, "").replace(/data:image\/[^\s)]+/gi, "").replace(/https?:\/\/[^\s)>\]"']+/gi, (url) => {
    if (url.length <= 100) return url;
    try {
      const parsed = new URL(url);
      return `${parsed.origin}/...`;
    } catch {
      return `${url.slice(0, 60)}...`;
    }
  }).replace(/^You are continuing thread ".*" on model .*(?:\r?\n)*/gim, "").replace(/^When generating standalone deliverables[^\r\n]*(?:\r?\n)*/gim, "").replace(/\n{3,}/g, "\n\n").trim();
}
function buildWebBridgePrompt(req, options) {
  const cleanPrompt = req.currentPrompt.trim();
  if (options.isSameConversation && !req.systemContext.includes("<switchboard_tool_call")) {
    const hasToolResults = req.recentMessages.some(
      (m) => m.blocks.some((b) => b.type === "tool_result")
    );
    if (!hasToolResults) {
      return cleanPrompt;
    }
  }
  const recentFiltered = req.recentMessages.slice(-4).filter((m, idx, arr) => {
    if (idx === arr.length - 1 && m.role === "user") {
      const textOnly = m.blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      const hasAttachment = m.blocks.some((b) => b.type === "attachment");
      if (textOnly === cleanPrompt) return false;
      if (!textOnly && hasAttachment && (req.attachments?.length ?? 0) > 0) return false;
    }
    return true;
  });
  const recentLines = [];
  let recentTotalChars = 0;
  for (const m of recentFiltered) {
    const rawTxt = stripImageUrlsAndBoilerplate(extractMessagePlainText(m)).trim();
    if (!rawTxt) continue;
    const capped = rawTxt.length > 320 ? `${rawTxt.slice(0, 317).trimEnd()}...` : rawTxt;
    const who = m.role === "assistant" ? `Assistant (${m.modelId ?? m.providerId ?? "prior"})` : "User";
    const line = `${who}: ${capped}`;
    if (recentTotalChars + line.length > 1200 && recentLines.length > 0) break;
    recentLines.push(line);
    recentTotalChars += line.length;
  }
  const rawSystem = req.systemContext.trim();
  const hasRealSharedContext = rawSystem.length > 0 && (rawSystem.includes("Thread Continuity Handoff") || rawSystem.includes("Shared Persistent Memory Pool") || rawSystem.includes("Active Thread Artifacts") || rawSystem.includes("Pinned Shared Memories") || rawSystem.includes("Relevant Shared Memories"));
  const compactSystem = hasRealSharedContext ? stripImageUrlsAndBoilerplate(rawSystem) : "";
  if (!compactSystem && recentLines.length === 0) {
    return cleanPrompt;
  }
  const sections = [];
  if (compactSystem) {
    sections.push(`[Switchboard Shared Context]
${compactSystem.slice(0, 900)}`);
  }
  if (recentLines.length > 0) {
    sections.push(`[Recent Conversation Before Handoff]
${recentLines.join("\n")}`);
  }
  sections.push(`[Current Request]
${cleanPrompt}`);
  return sections.join("\n\n");
}
const SHARED_DOM_HELPERS_JS = `
  function isVisible(el) {
    if (!el || !(el instanceof Element)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isPresentInDom(el) {
    if (!el || !(el instanceof Element)) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function findFirstVisible(selectors) {
    for (const sel of selectors) {
      try {
        const list = document.querySelectorAll(sel);
        for (const el of list) {
          if (isVisible(el)) return el;
        }
      } catch {
        // ignore invalid selector
      }
    }
    return null;
  }

  function queryAllDeep(selector) {
    const out = [];
    const seen = new Set();
    function visit(root) {
      if (!root || !root.querySelectorAll) return;
      try {
        const list = root.querySelectorAll(selector);
        for (const el of list) {
          if (!seen.has(el)) {
            seen.add(el);
            out.push(el);
          }
        }
      } catch {
        // ignore invalid selector
      }
      try {
        const all = root.querySelectorAll('*');
        for (const node of all) {
          if (node.shadowRoot) {
            visit(node.shadowRoot);
          }
        }
      } catch {
        // ignore shadow walk errors
      }
    }
    visit(document);
    return out;
  }

  function stripChromeInPage(text) {
    return (text || '')
      .replace(/^(?:Claude|ChatGPT|Gemini)\\s+responded:\\s*/i, '')
      .replace(/(?:\\r?\\n|^)Give feedback\\s*(?=\\r?\\n|$)/gi, '')
      .replace(/(?:\\s*You're using the free version of ChatGPT\\.[^\\r\\n]*(?:\\s*Upgrade to Go)?)+\\s*$/i, '')
      .replace(/(?:\\s*Upgrade to Go)+\\s*$/i, '')
      .replace(/(?:\\s*just now)+\\s*$/i, '')
      .trim();
  }

  function findAllVisible(selectors) {
    const out = [];
    const seen = new Set();
    for (const sel of selectors) {
      const list = queryAllDeep(sel);
      for (const el of list) {
        if (!seen.has(el) && isVisible(el)) {
          seen.add(el);
          out.push(el);
        }
      }
    }
    return out;
  }

  function findAssistantMessages(profile) {
    for (const sel of profile.assistantMessageSelectors) {
      const list = queryAllDeep(sel);
      const matches = [];
      for (const el of list) {
        if (isPresentInDom(el)) {
          matches.push(el);
        }
      }
      if (matches.length > 0) {
        matches.sort((a, b) => {
          if (a === b) return 0;
          const pos = a.compareDocumentPosition(b);
          if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
          if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
          return 0;
        });
        return matches;
      }
    }
    return [];
  }

  function extractAssistantTurnMarkdown(profile, turnEl) {
    if (!turnEl) return '';
    if (Array.isArray(profile.assistantContentSelectors)) {
      for (const contentSel of profile.assistantContentSelectors) {
        let innerList;
        try {
          innerList = turnEl.querySelectorAll(contentSel);
        } catch {
          continue;
        }
        const parts = [];
        for (const inner of innerList) {
          if (!isPresentInDom(inner)) continue;
          const md = extractCleanMarkdown(inner);
          if (md) parts.push(md);
        }
        if (parts.length > 0) {
          const joined = parts.join('\\n\\n');
          const fullTurn = extractCleanMarkdown(turnEl);
          const best = fullTurn && fullTurn.length > joined.length + 40 ? fullTurn : joined;
          const extraImgs = collectSupplementalImages(turnEl, best, 6);
          return extraImgs.length > 0 ? best + '\\n\\n' + extraImgs.join('\\n\\n') : best;
        }
      }
    }
    return extractCleanMarkdown(turnEl);
  }

  function normalizeForCompare(text) {
    return (text || '').replace(/\\s+/g, ' ').trim();
  }

  function isPromptEcho(candidateText, promptAnchor, submittedPrompt) {
    const cand = normalizeForCompare(stripChromeInPage(candidateText || ''));
    if (!cand) return true;
    if (/^(?:you said:|show less|show more|copy|edit|share)$/i.test(cand)) return true;
    if (
      cand.startsWith('[Switchboard Shared Context]') ||
      cand.includes('[Current Request]') ||
      cand.includes('Thread Continuity Handoff') ||
      cand.includes('[Recent Conversation Before Handoff]')
    ) {
      return true;
    }
    const anchor = normalizeForCompare(promptAnchor || '');
    if (
      anchor &&
      (cand === anchor ||
        (anchor.length >= 6 && cand.length <= anchor.length + 40 && cand.includes(anchor)))
    ) {
      return true;
    }
    const submitted = normalizeForCompare(submittedPrompt || '');
    if (
      submitted &&
      submitted.length >= 24 &&
      (cand === submitted ||
        (cand.length >= 24 && (submitted.includes(cand) || cand.includes(submitted.slice(0, 120)))))
    ) {
      return true;
    }
    return false;
  }

  function isUserTurnNode(el) {
    if (!el) return false;
    if (
      el.matches &&
      el.matches('[data-message-author-role="user"], [data-turn="user"], [data-role="user"]')
    ) {
      return true;
    }
    if (
      el.querySelector &&
      el.querySelector('[data-message-author-role="user"], [data-turn="user"], [data-role="user"]')
    ) {
      return true;
    }
    const head = (el.innerText || el.textContent || '').trim().slice(0, 32);
    return /^you said:/i.test(head);
  }

  function extractAfterPromptAnchor(promptAnchor, submittedPrompt, composer) {
    const anchor = normalizeForCompare(promptAnchor || '');
    if (!anchor) return '';
    const submitted = normalizeForCompare(submittedPrompt || '');
    const maxMatchLen = Math.max(anchor.length, submitted.length) + 2500;
    const needle = anchor.length > 80 ? anchor.slice(0, 80) : anchor;
    const allNodes = queryAllDeep('div, p, span, li, article, section, pre, blockquote');
    const matches = [];
    for (const el of allNodes) {
      if (!isPresentInDom(el)) continue;
      if (el.closest('nav, aside, header, form, #prompt-textarea, [contenteditable="true"]')) continue;
      if (composer && (el === composer || composer.contains(el) || el.contains(composer))) continue;
      const raw = normalizeForCompare(el.innerText || el.textContent || '');
      if (!raw) continue;
      if (
        raw === anchor ||
        (raw.length <= maxMatchLen &&
          (raw.includes(anchor) || (needle.length >= 24 && raw.includes(needle))))
      ) {
        matches.push(el);
      }
    }
    if (matches.length === 0) return '';
    let cur = matches[matches.length - 1];
    for (let depth = 0; cur && depth < 16; depth++) {
      const parts = [];
      let sib = cur.nextElementSibling;
      while (sib) {
        if (
          isPresentInDom(sib) &&
          !sib.closest('nav, aside, header, footer, form, #prompt-textarea, [contenteditable="true"]') &&
          !(composer && (sib === composer || sib.contains(composer) || composer.contains(sib))) &&
          !isUserTurnNode(sib)
        ) {
          const md = extractCleanMarkdown(sib);
          if (md && !isPromptEcho(md, promptAnchor, submittedPrompt)) {
            parts.push(md);
          }
        }
        sib = sib.nextElementSibling;
      }
      if (parts.length > 0) {
        return stripChromeInPage(parts.join('\\n\\n'));
      }
      const nextParent =
        cur.parentElement || (cur.parentNode && cur.parentNode.host ? cur.parentNode.host : null);
      if (!nextParent || nextParent === document.body || nextParent === document.documentElement) {
        break;
      }
      cur = nextParent;
    }
    return '';
  }

  function extractLatestAssistantSnapshot(profile, promptAnchor, submittedPrompt, previousReplyText) {
    const composer = findFirstVisible(profile.composerSelectors);
    const hasComposer = Boolean(composer);
    const articleNodes = queryAllDeep('article, [data-testid^="conversation-turn-"], [data-turn]').filter((el) =>
      isPresentInDom(el) && !el.closest('nav, aside, header')
    );
    const mdNodes = queryAllDeep('[class*="markdown" i], [class*="prose" i]').filter((el) =>
      isPresentInDom(el) && !el.closest('nav, aside, header, form, #prompt-textarea, [contenteditable="true"]')
    );
    const articlesCount = articleNodes.length;
    const markdownCount = mdNodes.length;
    const responses = findAssistantMessages(profile);
    let responseCount = responses.length;
    let latestEl = responses.length > 0 ? responses[responses.length - 1] : null;
    let latestMarkdown = '';
    for (let i = responses.length - 1; i >= 0; i--) {
      const md = extractAssistantTurnMarkdown(profile, responses[i]);
      if (md && !isPromptEcho(md, promptAnchor, submittedPrompt)) {
        latestEl = responses[i];
        latestMarkdown = md;
        break;
      }
    }
    if (latestMarkdown && latestEl && profile.tabId === 'web-chatgpt') {
      const article = latestEl.closest('article, [data-testid^="conversation-turn-"], [data-turn="assistant"]');
      if (article) {
        const blocks = article.querySelectorAll('[data-message-author-role="assistant"]');
        if (blocks.length > 1) {
          const parts = [];
          for (const b of blocks) {
            const md = extractAssistantTurnMarkdown(profile, b);
            if (md && !isPromptEcho(md, promptAnchor, submittedPrompt)) parts.push(md);
          }
          if (parts.length > 0) latestMarkdown = parts.join('\\n\\n');
        }
        const extraImgs = collectSupplementalImages(article, latestMarkdown, 6);
        if (extraImgs.length > 0) {
          latestMarkdown = latestMarkdown + '\\n\\n' + extraImgs.join('\\n\\n');
        }
      }
    }
    let anchorMatched = false;
    const prevNorm = normalizeForCompare(previousReplyText || '');
    if (!latestMarkdown && profile.tabId === 'web-chatgpt') {
      const turns = articleNodes.filter((el) =>
        !isUserTurnNode(el) &&
        el.getAttribute('data-turn') !== 'user'
      );
      for (let i = turns.length - 1; i >= 0; i--) {
        const md = extractCleanMarkdown(turns[i]);
        if (md && !isPromptEcho(md, promptAnchor, submittedPrompt)) {
          latestEl = turns[i];
          latestMarkdown = md;
          responseCount = Math.max(responseCount, turns.length);
          break;
        }
      }
      if (!latestMarkdown && promptAnchor) {
        const anchorMd = extractAfterPromptAnchor(promptAnchor, submittedPrompt, composer);
        if (
          anchorMd &&
          !isPromptEcho(anchorMd, promptAnchor, submittedPrompt) &&
          (!prevNorm || normalizeForCompare(anchorMd) !== prevNorm)
        ) {
          latestMarkdown = anchorMd;
          anchorMatched = true;
          responseCount = Math.max(responseCount, 1);
        }
      }
      if (!latestMarkdown) {
        const blocks = mdNodes.filter((el) =>
          !el.closest('[data-message-author-role="user"], [data-turn="user"], [data-role="user"]') &&
          !(composer && (el === composer || composer.contains(el) || el.contains(composer)))
        );
        for (let i = blocks.length - 1; i >= 0; i--) {
          const md = extractCleanMarkdown(blocks[i]);
          if (md && !isPromptEcho(md, promptAnchor, submittedPrompt)) {
            latestEl = blocks[i];
            latestMarkdown = md;
            responseCount = Math.max(responseCount, blocks.length);
            break;
          }
        }
      }
    }
    const needsAnchorLookup =
      !latestMarkdown ||
      isPromptEcho(latestMarkdown, promptAnchor, submittedPrompt) ||
      (prevNorm && normalizeForCompare(latestMarkdown) === prevNorm);
    if (!anchorMatched && needsAnchorLookup && promptAnchor) {
      const anchorMd = extractAfterPromptAnchor(promptAnchor, submittedPrompt, composer);
      if (
        anchorMd &&
        !isPromptEcho(anchorMd, promptAnchor, submittedPrompt) &&
        (!prevNorm || normalizeForCompare(anchorMd) !== prevNorm)
      ) {
        latestMarkdown = anchorMd;
        anchorMatched = true;
        responseCount = Math.max(responseCount, 1);
      }
    }
    if (!anchorMatched && isPromptEcho(latestMarkdown, promptAnchor, submittedPrompt)) {
      latestMarkdown = '';
    }
    return {
      responseCount,
      latestEl,
      latestMarkdown,
      anchorMatched,
      diagnostics: { articlesCount, markdownCount, hasComposer }
    };
  }

  function detectChallenge(hasComposer) {
    const href = (window.location.href || '').toLowerCase();
    const title = (document.title || '').toLowerCase();
    if (href.includes('cdn-cgi/challenge-platform') || document.querySelector('#challenge-form, #cf-challenge-running')) {
      return true;
    }
    if (document.querySelector('iframe[src*="challenges.cloudflare.com"], iframe[src*="recaptcha"], iframe[src*="hcaptcha"]')) {
      if (!hasComposer) return true;
    }
    if (!hasComposer) {
      const bodyText = ((document.body && document.body.innerText) || '').slice(0, 1200).toLowerCase();
      if (
        title.includes('just a moment') ||
        bodyText.includes('verify you are human') ||
        bodyText.includes('checking if the site connection is secure') ||
        bodyText.includes('security check to access')
      ) {
        return true;
      }
    }
    return false;
  }

  function detectLoginRequired(profile, hasComposer) {
    if (hasComposer) return false;
    const href = (window.location.href || '').toLowerCase();
    for (const host of profile.loginHosts) {
      if (href.includes(host)) return true;
    }
    if (href.includes('/login') || href.includes('/auth') || href.includes('signin')) {
      return true;
    }
    const buttons = document.querySelectorAll('button, a');
    for (const btn of buttons) {
      if (!isVisible(btn)) continue;
      const txt = (btn.innerText || '').trim().toLowerCase();
      if (
        txt === 'log in' ||
        txt === 'sign in' ||
        txt.includes('continue with google') ||
        txt.includes('continue with email') ||
        txt.includes('sign in to') ||
        txt.includes('log in or sign up')
      ) {
        return true;
      }
    }
    return false;
  }

  function detectRateLimitBanner(profile, hasComposer) {
    const keywords = [
      'usage limit',
      'message limit',
      'rate limit',
      'too many requests',
      "you've reached",
      'you reached',
      'limit reached',
      'limit resets',
      'try again later',
      'out of free',
      'quota exceeded'
    ];
    const softPhrases = [
      'responses will use',
      'using another model',
      'continue with',
      'switched to',
      'until it resets',
      'fallback model'
    ];
    const msgContainers = findAssistantMessages(profile);
    const isInsideTranscript = (el) => {
      for (const m of msgContainers) {
        if (m === el || m.contains(el)) return true;
      }
      return false;
    };
    const bannerSelectors = [
      '[role="alert"]',
      '[role="status"]',
      '[data-testid*="limit" i]',
      '[data-testid*="error" i]',
      '[data-testid*="banner" i]',
      '[class*="toast" i]',
      '[class*="banner" i]',
      '[class*="warning" i]',
      '[class*="error" i]'
    ];
    for (const sel of bannerSelectors) {
      let els;
      try {
        els = document.querySelectorAll(sel);
      } catch {
        continue;
      }
      for (const el of els) {
        if (!isVisible(el) || isInsideTranscript(el)) continue;
        const txt = (el.innerText || '').trim();
        if (!txt || txt.length > 500) continue;
        const lower = txt.toLowerCase();
        if (keywords.some((k) => lower.includes(k))) {
          if (hasComposer && softPhrases.some((s) => lower.includes(s))) {
            continue;
          }
          return txt;
        }
      }
    }
    return null;
  }

  function resolveImageSrc(img) {
    if (!img) return '';
    let raw = (img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || '').trim();
    if (!raw) {
      const srcset = (img.getAttribute('srcset') || '').trim();
      if (srcset) {
        const first = srcset.split(',')[0] || '';
        raw = first.trim().split(/\\s+/)[0] || '';
      }
    }
    if (!raw || raw.startsWith('data:image/svg+xml')) return '';
    if (raw.startsWith('blob:')) {
      try {
        if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
          const maxDim = 1200;
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL('image/jpeg', 0.86);
          }
        }
      } catch {
        // tainted canvas cannot export blob URL
      }
      return '';
    }
    if (raw.startsWith('data:image/')) {
      return raw.length >= 120 ? raw : '';
    }
    try {
      const resolved = new URL(raw, window.location.href).href;
      if (resolved.startsWith('https://') || resolved.startsWith('http://')) {
        return resolved;
      }
    } catch {
      // ignore invalid URL
    }
    return '';
  }

  function toSafeMdImageUrl(url) {
    return url.replace(/\\(/g, '%28').replace(/\\)/g, '%29');
  }

  function extractImgMarkdown(img, seenUrls) {
    if (!img) return '';
    if (img.closest('nav, aside, header, footer, form, #prompt-textarea, [contenteditable="true"]')) {
      return '';
    }
    const url = resolveImageSrc(img);
    if (!url) return '';
    const safeUrl = toSafeMdImageUrl(url);
    if (seenUrls && (seenUrls.has(url) || seenUrls.has(safeUrl))) return '';
    if (/(\\/favicon|s2\\/favicons|faviconv2|duckduckgo\\.com\\/ip3|gravatar\\.com)/i.test(url)) {
      return '';
    }
    const rect = img.getBoundingClientRect ? img.getBoundingClientRect() : { width: 0, height: 0 };
    const w = Math.max(img.naturalWidth || 0, img.width || 0, Math.round(rect.width || 0));
    const h = Math.max(img.naturalHeight || 0, img.height || 0, Math.round(rect.height || 0));
    if ((w > 0 && w < 48) || (h > 0 && h < 48)) return '';
    const cls = typeof img.className === 'string' ? img.className : '';
    const meta = (img.getAttribute('alt') || '') + ' ' + cls;
    if (/(avatar|favicon|profile|logo|icon)/i.test(meta) && w < 96 && h < 96) {
      return '';
    }
    if (seenUrls) {
      seenUrls.add(url);
      seenUrls.add(safeUrl);
    }
    const alt = (img.getAttribute('alt') || 'Image').replace(/[\\[\\]\\r\\n]+/g, ' ').trim() || 'Image';
    return '![' + alt + '](' + safeUrl + ')';
  }

  function collectSupplementalImages(container, existingMd, maxImages) {
    if (!container) return [];
    const limit = maxImages || 6;
    const seenUrls = new Set();
    const out = [];
    const imgs = container.querySelectorAll('img');
    for (const img of imgs) {
      if (out.length >= limit) break;
      if (img.closest('[data-message-author-role="user"], [data-turn="user"]')) continue;
      const candidateUrl = resolveImageSrc(img);
      if (!candidateUrl) continue;
      const safeCandidate = toSafeMdImageUrl(candidateUrl);
      if (existingMd && (existingMd.includes(candidateUrl) || existingMd.includes(safeCandidate))) {
        seenUrls.add(candidateUrl);
        seenUrls.add(safeCandidate);
        continue;
      }
      const imd = extractImgMarkdown(img, seenUrls);
      if (imd) out.push(imd);
    }
    return out;
  }

  const CODE_LANG_ALIASES = {
    python: 'python', python3: 'python', py: 'python',
    javascript: 'javascript', js: 'javascript', node: 'javascript', nodejs: 'javascript',
    typescript: 'typescript', ts: 'typescript', jsx: 'jsx', tsx: 'tsx',
    'c++': 'cpp', cpp: 'cpp', cxx: 'cpp', cc: 'cpp',
    'c#': 'csharp', csharp: 'csharp', cs: 'csharp',
    'f#': 'fsharp', fsharp: 'fsharp',
    'objective-c': 'objc', 'objective c': 'objc', objc: 'objc',
    c: 'c', java: 'java', go: 'go', golang: 'go', rust: 'rust', rs: 'rust',
    ruby: 'ruby', rb: 'ruby', php: 'php', swift: 'swift', kotlin: 'kotlin', kt: 'kotlin',
    scala: 'scala', dart: 'dart', r: 'r', matlab: 'matlab', julia: 'julia',
    perl: 'perl', lua: 'lua', elixir: 'elixir', erlang: 'erlang',
    haskell: 'haskell', hs: 'haskell', ocaml: 'ocaml', clojure: 'clojure',
    zig: 'zig', solidity: 'solidity', sol: 'solidity',
    bash: 'bash', sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', terminal: 'bash',
    powershell: 'powershell', pwsh: 'powershell', ps1: 'powershell',
    batch: 'batch', bat: 'batch', cmd: 'batch',
    html: 'html', html5: 'html', css: 'css', css3: 'css', scss: 'scss', sass: 'sass', less: 'less',
    sql: 'sql', mysql: 'sql', postgresql: 'sql', postgres: 'sql', sqlite: 'sql', plsql: 'sql', tsql: 'sql',
    graphql: 'graphql', gql: 'graphql', prisma: 'prisma',
    json: 'json', jsonc: 'json', json5: 'json',
    yaml: 'yaml', yml: 'yaml', toml: 'toml', ini: 'ini', env: 'ini', dotenv: 'ini',
    xml: 'xml', svg: 'svg', mermaid: 'mermaid', markdown: 'markdown', md: 'markdown',
    dockerfile: 'dockerfile', docker: 'dockerfile', makefile: 'makefile', make: 'makefile',
    cmake: 'cmake', nginx: 'nginx', terraform: 'hcl', hcl: 'hcl', tf: 'hcl',
    protobuf: 'protobuf', proto: 'protobuf', latex: 'latex', tex: 'latex',
    vue: 'vue', svelte: 'svelte', astro: 'astro',
    assembly: 'asm', asm: 'asm', vhdl: 'vhdl', verilog: 'verilog',
    fortran: 'fortran', cobol: 'cobol', groovy: 'groovy',
    vb: 'vb', vba: 'vb', vbnet: 'vb', csv: 'csv', diff: 'diff', patch: 'diff',
    regex: 'regex', http: 'http', plaintext: 'text', 'plain text': 'text', text: 'text', txt: 'text'
  };

  function normalizeCodeLang(raw) {
    const trimmed = (raw || '').trim().toLowerCase();
    if (!trimmed) return '';
    const hasPrefix = /^(?:language|lang)-/i.test(trimmed);
    const cleaned = trimmed.replace(/^(?:language|lang)-/i, '').trim();
    if (CODE_LANG_ALIASES[cleaned]) return CODE_LANG_ALIASES[cleaned];
    if (hasPrefix && /^[a-z0-9_+#.-]{1,24}$/i.test(cleaned)) return cleaned;
    return '';
  }

  function extractCodeBodyText(bodyEl) {
    if (!bodyEl) return '';
    const cmLines = bodyEl.querySelectorAll ? bodyEl.querySelectorAll('.cm-line') : [];
    if (cmLines && cmLines.length > 0) {
      return Array.from(cmLines)
        .map((l) => (l.textContent || '').replace(/[\\u200B\\uFEFF]/g, ''))
        .join('\\n')
        .replace(/\\n+$/, '');
    }
    const lineNodes = bodyEl.querySelectorAll ? bodyEl.querySelectorAll('.line, [class*="code-line"]') : [];
    if (lineNodes && lineNodes.length >= 2) {
      return Array.from(lineNodes)
        .map((l) => (l.textContent || '').replace(/[\\u200B\\uFEFF]/g, ''))
        .join('\\n')
        .replace(/\\n+$/, '');
    }
    const parts = [];
    const walkCode = (n) => {
      if (!n) return;
      if (n.nodeType === Node.TEXT_NODE) {
        parts.push(n.textContent || '');
        return;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      const t = n.tagName.toLowerCase();
      if (t === 'button' || t === 'svg' || t === 'script' || t === 'style') return;
      if (t === 'br') {
        parts.push('\\n');
        return;
      }
      for (const ch of n.childNodes) {
        walkCode(ch);
      }
    };
    walkCode(bodyEl);
    const walked = parts.join('').replace(/[\\u200B\\uFEFF]/g, '').replace(/\\n+$/, '');
    if (walked) return walked;
    return (bodyEl.textContent || '').replace(/[\\u200B\\uFEFF]/g, '').replace(/\\n+$/, '');
  }

  function detectLangFromNode(el, headerText) {
    const candidates = [el];
    if (el && el.querySelectorAll) {
      for (const sub of el.querySelectorAll('code, .cm-editor, .cm-content')) {
        candidates.push(sub);
      }
    }
    if (el && el.parentElement) candidates.push(el.parentElement);
    for (const node of candidates) {
      if (!node) continue;
      const cls = typeof node.className === 'string' ? node.className : '';
      const match = cls.match(/\\b(?:language|lang)-([a-z0-9_+#.-]+)/i);
      if (match) {
        return normalizeCodeLang('language-' + match[1]) || match[1].toLowerCase();
      }
      const attrLang =
        (node.getAttribute && (node.getAttribute('data-language') || node.getAttribute('data-lang'))) || '';
      if (attrLang) {
        return normalizeCodeLang(attrLang) || attrLang.trim().toLowerCase();
      }
    }
    return normalizeCodeLang(headerText || '');
  }

  function getNonButtonTextOutside(container, excludeEl) {
    if (!container) return '';
    const parts = [];
    const walk = (n) => {
      if (!n || n === excludeEl) return;
      if (n.nodeType === Node.TEXT_NODE) {
        const t = (n.textContent || '').trim();
        if (t && !/^(?:copy|copy code|copied!?|edit|run|wrap)$/i.test(t)) {
          parts.push(t);
        }
        return;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      const t = n.tagName.toLowerCase();
      if (
        t === 'button' ||
        t === 'svg' ||
        t === 'script' ||
        t === 'style' ||
        (n.getAttribute && n.getAttribute('aria-hidden') === 'true')
      ) {
        return;
      }
      for (const ch of n.childNodes) {
        walk(ch);
      }
    };
    walk(container);
    return parts.join(' ').replace(/\\s+/g, ' ').trim();
  }

  function formatFencedCode(lang, codeText) {
    const tick3 = '\`\`\`';
    const tick4 = '\`\`\`\`';
    const fence = codeText.includes(tick3) ? tick4 : tick3;
    return '\\n\\n' + fence + (lang || '') + '\\n' + codeText + '\\n' + fence + '\\n\\n';
  }

  function hasProseOutside(root, codeBody) {
    if (!root || !root.querySelectorAll) return false;
    const prose = root.querySelectorAll('p, ul, ol, h1, h2, h3, h4, h5, h6, blockquote, table, img');
    for (const p of prose) {
      if (!(codeBody === p || (codeBody.contains && codeBody.contains(p)))) {
        return true;
      }
    }
    return false;
  }

  function tryExtractCodeBlock(el) {
    if (!el) return null;
    const tag = el.tagName.toLowerCase();
    const isDirect =
      tag === 'pre' ||
      tag === 'code-block' ||
      (el.classList &&
        (el.classList.contains('cm-editor') ||
          el.classList.contains('cm-content') ||
          el.classList.contains('hljs') ||
          el.classList.contains('shiki') ||
          el.classList.contains('prism-code'))) ||
      (el.getAttribute && el.getAttribute('role') === 'code');

    if (isDirect) {
      const body =
        (el.querySelector && (el.querySelector('.cm-content') || el.querySelector('code'))) || el;
      const headerText = body !== el ? getNonButtonTextOutside(el, body) : '';
      const codeText = extractCodeBodyText(body);
      if (!codeText.trim()) return '';
      const lang = detectLangFromNode(el, headerText);
      return formatFencedCode(lang, codeText);
    }

    if (tag === 'div' || tag === 'section' || tag === 'figure') {
      const cmEditors = el.querySelectorAll ? Array.from(el.querySelectorAll('.cm-editor')) : [];
      const cmContents =
        cmEditors.length === 0 && el.querySelectorAll
          ? Array.from(el.querySelectorAll('.cm-content'))
          : [];
      const pres = el.querySelectorAll ? Array.from(el.querySelectorAll('pre')) : [];
      if (cmEditors.length > 1 || cmContents.length > 1 || pres.length > 1) return null;

      const codes = el.querySelectorAll ? Array.from(el.querySelectorAll('code')) : [];
      const cm = cmEditors[0] || cmContents[0] || null;
      const pre = pres[0] || null;
      const singleCode = !cm && !pre && codes.length === 1 ? codes[0] : null;
      const body = cm || pre || singleCode;
      if (!body || body === el) return null;
      if (hasProseOutside(el, body)) return null;

      const outsideText = getNonButtonTextOutside(el, body);
      const headerLang = normalizeCodeLang(outsideText);
      if (cm || pre) {
        if (outsideText && !headerLang) return null;
      } else if (!headerLang) {
        return null;
      }

      const innerBody =
        (body.querySelector && body.querySelector('.cm-content')) ||
        (body.tagName.toLowerCase() === 'pre'
          ? (body.querySelector && body.querySelector('code')) || body
          : body);
      const codeText = extractCodeBodyText(innerBody);
      if (!codeText.trim()) return '';
      const lang = detectLangFromNode(body, outsideText) || headerLang;
      return formatFencedCode(lang, codeText);
    }

    return null;
  }

  function extractMathTex(el) {
    if (!el) return '';
    if (el.querySelector) {
      const ann = el.querySelector(
        'annotation[encoding="application/x-tex"], annotation[encoding="application/x-latex"], script[type^="math/tex"]'
      );
      if (ann && ann.textContent) {
        return ann.textContent.replace(/[\\u200B\\uFEFF]/g, '').trim();
      }
    }
    const attrTex =
      (el.getAttribute && (el.getAttribute('data-tex') || el.getAttribute('data-formula'))) || '';
    return attrTex.replace(/[\\u200B\\uFEFF]/g, '').trim();
  }

  function nodeToMarkdown(node, seenUrls) {
    seenUrls = seenUrls || new Set();
    if (!node) return '';
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node;
    const tag = el.tagName.toLowerCase();
    const cls = typeof el.className === 'string' ? el.className : '';
    const testId = (el.getAttribute('data-testid') || '').toLowerCase();
    if (tag === 'button') {
      const imgs = el.querySelectorAll('img');
      if (!imgs || imgs.length === 0) return '';
      const imgParts = [];
      for (const im of imgs) {
        const imd = extractImgMarkdown(im, seenUrls);
        if (imd) imgParts.push(imd);
      }
      return imgParts.length > 0 ? '\\n\\n' + imgParts.join('\\n\\n') + '\\n\\n' : '';
    }
    if (
      tag === 'svg' ||
      tag === 'script' ||
      tag === 'style' ||
      tag === 'noscript' ||
      tag === 'time' ||
      el.getAttribute('aria-hidden') === 'true' ||
      el.getAttribute('role') === 'status' ||
      testId.includes('timestamp') ||
      (el.classList &&
        (el.classList.contains('sr-only') ||
          el.classList.contains('visually-hidden') ||
          el.classList.contains('katex-mathml'))) ||
      /\\b(sr-only|visually-hidden|katex-mathml)\\b/i.test(cls)
    ) {
      return '';
    }
    if (
      (el.classList && (el.classList.contains('katex-display') || el.classList.contains('math-display'))) ||
      (tag === 'mjx-container' && el.getAttribute('display') === 'true') ||
      (tag === 'math' && el.getAttribute('display') === 'block')
    ) {
      const tex = extractMathTex(el);
      if (tex) {
        return '\\n\\n$$\\n' + tex + '\\n$$\\n\\n';
      }
    }
    if (
      (el.classList && (el.classList.contains('katex') || el.classList.contains('math-inline'))) ||
      tag === 'mjx-container' ||
      tag === 'math'
    ) {
      const tex = extractMathTex(el);
      if (tex) {
        return '$' + tex + '$';
      }
    }
    if (tag === 'img') {
      const imd = extractImgMarkdown(el, seenUrls);
      return imd ? '\\n\\n' + imd + '\\n\\n' : '';
    }
    if (tag === 'br') return '\\n';
    if (tag === 'hr') return '\\n---\\n';
    const codeBlockMd = tryExtractCodeBlock(el);
    if (codeBlockMd !== null) {
      return codeBlockMd;
    }
    if (tag === 'code') {
      const txt = extractCodeBodyText(el);
      const lang = detectLangFromNode(el, '');
      if (/\\n/.test(txt) || lang) {
        return formatFencedCode(lang, txt);
      }
      return '\`' + txt.replace(/\`/g, '\\\\\`') + '\`';
    }
    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((cell) => {
          const rawCell = nodeToMarkdown(cell, seenUrls) || (cell.textContent || '');
          return rawCell
            .replace(/\\r?\\n+/g, ' ')
            .replace(/\\s{2,}/g, ' ')
            .trim()
            .replace(/\\|/g, '\\\\|');
        })
      ).filter((r) => r.length > 0);
      if (rows.length === 0) return '';
      const colCount = Math.max(...rows.map((r) => r.length));
      const padRow = (r) => {
        const padded = r.slice();
        while (padded.length < colCount) padded.push('');
        return padded;
      };
      const headerRow = padRow(rows[0]);
      const header = '| ' + headerRow.join(' | ') + ' |';
      const sep = '| ' + headerRow.map(() => '---').join(' | ') + ' |';
      const body = rows
        .slice(1)
        .map((r) => '| ' + padRow(r).join(' | ') + ' |')
        .join('\\n');
      return '\\n\\n' + [header, sep, body].filter(Boolean).join('\\n') + '\\n\\n';
    }
    const childParts = [];
    let prevWasBlock = false;
    const blockTags = new Set(['div', 'section', 'article', 'header', 'footer', 'aside', 'figure', 'figcaption']);
    for (const c of el.childNodes) {
      const part = nodeToMarkdown(c, seenUrls);
      if (!part) continue;
      const cTag = c.nodeType === Node.ELEMENT_NODE ? c.tagName.toLowerCase() : '';
      const currIsBlock = blockTags.has(cTag);
      if (childParts.length > 0) {
        const prev = childParts[childParts.length - 1];
        if ((prevWasBlock || currIsBlock) && !prev.endsWith('\\n') && !part.startsWith('\\n')) {
          childParts.push('\\n');
        } else if (
          prev.endsWith('$') &&
          !prev.endsWith('$$') &&
          part.startsWith('$') &&
          !part.startsWith('$$')
        ) {
          childParts.push(' ');
        }
      }
      childParts.push(part);
      prevWasBlock = currIsBlock;
    }
    const childrenMd = childParts.join('');
    if (tag === 'h1') return '\\n# ' + childrenMd.trim() + '\\n\\n';
    if (tag === 'h2') return '\\n## ' + childrenMd.trim() + '\\n\\n';
    if (tag === 'h3') return '\\n### ' + childrenMd.trim() + '\\n\\n';
    if (tag === 'h4' || tag === 'h5' || tag === 'h6') return '\\n#### ' + childrenMd.trim() + '\\n\\n';
    if (tag === 'strong' || tag === 'b') {
      const t = childrenMd.trim();
      return t ? '**' + t + '**' : '';
    }
    if (tag === 'em' || tag === 'i') {
      const t = childrenMd.trim();
      return t ? '*' + t + '*' : '';
    }
    if (tag === 'a') {
      const href = el.getAttribute('href') || '';
      const t = childrenMd.trim();
      if (!t) return '';
      if (/^(!\\[[^\\]]*\\]\\([^)]+\\)\\s*)+$/.test(t)) {
        return '\\n\\n' + t + '\\n\\n';
      }
      return href && !href.startsWith('javascript:') ? '[' + t + '](' + href + ')' : t;
    }
    if (tag === 'li') {
      const parentTag = el.parentElement ? el.parentElement.tagName.toLowerCase() : 'ul';
      const prefix = parentTag === 'ol' ? '1. ' : '- ';
      return prefix + childrenMd.trim() + '\\n';
    }
    if (tag === 'ul' || tag === 'ol') {
      return '\\n' + childrenMd + '\\n';
    }
    if (tag === 'blockquote') {
      return '\\n' + childrenMd.trim().split('\\n').map((l) => '> ' + l).join('\\n') + '\\n\\n';
    }
    if (tag === 'p') {
      const t = childrenMd.trim();
      return t ? t + '\\n\\n' : '';
    }
    return childrenMd;
  }

  function extractCleanMarkdown(el) {
    if (!el) return '';
    const seenUrls = new Set();
    const md = stripChromeInPage(nodeToMarkdown(el, seenUrls).replace(/\\n{3,}/g, '\\n\\n').trim());
    if (md) return md;
    return stripChromeInPage(el.innerText || '');
  }

  const ICON_LIGATURES = /\\b(keyboard_arrow_down|keyboard_arrow_up|arrow_drop_down|arrow_drop_up|expand_more|expand_less|chevron_down|chevron_right|check_circle|check|auto_awesome|spark|sparkles|bolt|lock|verified)\\b/gi;
  const EXCLUDED_CONTROL_LABELS = new Set([
    'new chat', 'tools', 'attach', 'add files', 'upload', 'settings', 'help', 'menu',
    'share', 'more', 'sign in', 'log in', 'upgrade', 'canvas', 'deep research', 'image',
    'send', 'stop', 'microphone', 'voice', 'dictate'
  ]);
  const MODEL_HINT_RE = /\\b(gemini|hydrogen|helium|lithium|carbon|neon|argon|pro|flash|thinking|fast|ultra|nano|claude|fable|mythos|sonnet|opus|haiku|gpt|chatgpt|astra|sol|luna|terra|o[1-9]|mini|instant|auto|reasoning)\\b/i;

  function cleanControlString(raw) {
    return (raw || '')
      .replace(ICON_LIGATURES, ' ')
      .replace(/[\\r\\n\\t]+/g, ' ')
      .replace(/\\s+/g, ' ')
      .trim();
  }

  function readCleanControlText(root) {
    if (!root) return '';
    const parts = [];
    const walk = (n) => {
      if (!n) return;
      if (n.nodeType === Node.TEXT_NODE) {
        const t = n.textContent || '';
        if (t.trim()) parts.push(t);
        return;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      const el = n;
      const tag = el.tagName.toLowerCase();
      if (
        tag === 'svg' ||
        tag === 'mat-icon' ||
        tag === 'script' ||
        tag === 'style' ||
        el.getAttribute('aria-hidden') === 'true' ||
        el.classList.contains('material-icons') ||
        el.classList.contains('material-symbols-outlined') ||
        el.classList.contains('material-symbols-rounded') ||
        el.classList.contains('google-symbols') ||
        el.classList.contains('sr-only') ||
        el.classList.contains('cdk-visually-hidden')
      ) {
        return;
      }
      for (const child of el.childNodes) {
        walk(child);
      }
    };
    walk(root);
    const cleaned = cleanControlString(parts.join(' '));
    if (cleaned) return cleaned;
    return cleanControlString(root.innerText || root.getAttribute('aria-label') || '');
  }

  function extractMenuLines(item) {
    const rawText = [];
    const walk = (n) => {
      if (!n) return;
      if (n.nodeType === Node.TEXT_NODE) {
        const t = cleanControlString(n.textContent || '');
        if (t) rawText.push(t);
        return;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      const el = n;
      const tag = el.tagName.toLowerCase();
      if (
        tag === 'svg' ||
        tag === 'mat-icon' ||
        tag === 'script' ||
        tag === 'style' ||
        el.getAttribute('aria-hidden') === 'true' ||
        el.classList.contains('material-icons') ||
        el.classList.contains('material-symbols-outlined') ||
        el.classList.contains('material-symbols-rounded') ||
        el.classList.contains('google-symbols') ||
        el.classList.contains('sr-only') ||
        el.classList.contains('cdk-visually-hidden')
      ) {
        return;
      }
      for (const child of el.childNodes) {
        walk(child);
      }
    };
    walk(item);
    const deduped = [];
    for (const part of rawText) {
      if (deduped.length === 0 || deduped[deduped.length - 1] !== part) {
        deduped.push(part);
      }
    }
    if (deduped.length > 0) return deduped;
    return cleanControlString(item.innerText || '')
      .split('\\n')
      .map(cleanControlString)
      .filter(Boolean);
  }

  function findModelPickerButton(profile) {
    const explicitCandidates = findAllVisible(profile.modelPickerButtonSelectors);
    for (const btn of explicitCandidates) {
      const label = readCleanControlText(btn);
      if (label && label.length <= 80 && !EXCLUDED_CONTROL_LABELS.has(label.toLowerCase())) {
        return btn;
      }
    }
    const containers = document.querySelectorAll('header, form, fieldset, bard-mode-switcher, input-area-v2, [data-test-id*="mode" i], main');
    for (const container of containers) {
      const buttons = container.querySelectorAll('button[aria-haspopup], button.mat-mdc-menu-trigger');
      for (const btn of buttons) {
        if (!isVisible(btn)) continue;
        const label = readCleanControlText(btn);
        if (!label || label.length > 70) continue;
        if (EXCLUDED_CONTROL_LABELS.has(label.toLowerCase())) continue;
        if (MODEL_HINT_RE.test(label)) {
          return btn;
        }
      }
    }
    return null;
  }

  function extractResponseModel(latestEl) {
    if (!latestEl) return null;
    const slugHost =
      latestEl.closest('[data-message-model-slug], [data-model-slug], [data-model-id]') ||
      latestEl.querySelector('[data-message-model-slug], [data-model-slug], [data-model-id]');
    if (slugHost) {
      const rawSlug =
        slugHost.getAttribute('data-message-model-slug') ||
        slugHost.getAttribute('data-model-slug') ||
        slugHost.getAttribute('data-model-id');
      if (rawSlug) return cleanControlString(rawSlug);
    }
    const parentTurn = latestEl.closest('article, model-response, [data-testid*="message"]') || latestEl.parentElement;
    if (parentTurn) {
      const badge = parentTurn.querySelector('.model-badge, [data-test-id*="model-name"], [data-testid*="model-name"]');
      if (badge && isVisible(badge)) {
        const text = readCleanControlText(badge);
        if (text && text.length <= 60) return text;
      }
    }
    return null;
  }
`;
function buildProbeScript(profile) {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const composer = findFirstVisible(profile.composerSelectors);
    const hasComposer = Boolean(composer);
    if (detectChallenge(hasComposer)) {
      return {
        state: 'challenge_required',
        url: window.location.href,
        detectedModel: null,
        availableModels: [],
        rateLimitText: null,
        responseCount: 0,
        latestText: '',
        isGenerating: false
      };
    }
    if (detectLoginRequired(profile, hasComposer)) {
      return {
        state: 'login_required',
        url: window.location.href,
        detectedModel: null,
        availableModels: [],
        rateLimitText: null,
        responseCount: 0,
        latestText: '',
        isGenerating: false
      };
    }
    const rateLimitText = detectRateLimitBanner(profile, hasComposer);
    const picker = findModelPickerButton(profile);
    const detectedModel = picker ? readCleanControlText(picker) || null : null;
    const snapshot = extractLatestAssistantSnapshot(profile);
    const responses = { length: snapshot.responseCount };
    const latestText = snapshot.latestMarkdown;
    const isGenerating = Boolean(findFirstVisible(profile.streamingIndicatorSelectors) || findFirstVisible(profile.stopButtonSelectors));
    if (rateLimitText && !isGenerating) {
      return {
        state: 'rate_limited',
        url: window.location.href,
        detectedModel,
        availableModels: detectedModel ? [detectedModel] : [],
        rateLimitText,
        responseCount: responses.length,
        latestText,
        isGenerating
      };
    }
    return {
      state: hasComposer ? 'ready' : 'not_loaded',
      url: window.location.href,
      detectedModel,
      availableModels: detectedModel ? [detectedModel] : [],
      rateLimitText: null,
      responseCount: responses.length,
      latestText,
      isGenerating
    };
  })()`;
}
function isTemporaryChatUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const search = parsed.search.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    return search.includes("temporary-chat=true") || search.includes("incognito") || path.includes("incognito");
  } catch {
    return false;
  }
}
function buildStartNewChatScript(profile) {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const btn = findFirstVisible(profile.newChatSelectors);
    if (btn) {
      btn.click();
      return { clicked: true, fallbackUrl: profile.newChatUrl };
    }
    return { clicked: false, fallbackUrl: profile.newChatUrl };
  })()`;
}
function buildStartTemporaryChatScript(profile) {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const href = (window.location.href || '').toLowerCase();
    const isTempUrl = href.includes('temporary-chat=true') || href.includes('incognito');
    const activeEl = findFirstVisible(profile.temporaryChatActiveSelectors || []);
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, [role="banner"], [data-testid*="banner"]'));
    const hasTempHeading = headings.some((el) => {
      if (!isVisible(el)) return false;
      const txt = (el.textContent || '').trim();
      return /\\b(?:temporary\\s*chat|incognito(?:\\s*chat)?)\\b/i.test(txt) && txt.length < 140;
    });
    if (isTempUrl || activeEl || hasTempHeading) {
      return { activated: true, clicked: false, fallbackUrl: profile.temporaryChatUrl || profile.newChatUrl };
    }

    const explicitBtn = findFirstVisible(profile.temporaryChatSelectors || []);
    if (explicitBtn) {
      explicitBtn.click();
      return { activated: true, clicked: true, fallbackUrl: profile.temporaryChatUrl || profile.newChatUrl };
    }

    const candidates = queryAllDeep('button, a[role="button"], [role="button"]');
    for (const el of candidates) {
      if (!isVisible(el)) continue;
      const label = [
        el.getAttribute('aria-label') || '',
        el.getAttribute('title') || '',
        el.textContent || ''
      ].join(' ').trim();
      if (/\\b(?:exit|leave|turn\\s*off)\\b/i.test(label)) continue;
      if (/\\b(?:temporary\\s*chat|incognito)\\b/i.test(label) && label.length < 80) {
        el.click();
        return { activated: true, clicked: true, fallbackUrl: profile.temporaryChatUrl || profile.newChatUrl };
      }
    }

    return { activated: false, clicked: false, fallbackUrl: profile.temporaryChatUrl || profile.newChatUrl };
  })()`;
}
function buildDiscoverModelsScript(profile) {
  return `(async () => {
    const profile = ${JSON.stringify(profile)};
    // discover_models
    ${SHARED_DOM_HELPERS_JS}
    const picker = findModelPickerButton(profile);
    if (!picker) {
      return { activeLabel: null, rawOptions: [] };
    }
    const activeLabel = readCleanControlText(picker) || null;
    picker.click();
    await new Promise((r) => setTimeout(r, 300));

    const items = findAllVisible(profile.modelMenuItemSelectors);
    const rawOptions = items
      .map((item) => {
        const lines = extractMenuLines(item);
        const joinedLower = lines.join(' ').toLowerCase();
        const ariaDisabled =
          item.getAttribute('aria-disabled') === 'true' ||
          item.hasAttribute('disabled') ||
          item.getAttribute('data-disabled') === 'true';
        const locked =
          ariaDisabled ||
          joinedLower.includes('upgrade') ||
          joinedLower.includes('unlock') ||
          joinedLower.includes('subscribe') ||
          joinedLower.includes('get plus') ||
          joinedLower.includes('get pro');
        const selected =
          item.getAttribute('aria-checked') === 'true' ||
          item.getAttribute('aria-selected') === 'true' ||
          item.classList.contains('selected') ||
          Boolean(item.querySelector('[data-selected="true"], .checkmark'));
        return { lines, locked, selected };
      })
      .filter((opt) => opt.lines.length > 0);

    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    } catch {
      // ignore
    }

    return { activeLabel, rawOptions };
  })()`;
}
function buildSwitchModelScript(profile, modelId, extraAliases = []) {
  const aliases = Array.from(
    /* @__PURE__ */ new Set([
      ...extraAliases.map((a) => a.toLowerCase()),
      ...profile.modelAliases[modelId] ?? [],
      modelId.toLowerCase()
    ])
  );
  return `(async () => {
    const profile = ${JSON.stringify(profile)};
    const aliases = ${JSON.stringify(aliases)};
    ${SHARED_DOM_HELPERS_JS}
    const matchesAlias = (txt) => {
      const norm = cleanControlString(txt).toLowerCase();
      return Boolean(norm) && aliases.some((a) => norm.includes(a));
    };

    const picker = findModelPickerButton(profile);
    if (!picker) {
      return { status: 'picker_not_present', activeLabel: null, availableOptions: [], rawOptions: [] };
    }

    const initialLabel = readCleanControlText(picker);
    if (matchesAlias(initialLabel)) {
      return { status: 'already_selected', activeLabel: initialLabel || null, availableOptions: initialLabel ? [initialLabel] : [], rawOptions: [] };
    }

    picker.click();
    await new Promise((r) => setTimeout(r, 280));

    const items = findAllVisible(profile.modelMenuItemSelectors);
    const rawOptions = items
      .map((item) => {
        const lines = extractMenuLines(item);
        const joinedLower = lines.join(' ').toLowerCase();
        const ariaDisabled =
          item.getAttribute('aria-disabled') === 'true' ||
          item.hasAttribute('disabled') ||
          item.getAttribute('data-disabled') === 'true';
        const locked =
          ariaDisabled ||
          joinedLower.includes('upgrade') ||
          joinedLower.includes('unlock') ||
          joinedLower.includes('subscribe') ||
          joinedLower.includes('get plus') ||
          joinedLower.includes('get pro');
        const selected =
          item.getAttribute('aria-checked') === 'true' ||
          item.getAttribute('aria-selected') === 'true' ||
          item.classList.contains('selected');
        return { lines, locked, selected, item };
      })
      .filter((opt) => opt.lines.length > 0);

    const availableOptions = rawOptions.map((o) => o.lines[0]).filter(Boolean);
    const serializeRaw = () => rawOptions.map(({ lines, locked, selected }) => ({ lines, locked, selected }));

    const closeMenu = async () => {
      const fire = (target) => {
        try {
          target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
          target.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
        } catch {
          // ignore
        }
      };
      if (document.activeElement) fire(document.activeElement);
      fire(document);
      await new Promise((r) => setTimeout(r, 100));
      if (findAllVisible(profile.modelMenuItemSelectors).length > 0) {
        try {
          picker.click();
        } catch {
          // ignore
        }
        await new Promise((r) => setTimeout(r, 100));
      }
    };

    for (const opt of rawOptions) {
      const combined = opt.lines.join(' ');
      if (!matchesAlias(combined)) continue;

      if (opt.locked) {
        await closeMenu();
        return {
          status: 'locked_plan',
          activeLabel: initialLabel || null,
          availableOptions,
          rawOptions: serializeRaw(),
          reason: 'Model requires an upgraded plan on ' + profile.displayName + ': ' + opt.lines[0]
        };
      }

      opt.item.click();
      await new Promise((r) => setTimeout(r, 220));
      const updatedPicker = findModelPickerButton(profile);
      const nextLabel = updatedPicker ? readCleanControlText(updatedPicker) : opt.lines[0];
      return {
        status: 'switched',
        activeLabel: nextLabel || opt.lines[0],
        availableOptions,
        rawOptions: serializeRaw()
      };
    }

    await closeMenu();
    return {
      status: 'not_found',
      activeLabel: initialLabel || null,
      availableOptions,
      rawOptions: serializeRaw()
    };
  })()`;
}
function buildFocusAndClearComposerScript(profile) {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const composer = findFirstVisible(profile.composerSelectors);
    if (!composer) {
      return { ok: false, isTextarea: false };
    }
    composer.focus();
    const tag = composer.tagName.toLowerCase();
    if (tag === 'textarea' || tag === 'input') {
      const proto = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(composer, '');
      else composer.value = '';
      composer.dispatchEvent(new Event('input', { bubbles: true }));
      return { ok: true, isTextarea: true };
    }
    try {
      const range = document.createRange();
      range.selectNodeContents(composer);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      document.execCommand('delete', false);
    } catch {
      composer.textContent = '';
    }
    return { ok: true, isTextarea: false };
  })()`;
}
function buildAttachFilesScript(profile, attachments) {
  const payload = attachments.map((a) => ({
    name: a.name,
    mimeType: a.mimeType,
    dataBase64: a.dataBase64,
    kind: a.kind
  }));
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    const filesData = ${JSON.stringify(payload)};
    // attach_files
    ${SHARED_DOM_HELPERS_JS}
    if (!filesData || filesData.length === 0) {
      return { attached: false, method: 'none', count: 0 };
    }
    const dt = new DataTransfer();
    for (const item of filesData) {
      try {
        const bin = atob(item.dataBase64 || '');
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        const file = new File([bytes], item.name || 'attachment', {
          type: item.mimeType || 'application/octet-stream'
        });
        dt.items.add(file);
      } catch {
        // skip malformed attachment
      }
    }
    if (dt.files.length === 0) {
      return { attached: false, method: 'none', count: 0 };
    }

    const fileInputs = queryAllDeep('input[type="file"]').filter((el) => !el.disabled);
    const hasNonImage = filesData.some((f) => f.kind !== 'image');
    const chosenInput =
      fileInputs.find((el) => {
        const accept = (el.getAttribute('accept') || '').trim().toLowerCase();
        if (!hasNonImage) return true;
        return !accept || !accept.startsWith('image/');
      }) || fileInputs[0];

    if (chosenInput) {
      try {
        chosenInput.files = dt.files;
        chosenInput.dispatchEvent(new Event('input', { bubbles: true }));
        chosenInput.dispatchEvent(new Event('change', { bubbles: true }));
        return { attached: true, method: 'file_input', count: dt.files.length };
      } catch {
        // fall back to paste/drop on composer
      }
    }

    const composer = findFirstVisible(profile.composerSelectors);
    if (!composer) {
      return { attached: false, method: 'none', count: 0 };
    }
    composer.focus();
    let dispatched = false;
    try {
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      });
      composer.dispatchEvent(pasteEvent);
      dispatched = true;
    } catch {
      // ignore if ClipboardEvent constructor is restricted
    }
    try {
      const dropEvent = new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      });
      composer.dispatchEvent(dropEvent);
      dispatched = true;
    } catch {
      // ignore if DragEvent constructor is restricted
    }
    return {
      attached: dispatched,
      method: dispatched ? 'paste_drop' : 'none',
      count: dispatched ? dt.files.length : 0
    };
  })()`;
}
function buildVerifyAndSubmitScript(profile, fallbackText) {
  return `(async () => {
    const profile = ${JSON.stringify(profile)};
    const fallbackText = ${JSON.stringify(fallbackText)};
    ${SHARED_DOM_HELPERS_JS}
    const composer = findFirstVisible(profile.composerSelectors);
    if (!composer) {
      return { composerFound: false, hasText: false, submitted: false, needsEnterKey: false, reason: 'Composer not found' };
    }

    const readValue = () => {
      const tag = composer.tagName.toLowerCase();
      if (tag === 'textarea' || tag === 'input') return (composer.value || '').trim();
      return (composer.innerText || composer.textContent || '').trim();
    };

    if (!readValue()) {
      composer.focus();
      const tag = composer.tagName.toLowerCase();
      if (tag === 'textarea' || tag === 'input') {
        const proto = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) setter.call(composer, fallbackText);
        else composer.value = fallbackText;
        composer.dispatchEvent(new Event('input', { bubbles: true }));
        composer.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        let inserted = false;
        try {
          inserted = document.execCommand('insertText', false, fallbackText);
        } catch {
          inserted = false;
        }
        if (!readValue()) {
          try {
            const dt = new DataTransfer();
            dt.setData('text/plain', fallbackText);
            composer.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
          } catch {
            // ignore
          }
        }
        if (!readValue()) {
          composer.textContent = fallbackText;
          composer.dispatchEvent(new InputEvent('input', { bubbles: true, data: fallbackText, inputType: 'insertText' }));
        }
      }
    }

    const hasText = Boolean(readValue());
    if (!hasText) {
      return { composerFound: true, hasText: false, submitted: false, needsEnterKey: false, reason: 'Failed to populate composer' };
    }

    let sendBtn = null;
    for (let i = 0; i < 4; i++) {
      const candidate = findFirstVisible(profile.sendButtonSelectors);
      if (candidate && !candidate.hasAttribute('disabled') && candidate.getAttribute('aria-disabled') !== 'true') {
        sendBtn = candidate;
        break;
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    if (sendBtn) {
      sendBtn.click();
      await new Promise((r) => setTimeout(r, 250));
      return { composerFound: true, hasText: true, submitted: true, needsEnterKey: false, composerCleared: !readValue() };
    }

    return { composerFound: true, hasText: true, submitted: false, needsEnterKey: true, composerCleared: false };
  })()`;
}
function buildCheckComposerEmptyScript(profile) {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const composer = findFirstVisible(profile.composerSelectors);
    if (!composer) return { found: false, empty: true };
    const tag = composer.tagName.toLowerCase();
    const value = (tag === 'textarea' || tag === 'input') ? (composer.value || '') : (composer.innerText || composer.textContent || '');
    return { found: true, empty: !value.trim() };
  })()`;
}
function buildReadResponseScript(profile, promptAnchor = "", submittedPrompt = "", previousReplyText = "") {
  return `(() => {
    // read_response
    const profile = ${JSON.stringify(profile)};
    const promptAnchor = ${JSON.stringify(promptAnchor)};
    const submittedPrompt = ${JSON.stringify(submittedPrompt)};
    const previousReplyText = ${JSON.stringify(previousReplyText)};
    ${SHARED_DOM_HELPERS_JS}
    const composer = findFirstVisible(profile.composerSelectors);
    const hasComposer = Boolean(composer);
    if (detectChallenge(hasComposer)) {
      return {
        state: 'challenge_required',
        url: window.location.href,
        rateLimitText: null,
        responseCount: 0,
        latestMarkdown: '',
        isGenerating: false,
        detectedModel: null,
        responseModel: null,
        anchorMatched: false
      };
    }
    if (detectLoginRequired(profile, hasComposer)) {
      return {
        state: 'login_required',
        url: window.location.href,
        rateLimitText: null,
        responseCount: 0,
        latestMarkdown: '',
        isGenerating: false,
        detectedModel: null,
        responseModel: null,
        anchorMatched: false
      };
    }
    const rateLimitText = detectRateLimitBanner(profile, hasComposer);
    const picker = findModelPickerButton(profile);
    const detectedModel = picker ? readCleanControlText(picker) || null : null;
    const snapshot = extractLatestAssistantSnapshot(
      profile,
      promptAnchor,
      submittedPrompt,
      previousReplyText
    );
    const responses = { length: snapshot.responseCount };
    const responseModel = extractResponseModel(snapshot.latestEl);
    const latestMarkdown = snapshot.latestMarkdown;
    const isGenerating = Boolean(findFirstVisible(profile.streamingIndicatorSelectors) || findFirstVisible(profile.stopButtonSelectors));
    if (rateLimitText && !isGenerating && !(responses.length > 0 && latestMarkdown.length > 0)) {
      return {
        state: 'rate_limited',
        url: window.location.href,
        rateLimitText,
        responseCount: responses.length,
        latestMarkdown,
        isGenerating: false,
        detectedModel,
        responseModel,
        anchorMatched: snapshot.anchorMatched,
        diagnostics: snapshot.diagnostics
      };
    }
    return {
      state: 'ready',
      url: window.location.href,
      rateLimitText,
      responseCount: responses.length,
      latestMarkdown,
      isGenerating,
      detectedModel,
      responseModel,
      anchorMatched: snapshot.anchorMatched,
      diagnostics: snapshot.diagnostics
    };
  })()`;
}
function buildClickStopScript(profile) {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const stopBtn = findFirstVisible(profile.stopButtonSelectors);
    if (stopBtn) {
      stopBtn.click();
      return true;
    }
    return false;
  })()`;
}
function buildCheckAttachmentUploadScript(profile) {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    // check_attachment_upload
    ${SHARED_DOM_HELPERS_JS}
    const composer = findFirstVisible(profile.composerSelectors);
    const root =
      (composer && composer.closest('form')) ||
      (composer && composer.closest('[data-testid*="composer"], main, fieldset')) ||
      (composer && composer.parentElement) ||
      document.body;

    const sendBtn = findFirstVisible(profile.sendButtonSelectors);
    const sendDisabled = Boolean(
      sendBtn &&
        (sendBtn.hasAttribute('disabled') || sendBtn.getAttribute('aria-disabled') === 'true')
    );

    let hasAttachmentUi = false;
    let isUploading = false;

    if (root && root.querySelectorAll) {
      const imgs = Array.from(root.querySelectorAll('img'));
      for (const img of imgs) {
        if (!isVisible(img)) continue;
        const src = (img.getAttribute('src') || '').toLowerCase();
        if (
          src.startsWith('blob:') ||
          src.startsWith('data:') ||
          src.includes('estuary') ||
          src.includes('oaiusercontent')
        ) {
          hasAttachmentUi = true;
          break;
        }
      }

      if (!hasAttachmentUi) {
        const removeBtns = root.querySelectorAll(
          'button[aria-label*="remove" i], button[aria-label*="delete" i], [data-testid*="attachment" i], [data-testid*="file-tile" i]'
        );
        for (const el of removeBtns) {
          if (isVisible(el)) {
            hasAttachmentUi = true;
            break;
          }
        }
      }

      const spinners = root.querySelectorAll(
        '[role="progressbar"], .animate-spin, [aria-label*="uploading" i], [data-testid*="upload-progress" i]'
      );
      for (const el of spinners) {
        if (isVisible(el)) {
          isUploading = true;
          break;
        }
      }
    }

    return { hasAttachmentUi, isUploading, sendDisabled };
  })()`;
}
function estimateRoughTokens(text) {
  return Math.max(1, Math.ceil(text.length / 4));
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function isConversationSpecificUrl(rawUrl) {
  try {
    const pathname = new URL(rawUrl).pathname;
    return /^\/(?:c|chat|app)\/[^/]+/i.test(pathname);
  } catch {
    return false;
  }
}
function normalizeConversationUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return (rawUrl || "").trim().replace(/\/+$/, "");
  }
}
function isEchoOfSubmittedPrompt(candidate, currentPrompt, fullPrompt) {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const cand = norm(candidate);
  if (!cand) return true;
  if (/^(?:you said:|show less|show more|copy|edit|share)$/i.test(cand)) return true;
  if (cand.startsWith("[Switchboard Shared Context]") || cand.includes("[Current Request]") || cand.includes("Thread Continuity Handoff") || cand.includes("[Recent Conversation Before Handoff]")) {
    return true;
  }
  const anchor = norm(currentPrompt);
  if (anchor && (cand === anchor || anchor.length >= 6 && cand.length <= anchor.length + 40 && cand.includes(anchor))) {
    return true;
  }
  const submitted = norm(fullPrompt);
  if (submitted && submitted.length >= 24 && (cand === submitted || cand.length >= 24 && (submitted.includes(cand) || cand.includes(submitted.slice(0, 120))))) {
    return true;
  }
  return false;
}
class WebSessionAdapter {
  constructor(providerId, vendor, driver, options) {
    this.providerId = providerId;
    this.vendor = vendor;
    this.driver = driver;
    this.profile = SITE_DOM_PROFILES[providerId];
    this.pollIntervalMs = options?.pollIntervalMs ?? 300;
    this.firstTokenTimeoutMs = options?.firstTokenTimeoutMs ?? 25e3;
    this.totalTimeoutMs = options?.totalTimeoutMs ?? 18e4;
    this.stablePollsRequired = options?.stablePollsRequired ?? 5;
    this.stuckGeneratingTimeoutMs = options?.stuckGeneratingTimeoutMs ?? 12e3;
  }
  kind = "web_tab";
  profile;
  pollIntervalMs;
  firstTokenTimeoutMs;
  totalTimeoutMs;
  stablePollsRequired;
  stuckGeneratingTimeoutMs;
  isExplicitAuthUrl(url) {
    const lower = (url || "").toLowerCase();
    return this.profile.loginHosts.some((host) => lower.includes(host)) || lower.includes("/login") || lower.includes("/auth") || lower.includes("signin");
  }
  async checkAvailability() {
    const status = this.driver.getTabStatus(this.providerId);
    return {
      ready: status.state === "ready",
      hasToken: status.state === "ready",
      cliInstalled: false,
      cliPath: null,
      statusMessage: status.statusMessage,
      webSessionState: status.state,
      detectedModel: status.detectedModel
    };
  }
  throwForProbeState(probe, modelKey) {
    if (probe.state === "challenge_required") {
      this.driver.reportBridgeStatus(this.providerId, {
        state: "challenge_required",
        url: probe.url,
        statusMessage: `Verification check required on ${this.profile.displayName}. Open Web Tabs to complete.`
      });
      throw new ProviderExecutionError(
        `${this.profile.displayName} requires a human verification check. Open the ${this.profile.displayName} Web Tab to complete it.`,
        {
          providerId: this.providerId,
          modelKey,
          isUnavailable: true
        }
      );
    }
    if (probe.state === "login_required") {
      this.driver.reportBridgeStatus(this.providerId, {
        state: "login_required",
        url: probe.url,
        statusMessage: `Sign in required on ${this.profile.displayName}`
      });
      throw new ProviderExecutionError(
        `${this.profile.displayName} is not signed in. Open the ${this.profile.displayName} Web Tab to sign in.`,
        {
          providerId: this.providerId,
          modelKey,
          httpStatus: 401,
          isAuthError: true
        }
      );
    }
    if (probe.state === "rate_limited") {
      const reason = probe.rateLimitText || `${this.profile.displayName} rate limit reached`;
      this.driver.reportBridgeStatus(this.providerId, {
        state: "rate_limited",
        url: probe.url,
        statusMessage: reason
      });
      throw new ProviderExecutionError(reason, {
        providerId: this.providerId,
        modelKey,
        httpStatus: 429,
        isQuotaError: true
      });
    }
  }
  async streamTurn(req, onEvent) {
    return this.driver.withTabLock(this.providerId, async () => {
      await this.driver.ensureTabReadyForBridge(this.providerId);
      try {
        if (req.signal.aborted) {
          throw new Error("Aborted");
        }
        onEvent({ type: "status", message: `Checking ${this.profile.displayName} session...` });
        let probe = await this.driver.executeScript(
          this.providerId,
          buildProbeScript(this.profile)
        );
        this.throwForProbeState(probe, req.modelKey);
        if (probe.state !== "ready") {
          throw new ProviderExecutionError(
            `${this.profile.displayName} chat composer is not ready (${probe.state}). Open Web Tabs to inspect.`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          );
        }
        const binding = this.driver.getThreadBinding(this.providerId);
        const lastAssistant = [...req.recentMessages].reverse().find((m) => m.role === "assistant" && m.providerId);
        const sameProvider = !lastAssistant || lastAssistant.providerId === this.providerId;
        const sameModel = !binding?.modelId || binding.modelId === req.modelId || (lastAssistant?.modelId ? lastAssistant.modelId === req.modelId : false);
        const onBoundConversation = probe.responseCount > 0 || Boolean(binding?.lastUrl) && isConversationSpecificUrl(binding.lastUrl) && normalizeConversationUrl(probe.url) === normalizeConversationUrl(binding.lastUrl);
        const isSameConversation = Boolean(
          binding && binding.threadId === req.threadId && Boolean(binding.temporary) === Boolean(req.temporary) && sameProvider && sameModel && onBoundConversation
        );
        const resetStepMs = Math.min(250, Math.max(10, this.pollIntervalMs * 2));
        if (req.temporary && !isSameConversation) {
          onEvent({
            type: "status",
            message: `Starting temporary chat on ${this.profile.displayName}...`
          });
          if (this.providerId === "web-chatgpt" && this.profile.temporaryChatUrl) {
            if (probe.responseCount > 0 || !isTemporaryChatUrl(probe.url)) {
              await this.driver.navigateToUrl(this.providerId, this.profile.temporaryChatUrl);
              for (let attempt = 0; attempt < 12; attempt++) {
                await sleep(resetStepMs);
                probe = await this.driver.executeScript(
                  this.providerId,
                  buildProbeScript(this.profile)
                );
                this.throwForProbeState(probe, req.modelKey);
                if (probe.state === "ready" && probe.responseCount === 0) {
                  break;
                }
              }
            }
          } else {
            if (probe.responseCount > 0 || isConversationSpecificUrl(probe.url)) {
              const started = await this.driver.executeScript(this.providerId, buildStartNewChatScript(this.profile));
              if (!started.clicked) {
                await this.driver.navigateToUrl(this.providerId, started.fallbackUrl);
              }
              for (let attempt = 0; attempt < 10; attempt++) {
                await sleep(resetStepMs);
                probe = await this.driver.executeScript(
                  this.providerId,
                  buildProbeScript(this.profile)
                );
                this.throwForProbeState(probe, req.modelKey);
                if (probe.state === "ready" && probe.responseCount === 0 && !isConversationSpecificUrl(probe.url)) {
                  break;
                }
              }
            }
            const tempRes = await this.driver.executeScript(this.providerId, buildStartTemporaryChatScript(this.profile));
            if (!tempRes.activated && !tempRes.clicked && tempRes.fallbackUrl && tempRes.fallbackUrl !== this.profile.newChatUrl) {
              await this.driver.navigateToUrl(this.providerId, tempRes.fallbackUrl);
            }
            if (tempRes.clicked || !tempRes.activated && tempRes.fallbackUrl !== this.profile.newChatUrl) {
              for (let attempt = 0; attempt < 8; attempt++) {
                await sleep(resetStepMs);
                probe = await this.driver.executeScript(
                  this.providerId,
                  buildProbeScript(this.profile)
                );
                this.throwForProbeState(probe, req.modelKey);
                if (probe.state === "ready") {
                  break;
                }
              }
            }
          }
        } else if (!req.temporary && (binding?.temporary || isTemporaryChatUrl(probe.url))) {
          await this.driver.navigateToUrl(this.providerId, this.profile.newChatUrl);
          for (let attempt = 0; attempt < 12; attempt++) {
            await sleep(resetStepMs);
            probe = await this.driver.executeScript(
              this.providerId,
              buildProbeScript(this.profile)
            );
            this.throwForProbeState(probe, req.modelKey);
            if (probe.state === "ready" && probe.responseCount === 0 && !isTemporaryChatUrl(probe.url)) {
              break;
            }
          }
        } else if (!isSameConversation && (probe.responseCount > 0 || isConversationSpecificUrl(probe.url))) {
          const started = await this.driver.executeScript(this.providerId, buildStartNewChatScript(this.profile));
          if (!started.clicked) {
            await this.driver.navigateToUrl(this.providerId, started.fallbackUrl);
          }
          let navigatedFallback = !started.clicked;
          for (let attempt = 0; attempt < 12; attempt++) {
            await sleep(resetStepMs);
            probe = await this.driver.executeScript(
              this.providerId,
              buildProbeScript(this.profile)
            );
            this.throwForProbeState(probe, req.modelKey);
            if (probe.state === "ready" && probe.responseCount === 0 && !isConversationSpecificUrl(probe.url)) {
              break;
            }
            if (attempt === 4 && !navigatedFallback) {
              navigatedFallback = true;
              await this.driver.navigateToUrl(this.providerId, started.fallbackUrl);
            }
          }
          if (probe.state !== "ready") {
            throw new ProviderExecutionError(
              `${this.profile.displayName} failed to reset composer for new thread.`,
              {
                providerId: this.providerId,
                modelKey: req.modelKey,
                isUnavailable: true
              }
            );
          }
        }
        onEvent({ type: "status", message: `Selecting model on ${this.profile.displayName}...` });
        const extraAliases = this.driver.getDiscoveredModelAliases?.(this.providerId, req.modelId) ?? [];
        const switchRes = await this.driver.executeScript(
          this.providerId,
          buildSwitchModelScript(this.profile, req.modelId, extraAliases)
        );
        if (switchRes.rawOptions && switchRes.rawOptions.length > 0) {
          this.driver.syncRawDiscoveredOptions?.(
            this.providerId,
            switchRes.activeLabel,
            switchRes.rawOptions
          );
        }
        if (switchRes.status === "locked_plan") {
          throw new ProviderExecutionError(
            switchRes.reason || `${req.modelId} requires a higher plan on ${this.profile.displayName}`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          );
        }
        const resolveLabel = (raw) => {
          if (!raw) return null;
          const resolved = this.driver.resolveDisplayedModelLabel?.(this.providerId, raw);
          return resolved || cleanModelLabel(raw) || null;
        };
        const confirmedLabel = resolveLabel(switchRes.activeLabel || probe.detectedModel);
        const buildMismatchNote = (actual) => {
          if (!actual) return null;
          const normActual = actual.toLowerCase();
          const normReq = req.modelId.toLowerCase();
          const normReqClean = cleanModelLabel(req.modelId).toLowerCase();
          if (normActual === normReq || normActual === normReqClean || normActual.includes(normReqClean)) {
            return null;
          }
          if (switchRes.status === "switched" || switchRes.status === "already_selected") {
            return null;
          }
          return `Live site used ${actual} (requested ${req.modelId} was not selectable in picker)`;
        };
        let lastEmittedConfirmed = null;
        if (confirmedLabel) {
          lastEmittedConfirmed = confirmedLabel;
          const note = buildMismatchNote(confirmedLabel);
          this.driver.reportBridgeStatus(this.providerId, {
            detectedModel: confirmedLabel,
            availableModels: switchRes.availableOptions ?? probe.availableModels
          });
          onEvent({
            type: "model_confirmed",
            modelId: confirmedLabel,
            displayName: `${confirmedLabel} (${this.profile.displayName})`,
            note
          });
        }
        let fullPrompt = buildWebBridgePrompt(req, { isSameConversation });
        const initialResponseCount = probe.responseCount;
        const initialLastText = probe.latestText;
        const lastAssistantPlainText = lastAssistant ? lastAssistant.blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim() : "";
        const previousReplyText = (initialLastText || (isSameConversation ? lastAssistantPlainText : "")).trim();
        const focused = await this.driver.executeScript(
          this.providerId,
          buildFocusAndClearComposerScript(this.profile)
        );
        if (!focused.ok) {
          throw new ProviderExecutionError(
            `Could not focus ${this.profile.displayName} prompt box.`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          );
        }
        let attachedFiles = false;
        if (req.attachments && req.attachments.length > 0) {
          onEvent({
            type: "status",
            message: `Attaching ${req.attachments.length} file${req.attachments.length === 1 ? "" : "s"} to ${this.profile.displayName}...`
          });
          let attachRes = {
            attached: false,
            method: "none",
            count: 0
          };
          if (this.driver.attachFiles) {
            attachRes = await this.driver.attachFiles(this.providerId, req.attachments).catch(() => ({ attached: false, method: "none", count: 0 }));
          }
          if (!attachRes.attached) {
            attachRes = await this.driver.executeScript(
              this.providerId,
              buildAttachFilesScript(this.profile, req.attachments)
            ).catch(() => ({ attached: false, method: "none", count: 0 }));
          }
          attachedFiles = attachRes.attached;
          if (!attachedFiles) {
            const textFallbacks = req.attachments.filter((a) => a.textContent && a.textContent.trim()).map((a) => `[Attached File: ${a.name}]
${a.textContent.slice(0, 12e3)}`);
            if (textFallbacks.length > 0) {
              fullPrompt = `${textFallbacks.join("\n\n")}

${fullPrompt}`;
            }
          }
        }
        await this.driver.insertText(this.providerId, fullPrompt);
        if (attachedFiles) {
          onEvent({
            type: "status",
            message: `Waiting for ${this.profile.displayName} upload to finish...`
          });
          const stepMs = Math.min(400, Math.max(5, this.pollIntervalMs));
          const maxChecks = this.pollIntervalMs >= 100 ? 20 : 4;
          for (let i = 0; i < maxChecks; i += 1) {
            await sleep(stepMs);
            const up = await this.driver.executeScript(this.providerId, buildCheckAttachmentUploadScript(this.profile)).catch(
              () => ({})
            );
            if (up.hasAttachmentUi === void 0 && up.isUploading === void 0 && up.sendDisabled === void 0) {
              break;
            }
            if ((up.hasAttachmentUi || i >= 3) && !up.isUploading && !up.sendDisabled) {
              break;
            }
          }
        }
        onEvent({ type: "status", message: `Submitting prompt to ${this.profile.displayName}...` });
        const submitRes = await this.driver.executeScript(
          this.providerId,
          buildVerifyAndSubmitScript(this.profile, fullPrompt)
        );
        if (!submitRes.composerFound || !submitRes.hasText) {
          throw new ProviderExecutionError(
            submitRes.reason || `Failed to insert prompt into ${this.profile.displayName}.`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          );
        }
        if (!submitRes.submitted && submitRes.needsEnterKey) {
          await this.driver.pressKey(this.providerId, "Return");
        } else if (submitRes.submitted && submitRes.composerCleared === false) {
          await sleep(Math.min(600, Math.max(10, this.pollIntervalMs * 3)));
          const stillThere = await this.driver.executeScript(
            this.providerId,
            buildCheckComposerEmptyScript(this.profile)
          ).catch(() => ({ found: true, empty: true }));
          if (stillThere.found && !stillThere.empty) {
            await this.driver.pressKey(this.providerId, "Return");
          }
        }
        onEvent({ type: "status", message: `Prompt sent to ${this.profile.displayName}. Waiting for reply...` });
        const startedAt = Date.now();
        let lastStatusAt = 0;
        let firstResponseSeenAt = null;
        let generationStarted = false;
        let emittedText = "";
        let lastNonEmptyMarkdown = "";
        let lastTextChangedAt = startedAt;
        let stablePolls = 0;
        let consecutiveLoginPolls = 0;
        let lastUrl = probe.url;
        let latestReadModel = confirmedLabel;
        let minResponseCountSeen = initialResponseCount;
        let lastReadCount = initialResponseCount;
        let lastIsGenerating = false;
        while (true) {
          if (req.signal.aborted) {
            await this.driver.executeScript(this.providerId, buildClickStopScript(this.profile)).catch(() => {
            });
            throw new Error("Aborted");
          }
          await sleep(this.pollIntervalMs);
          const read = await this.driver.executeScript(
            this.providerId,
            buildReadResponseScript(
              this.profile,
              req.currentPrompt.trim(),
              fullPrompt.trim(),
              previousReplyText
            )
          );
          lastUrl = read.url;
          lastReadCount = read.responseCount;
          lastIsGenerating = read.isGenerating;
          if (read.state === "challenge_required") {
            this.throwForProbeState(read, req.modelKey);
          } else if (read.state === "login_required") {
            if (this.isExplicitAuthUrl(read.url)) {
              this.throwForProbeState(read, req.modelKey);
            }
            consecutiveLoginPolls += 1;
            if (consecutiveLoginPolls >= 2 && read.responseCount === 0 && !read.isGenerating) {
              this.throwForProbeState(read, req.modelKey);
            }
            continue;
          } else {
            consecutiveLoginPolls = 0;
          }
          if (read.state === "rate_limited" && !read.isGenerating && !read.latestMarkdown.trim() && !lastNonEmptyMarkdown.trim()) {
            this.throwForProbeState(read, req.modelKey);
          }
          const observed = resolveLabel(read.responseModel || read.detectedModel);
          if (observed) {
            latestReadModel = observed;
          }
          minResponseCountSeen = Math.min(minResponseCountSeen, read.responseCount);
          if (read.isGenerating) {
            generationStarted = true;
          }
          const rawCurrent = read.latestMarkdown;
          const currentCandidate = rawCurrent && !isEchoOfSubmittedPrompt(rawCurrent, req.currentPrompt, fullPrompt) ? rawCurrent : "";
          const anchorTriggered = Boolean(read.anchorMatched) && Boolean(currentCandidate.trim()) && (!previousReplyText || currentCandidate.trim() !== previousReplyText);
          const hasNewMessageSlot = read.responseCount > initialResponseCount || read.responseCount > minResponseCountSeen || anchorTriggered;
          const hasChangedLatest = read.responseCount > 0 && Boolean(currentCandidate.trim()) && currentCandidate !== initialLastText;
          if (hasNewMessageSlot || hasChangedLatest) {
            const current = currentCandidate;
            if (current) {
              if (firstResponseSeenAt === null) {
                firstResponseSeenAt = Date.now();
              }
              if (current !== lastNonEmptyMarkdown) {
                lastTextChangedAt = Date.now();
              }
              if (emittedText === "") {
                emittedText = current;
                onEvent({ type: "delta", text: current });
              } else if (current.startsWith(emittedText) && current.length > emittedText.length) {
                const delta = current.slice(emittedText.length);
                emittedText = current;
                onEvent({ type: "delta", text: delta });
              }
              if (current === lastNonEmptyMarkdown && !read.isGenerating) {
                stablePolls += 1;
              } else {
                stablePolls = read.isGenerating ? 0 : 1;
              }
              lastNonEmptyMarkdown = current;
              if (stablePolls >= this.stablePollsRequired) {
                break;
              }
            }
          }
          if (lastNonEmptyMarkdown.trim() && Date.now() - lastTextChangedAt >= this.stuckGeneratingTimeoutMs) {
            break;
          }
          const elapsed = Date.now() - startedAt;
          if (firstResponseSeenAt === null && elapsed - lastStatusAt >= 2e3) {
            lastStatusAt = elapsed;
            const diag = read.diagnostics ? `, articles=${read.diagnostics.articlesCount}, markdown=${read.diagnostics.markdownCount}` : "";
            onEvent({
              type: "status",
              message: `Waiting for ${this.profile.displayName} reply (${Math.round(elapsed / 1e3)}s, turns=${read.responseCount}, generating=${read.isGenerating}${diag})...`
            });
          }
          const firstTokenLimit = generationStarted ? Math.max(this.firstTokenTimeoutMs, 6e4) : this.firstTokenTimeoutMs;
          if (firstResponseSeenAt === null && elapsed > firstTokenLimit) {
            const diag = read.diagnostics ? `, articles=${read.diagnostics.articlesCount}, markdown=${read.diagnostics.markdownCount}, composer=${read.diagnostics.hasComposer}` : "";
            console.warn(
              `[WebBridge:${this.providerId}] no reply text after ${elapsed}ms (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}${diag})`
            );
            throw new ProviderExecutionError(
              `${this.profile.displayName} timed out waiting for response to begin (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}${diag}).`,
              {
                providerId: this.providerId,
                modelKey: req.modelKey,
                isUnavailable: true
              }
            );
          }
          if (elapsed > this.totalTimeoutMs) {
            if (lastNonEmptyMarkdown.trim()) {
              break;
            }
            throw new ProviderExecutionError(
              `${this.profile.displayName} timed out waiting for completion (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}).`,
              {
                providerId: this.providerId,
                modelKey: req.modelKey,
                isUnavailable: true
              }
            );
          }
        }
        const finalText = lastNonEmptyMarkdown.trim();
        if (!finalText) {
          throw new ProviderExecutionError(
            `${this.profile.displayName} returned an empty response (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}).`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          );
        }
        const finalActualModel = latestReadModel || confirmedLabel || null;
        const modelSwitchNote = buildMismatchNote(finalActualModel);
        if (finalActualModel && finalActualModel !== lastEmittedConfirmed) {
          onEvent({
            type: "model_confirmed",
            modelId: finalActualModel,
            displayName: `${finalActualModel} (${this.profile.displayName})`,
            note: modelSwitchNote
          });
        }
        this.driver.setThreadBinding(this.providerId, {
          threadId: req.threadId,
          lastUrl,
          modelId: req.modelId,
          temporary: Boolean(req.temporary)
        });
        this.driver.reportBridgeStatus(this.providerId, {
          state: "ready",
          url: lastUrl,
          detectedModel: finalActualModel ?? switchRes.activeLabel ?? null,
          statusMessage: `Connected (${finalActualModel ?? switchRes.activeLabel ?? this.profile.displayName})`
        });
        return {
          text: finalText,
          inputTokens: estimateRoughTokens(fullPrompt),
          outputTokens: estimateRoughTokens(finalText),
          actualModelId: finalActualModel,
          actualModelLabel: finalActualModel,
          modelSwitchNote
        };
      } finally {
        this.driver.releaseTabAfterBridge(this.providerId);
      }
    });
  }
}
const TOKEN_SECRET_KEYS = {
  "free-google-aistudio": GOOGLE_AI_STUDIO_SECRET_KEY,
  "free-github-models": GITHUB_MODELS_SECRET_KEY
};
class ProviderRegistry {
  constructor(db2, secrets, customAdapters, webDriver) {
    this.db = db2;
    this.secrets = secrets;
    const defaults = [
      new GoogleAiStudioAdapter(secrets),
      new GitHubModelsAdapter(secrets),
      new ClaudeCliAdapter(),
      new CodexCliAdapter(),
      new GeminiCliAdapter(),
      new CopilotCliAdapter()
    ];
    if (webDriver) {
      defaults.push(
        new WebSessionAdapter("web-claude", "anthropic", webDriver),
        new WebSessionAdapter("web-chatgpt", "openai", webDriver),
        new WebSessionAdapter("web-gemini", "google", webDriver)
      );
    }
    for (const adapter of customAdapters ?? defaults) {
      this.adapters.set(adapter.providerId, adapter);
    }
  }
  adapters = /* @__PURE__ */ new Map();
  getAdapter(providerId) {
    return this.adapters.get(providerId) ?? null;
  }
  setProviderToken(providerId, token) {
    const secretKey = TOKEN_SECRET_KEYS[providerId];
    if (!secretKey) {
      throw new Error(`Provider '${providerId}' does not accept API tokens`);
    }
    const clean = token.trim();
    if (!clean) {
      throw new Error("Token cannot be empty");
    }
    this.secrets.setSecret(secretKey, clean);
    for (const model of this.db.listProviderModels()) {
      if (model.providerId === providerId && model.status === "unauthenticated") {
        this.db.updateProviderModelHealth(model.modelKey, "healthy", null);
      }
    }
  }
  clearProviderToken(providerId) {
    const secretKey = TOKEN_SECRET_KEYS[providerId];
    if (!secretKey) {
      throw new Error(`Provider '${providerId}' does not accept API tokens`);
    }
    this.secrets.deleteSecret(secretKey);
  }
  async getProviderStatuses() {
    const providers = this.db.listProviders();
    return Promise.all(
      providers.map(async (provider) => {
        const adapter = this.adapters.get(provider.id);
        if (!adapter) {
          return {
            providerId: provider.id,
            kind: provider.kind,
            vendor: provider.vendor,
            displayName: provider.displayName,
            enabled: provider.enabled,
            ready: false,
            hasToken: false,
            cliInstalled: false,
            cliPath: null,
            statusMessage: provider.kind === "web_tab" ? "Not signed in — open Web Tabs" : "No adapter registered",
            webSessionState: provider.kind === "web_tab" ? "not_loaded" : void 0
          };
        }
        const avail = await adapter.checkAvailability();
        return {
          providerId: provider.id,
          kind: provider.kind,
          vendor: provider.vendor,
          displayName: provider.displayName,
          enabled: provider.enabled,
          ready: avail.ready,
          hasToken: avail.hasToken,
          cliInstalled: avail.cliInstalled,
          cliPath: avail.cliPath,
          statusMessage: avail.statusMessage,
          webSessionState: avail.webSessionState,
          detectedModel: avail.detectedModel
        };
      })
    );
  }
  async getUnavailableModelKeys() {
    const statuses = await this.getProviderStatuses();
    const notReadyProviderIds = new Set(
      statuses.filter((s) => !s.enabled || !s.ready).map((s) => s.providerId)
    );
    return this.db.listProviderModels().filter((m) => notReadyProviderIds.has(m.providerId)).map((m) => m.modelKey);
  }
}
const CODING_PATTERNS = [
  /```/,
  /\b(?:function|const|let|var|class|interface|async|await|import|export|SELECT|INSERT|CREATE TABLE)\b/,
  /\b(?:debug|refactor|stack trace|exception|typescript|python|rust|react|electron|sqlite|regex|compile|bug|fix|test|endpoint|schema|algorithm)\b/i,
  /\.[a-z]{1,4}\b/i
];
const REASONING_PATTERNS = [
  /\b(?:architecture|system design|trade-?offs?|compare|evaluate|analyze|prove|derive|theorem|proof|mathematical|optimize|strategy|root cause|security audit|concurrency|deadlock)\b/i
];
const WRITING_PATTERNS = [
  /\b(?:draft|write an? (?:email|essay|blog|post|letter|summary|readme|doc)|summarize|rewrite|paraphrase|proofread|tone)\b/i
];
const MULTI_STEP_PATTERNS = [
  /\b(?:step by step|step-by-step|multi-?step|end-to-end|full implementation|comprehensive|detailed plan|across multiple|migration)\b/i
];
function classifyPrompt(input) {
  const prompt = input.prompt.trim();
  const attachedChars = input.attachedChars ?? 0;
  const threadMessageCount = input.threadMessageCount ?? 0;
  const estimatedInputTokens = Math.max(
    1,
    Math.ceil((prompt.length + attachedChars) / 4) + threadMessageCount * 120
  );
  const signals = [];
  const requiresTools = Boolean(input.requiresTools || input.mode === "code");
  const requiresVision = Boolean(input.requiresVision);
  const hasCodingSignal = input.mode === "code" || CODING_PATTERNS.some((pattern) => pattern.test(prompt));
  const hasComplexCodingSignal = /\b(?:refactor|race condition|deadlock|transaction|concurrency|distributed|scheduler|migration)\b/i.test(
    prompt
  );
  const hasReasoningSignal = REASONING_PATTERNS.some((pattern) => pattern.test(prompt));
  const hasWritingSignal = WRITING_PATTERNS.some((pattern) => pattern.test(prompt));
  const hasMultiStepSignal = MULTI_STEP_PATTERNS.some((pattern) => pattern.test(prompt));
  if (input.mode === "code") signals.push("code_mode");
  if (hasCodingSignal) signals.push("coding_keywords_or_syntax");
  if (hasComplexCodingSignal) signals.push("complex_coding_task");
  if (hasReasoningSignal) signals.push("deep_reasoning_keywords");
  if (hasWritingSignal) signals.push("writing_keywords");
  if (hasMultiStepSignal) signals.push("multi_step_request");
  if (estimatedInputTokens > 32e3) signals.push("long_context_tokens");
  if (requiresTools) signals.push("tools_required");
  if (requiresVision) signals.push("vision_required");
  let taskType = "quick_qa";
  if (estimatedInputTokens > 32e3) {
    taskType = "long_context";
  } else if (input.requiresTools) {
    taskType = "agentic_tools";
  } else if (hasCodingSignal) {
    taskType = "coding";
  } else if (hasReasoningSignal) {
    taskType = "deep_reasoning";
  } else if (hasWritingSignal) {
    taskType = "writing";
  }
  let complexityScore = 0;
  if (prompt.length > 500) complexityScore += 2;
  else if (prompt.length > 160) complexityScore += 1;
  if (estimatedInputTokens > 16e3) complexityScore += 2;
  else if (estimatedInputTokens > 2e3) complexityScore += 1;
  if (hasMultiStepSignal) complexityScore += 2;
  if (hasReasoningSignal) complexityScore += 2;
  if (hasCodingSignal) complexityScore += 1;
  if (hasComplexCodingSignal) complexityScore += 1;
  if (input.mode === "code") complexityScore += 1;
  if (requiresTools) complexityScore += 1;
  if (threadMessageCount >= 10) complexityScore += 1;
  const isShortSimplePrompt = prompt.length < 100 && !hasCodingSignal && !hasReasoningSignal && !hasMultiStepSignal && !requiresTools && estimatedInputTokens < 1e3;
  let complexity = "medium";
  if (isShortSimplePrompt || complexityScore <= 1) {
    complexity = "low";
  } else if (complexityScore >= 4 || taskType === "long_context" || taskType === "deep_reasoning") {
    complexity = "high";
  }
  return {
    taskType,
    complexity,
    estimatedInputTokens,
    requiresTools,
    requiresVision,
    signals
  };
}
const COST_TIER_GENEROSITY = {
  free_generous: 100,
  subscription_generous: 82,
  free_scarce: 55,
  subscription_flagship: 25,
  subscription_scarce: 10
};
function computeAaQualityScore(aa, taskType) {
  if (!aa) return 50;
  const intel = aa.intelligenceIndex ?? 60;
  const coding = aa.codingIndex ?? intel;
  const agentic = aa.agenticIndex ?? intel;
  switch (taskType) {
    case "coding":
      return Number((0.65 * coding + 0.25 * intel + 0.1 * agentic).toFixed(2));
    case "agentic_tools":
      return Number((0.6 * agentic + 0.25 * coding + 0.15 * intel).toFixed(2));
    case "deep_reasoning":
    case "long_context":
      return Number((0.8 * intel + 0.2 * coding).toFixed(2));
    case "writing":
    case "quick_qa":
    default:
      return Number(intel.toFixed(2));
  }
}
class ModelRouter {
  constructor(db2, quotaLedger) {
    this.db = db2;
    this.quotaLedger = quotaLedger;
  }
  selectRoute(request, now = Date.now()) {
    this.quotaLedger.refreshExpiredCooldowns(now);
    const classification = classifyPrompt({
      prompt: request.prompt,
      mode: request.mode,
      attachedChars: request.attachedChars,
      threadMessageCount: request.threadMessageCount,
      requiresTools: request.requiresTools,
      requiresVision: request.requiresVision
    });
    const providers = this.db.listProviders();
    const providersById = new Map(providers.map((p) => [p.id, p]));
    const models = this.db.listProviderModels();
    const aliases = new Map(this.db.listAaAliases().map((a) => [a.modelKey, a.aaSlug]));
    const aaBySlug = new Map(this.db.listAaModels().map((m) => [m.slug, m]));
    const excludedKeys = new Set(request.excludeModelKeys ?? []);
    let topAaScore = 0;
    for (const aaModel of aaBySlug.values()) {
      const s = computeAaQualityScore(aaModel, classification.taskType);
      if (s > topAaScore) topAaScore = s;
    }
    if (topAaScore <= 0) topAaScore = 65;
    const qualityFloor = Math.max(30, topAaScore * 0.72);
    const webFallbackSuggestions = [];
    const seenWebProviders = /* @__PURE__ */ new Set();
    const excluded = [];
    const eligible = [];
    const requiredContext = Math.max(4096, classification.estimatedInputTokens + 2048);
    for (const model of models) {
      const provider = providersById.get(model.providerId);
      if (!provider) continue;
      if (provider.kind === "web_tab") {
        if (provider.enabled && !seenWebProviders.has(provider.id)) {
          seenWebProviders.add(provider.id);
          webFallbackSuggestions.push({
            providerId: provider.id,
            displayName: provider.displayName,
            modelKey: model.modelKey,
            modelName: model.displayName
          });
        }
        if (!request.includeWebTabs) {
          continue;
        }
      }
      if (excludedKeys.has(model.modelKey)) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: "Excluded for this turn (retry / failover)"
        });
        continue;
      }
      if (!provider.enabled) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: "Provider disabled"
        });
        continue;
      }
      if (model.status !== "healthy") {
        const remaining = model.cooldownUntil && model.cooldownUntil > now ? ` (${Math.ceil((model.cooldownUntil - now) / 1e3)}s left)` : "";
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: `Status: ${model.status}${remaining}`
        });
        continue;
      }
      if (model.contextWindow < requiredContext) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: `Context window ${model.contextWindow} < required ${requiredContext}`
        });
        continue;
      }
      if (classification.requiresTools && !model.supportsTools) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: "Model does not support tool calling"
        });
        continue;
      }
      if (classification.requiresVision && !model.supportsVision) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: "Model does not support vision inputs"
        });
        continue;
      }
      const aaSlug = aliases.get(model.modelKey) ?? null;
      const aa = aaSlug ? aaBySlug.get(aaSlug) : void 0;
      const aaQualityScore = computeAaQualityScore(aa, classification.taskType);
      const { rpmUsed, rpdUsed } = this.quotaLedger.getUsageForModel(model.modelKey, now);
      const rpmRatio = model.rpmLimit ? Math.max(0, 1 - rpmUsed / model.rpmLimit) : 1;
      const rpdRatio = model.rpdLimit ? Math.max(0, 1 - rpdUsed / model.rpdLimit) : 1;
      const headroomRatio = Number(Math.min(rpmRatio, rpdRatio).toFixed(2));
      const speedNorm = Math.min(100, (aa?.medianTps ?? 80) / 360 * 100);
      const aaQualityNorm = Math.min(100, aaQualityScore / topAaScore * 100);
      const generosityScore = COST_TIER_GENEROSITY[model.costTier];
      const reasons = [];
      let finalScore = aaQualityNorm;
      if (request.profile === "max_intelligence") {
        finalScore = 0.95 * aaQualityNorm + 0.05 * (headroomRatio * 100);
        reasons.push(`AA ${classification.taskType} quality ${aaQualityScore.toFixed(1)}`);
      } else if (request.profile === "fastest") {
        const floorPenalty = aaQualityScore < qualityFloor ? -35 : 0;
        finalScore = 0.8 * speedNorm + 0.2 * aaQualityNorm + floorPenalty;
        reasons.push(`Speed ${aa?.medianTps ?? "?"} tok/s`, `Quality ${aaQualityScore.toFixed(1)}`);
      } else {
        if (classification.complexity === "low") {
          const qualityFloorBonus = aaQualityScore >= qualityFloor ? 10 : -20;
          finalScore = 0.55 * generosityScore + 0.25 * speedNorm + 0.15 * aaQualityNorm + 0.05 * (headroomRatio * 100) + qualityFloorBonus;
          reasons.push(
            `Low-complexity prompt -> preserves flagship quota (${model.costTier})`,
            `AA quality ${aaQualityScore.toFixed(1)}`
          );
        } else if (classification.complexity === "medium") {
          const scarcePenalty = model.costTier === "subscription_scarce" ? -15 : 0;
          finalScore = 0.55 * aaQualityNorm + 0.3 * generosityScore + 0.15 * (headroomRatio * 100) + scarcePenalty;
          reasons.push(
            `Balanced AA quality (${aaQualityScore.toFixed(1)}) + quota tier (${model.costTier})`
          );
        } else {
          finalScore = 0.82 * aaQualityNorm + 0.13 * (headroomRatio * 100) + 0.05 * generosityScore;
          reasons.push(
            `High-complexity ${classification.taskType} -> prioritizes AA score (${aaQualityScore.toFixed(1)})`
          );
        }
      }
      if (provider.kind === "free_endpoint") {
        reasons.push("Zero-cost free tier");
      } else if (provider.kind === "web_tab") {
        reasons.push("Embedded Web Chat Bridge");
      } else {
        reasons.push("Subscription CLI");
      }
      eligible.push({
        modelKey: model.modelKey,
        providerId: provider.id,
        providerName: provider.displayName,
        providerKind: provider.kind,
        providerVendor: provider.vendor,
        modelId: model.modelId,
        displayName: model.displayName,
        costTier: model.costTier,
        contextWindow: model.contextWindow,
        aaSlug,
        aaName: aa?.name ?? null,
        intelligenceIndex: aa?.intelligenceIndex ?? null,
        codingIndex: aa?.codingIndex ?? null,
        agenticIndex: aa?.agenticIndex ?? null,
        medianTps: aa?.medianTps ?? null,
        aaQualityScore,
        headroomRatio,
        finalScore: Number(finalScore.toFixed(2)),
        reasons
      });
    }
    eligible.sort((a, b) => {
      if (b.finalScore !== a.finalScore) {
        return b.finalScore - a.finalScore;
      }
      const rank = (k) => k === "web_tab" ? 1 : 0;
      return rank(a.providerKind) - rank(b.providerKind);
    });
    let failoverFromPinned = false;
    if (request.profile === "manual_pin" && request.pinnedModelKey) {
      const pinnedIndex = eligible.findIndex((c) => c.modelKey === request.pinnedModelKey);
      if (pinnedIndex >= 0) {
        const [pinned] = eligible.splice(pinnedIndex, 1);
        pinned.reasons = ["Pinned model selected by user", ...pinned.reasons];
        eligible.unshift(pinned);
      } else {
        failoverFromPinned = true;
      }
    } else if (request.profile !== "manual_pin" && request.preferredProviderId) {
      const preferred = eligible.filter((c) => c.providerId === request.preferredProviderId);
      if (preferred.length > 0) {
        const others = eligible.filter((c) => c.providerId !== request.preferredProviderId);
        for (const candidate of preferred) {
          candidate.reasons = [
            `Continuing on fallback provider (${candidate.providerName})`,
            ...candidate.reasons
          ];
        }
        eligible.splice(0, eligible.length, ...preferred, ...others);
      }
    }
    const selected = eligible[0] ?? null;
    const fallbacks = eligible.slice(1);
    let reasonSummary = "No healthy programmatic models available; use a Web Tab handoff.";
    if (selected) {
      reasonSummary = failoverFromPinned ? `Pinned model ${request.pinnedModelKey} unavailable; failed over to ${selected.displayName} (AA ${selected.aaQualityScore.toFixed(1)}).` : `${selected.displayName} selected for ${classification.complexity} ${classification.taskType} (${selected.reasons[0] ?? request.profile}).`;
    }
    return {
      selected,
      fallbacks,
      excluded,
      classification,
      reasonSummary,
      failoverFromPinned,
      webFallbackSuggestions
    };
  }
}
const SECRET_PREFIX = "secret:";
class SecretStore {
  constructor(db2) {
    this.db = db2;
  }
  isEncryptionAvailable() {
    try {
      return electron.safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }
  setSecret(name, plaintext) {
    const key = `${SECRET_PREFIX}${name.trim()}`;
    if (!name.trim()) {
      throw new Error("Secret name cannot be empty");
    }
    if (!this.isEncryptionAvailable()) {
      throw new Error("OS encryption (safeStorage) is unavailable; refusing to store plaintext secret");
    }
    const encrypted = electron.safeStorage.encryptString(plaintext);
    this.db.setRawAppSetting(key, JSON.stringify(encrypted.toString("base64")));
  }
  getSecret(name) {
    const key = `${SECRET_PREFIX}${name.trim()}`;
    const raw = this.db.getRawAppSetting(key);
    if (!raw) return null;
    if (!this.isEncryptionAvailable()) {
      throw new Error("OS encryption (safeStorage) is unavailable; cannot decrypt secret");
    }
    const base64 = JSON.parse(raw);
    return electron.safeStorage.decryptString(Buffer.from(base64, "base64"));
  }
  deleteSecret(name) {
    const key = `${SECRET_PREFIX}${name.trim()}`;
    return this.db.deleteRawAppSetting(key);
  }
}
const VALID_WEB_TABS = /* @__PURE__ */ new Set([
  "web-claude",
  "web-chatgpt",
  "web-gemini"
]);
function isPrivateOrLocalHostname(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (host === "localhost" || host.endsWith(".local") || host === "0.0.0.0" || host === "::1") {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!ipv4Match) return false;
  const a = Number(ipv4Match[1]);
  const b = Number(ipv4Match[2]);
  if (a === 127 || a === 10 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}
function isAllowedRemoteImageUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (isPrivateOrLocalHostname(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}
function resolvePartitionsForImageUrl(rawUrl, tabHint) {
  const partitions = [];
  const pushUnique = (part) => {
    if (!partitions.includes(part)) {
      partitions.push(part);
    }
  };
  if (tabHint && VALID_WEB_TABS.has(tabHint)) {
    pushUnique(`persist:${tabHint}`);
  }
  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase();
    if (host.includes("chatgpt") || host.includes("openai") || host.includes("oaiusercontent")) {
      pushUnique("persist:web-chatgpt");
    } else if (host.includes("claude") || host.includes("anthropic")) {
      pushUnique("persist:web-claude");
    } else if (host.includes("google") || host.includes("gemini") || host.includes("gstatic")) {
      pushUnique("persist:web-gemini");
    }
  } catch {
  }
  for (const tab of VALID_WEB_TABS) {
    pushUnique(`persist:${tab}`);
  }
  return partitions;
}
const MEDIA_PROXY_SCHEME = "switchboard-media";
let schemeRegistered = false;
let protocolRegistered = false;
function registerMediaProxyScheme() {
  if (schemeRegistered) return;
  schemeRegistered = true;
  electron.protocol.registerSchemesAsPrivileged([
    {
      scheme: MEDIA_PROXY_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        bypassCSP: false
      }
    }
  ]);
}
function registerMediaProxyProtocol() {
  if (protocolRegistered) return;
  protocolRegistered = true;
  electron.protocol.handle(MEDIA_PROXY_SCHEME, async (request) => {
    let targetUrl = "";
    let tabHint = null;
    try {
      const parsed = new URL(request.url);
      targetUrl = parsed.searchParams.get("url") ?? "";
      tabHint = parsed.searchParams.get("tab");
    } catch {
      return new Response("Bad Request", { status: 400 });
    }
    if (!isAllowedRemoteImageUrl(targetUrl)) {
      return new Response("Forbidden", { status: 403 });
    }
    const candidates = [
      ...resolvePartitionsForImageUrl(targetUrl, tabHint).map((part) => {
        const s = electron.session.fromPartition(part);
        return { name: part, fetchFn: s.fetch.bind(s) };
      }),
      { name: "default", fetchFn: electron.session.defaultSession.fetch.bind(electron.session.defaultSession) }
    ];
    for (const candidate of candidates) {
      try {
        const resp = await candidate.fetchFn(targetUrl, {
          headers: {
            Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
          },
          signal: AbortSignal.timeout(12e3)
        });
        if (!resp.ok) continue;
        const rawType = resp.headers.get("content-type") || "";
        const ct = rawType.split(";")[0].trim().toLowerCase();
        if (!ct.startsWith("image/") && ct !== "application/octet-stream") {
          continue;
        }
        return new Response(resp.body, {
          status: 200,
          headers: {
            "Content-Type": ct || "image/png",
            "Cache-Control": "private, max-age=3600"
          }
        });
      } catch {
      }
    }
    return new Response("Image unavailable", { status: 502 });
  });
}
function inferWebModelMetadata(tabId, label) {
  const lower = label.toLowerCase();
  const contextWindow = tabId === "web-gemini" ? 1e6 : tabId === "web-claude" ? 1e6 : 256e3;
  const isScarce = lower.includes("fable") || lower.includes("mythos") || lower.includes("astra") || lower.includes("neon") || lower.includes("carbon") || lower.includes("opus") || lower.includes("pro") || lower.includes("ultra") || lower.includes("thinking") || lower.includes("deep research") || lower.includes("reasoning") || lower.includes("gpt-6.2") || lower.includes("gpt-5") || /\bo[134]\b/.test(lower);
  const costTier = isScarce ? "free_scarce" : "free_generous";
  const rpmLimit = isScarce ? 8 : 20;
  const rpdLimit = isScarce ? 40 : 200;
  const supportsVision = !lower.includes("o4-mini") && !lower.includes("o3-mini");
  return {
    contextWindow,
    costTier,
    rpmLimit,
    rpdLimit,
    supportsVision
  };
}
function resolveDisplayedLabelToDiscovered(rawLabel, discovered) {
  if (!rawLabel) return null;
  const cleaned = cleanModelLabel(rawLabel);
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  const exact = discovered.find(
    (d) => d.label.toLowerCase() === lower || d.rawTitle.toLowerCase() === lower
  );
  if (exact) return exact.label;
  const aliasMatch = discovered.find(
    (d) => d.matchAliases.some((alias) => lower.includes(alias) || alias.includes(lower))
  );
  return aliasMatch ? aliasMatch.label : cleaned;
}
function syncDiscoveredWebModels(db2, aaService, tabId, discovered) {
  const unlocked = discovered.filter((m) => !m.locked && m.label.trim().length > 0);
  if (unlocked.length === 0) {
    return { syncedModels: [], aliasMap: {} };
  }
  const profile = SITE_DOM_PROFILES[tabId];
  const seenKeys = /* @__PURE__ */ new Set();
  const aliasMap = {};
  for (const item of unlocked) {
    const modelId = item.label.trim();
    const modelKey = `${tabId}:${slugifyWebModelId(modelId)}`;
    if (seenKeys.has(modelKey)) continue;
    seenKeys.add(modelKey);
    const meta = inferWebModelMetadata(tabId, modelId);
    db2.upsertProviderModel(
      {
        modelKey,
        providerId: tabId,
        modelId,
        displayName: `${modelId} (${profile.displayName})`,
        contextWindow: meta.contextWindow,
        supportsTools: false,
        supportsVision: meta.supportsVision,
        costTier: meta.costTier,
        status: "healthy",
        cooldownUntil: null,
        rpmLimit: meta.rpmLimit,
        rpdLimit: meta.rpdLimit
      },
      false
    );
    aliasMap[modelId] = Array.from(
      /* @__PURE__ */ new Set([...item.matchAliases, modelId.toLowerCase(), item.rawTitle.toLowerCase()])
    );
  }
  for (const existing of db2.listProviderModels()) {
    if (existing.providerId === tabId && !seenKeys.has(existing.modelKey)) {
      db2.deleteProviderModel(existing.modelKey);
    }
  }
  const providerRow = db2.listProviders().find((p) => p.id === tabId);
  if (providerRow) {
    let configObj = {};
    try {
      const parsed = JSON.parse(providerRow.configJson);
      if (parsed && typeof parsed === "object") {
        configObj = parsed;
      }
    } catch {
      configObj = {};
    }
    configObj.discoveredAliases = aliasMap;
    db2.upsertProvider(
      {
        id: providerRow.id,
        kind: providerRow.kind,
        vendor: providerRow.vendor,
        displayName: providerRow.displayName,
        enabled: providerRow.enabled,
        configJson: JSON.stringify(configObj)
      },
      false
    );
  }
  aaService?.recomputeFuzzyAliases();
  const syncedModels = db2.listProviderModels().filter((m) => m.providerId === tabId);
  return { syncedModels, aliasMap };
}
const ALLOWED_AUTH_SUFFIXES = [
  "claude.ai",
  "anthropic.com",
  "chatgpt.com",
  "openai.com",
  "google.com",
  "googleusercontent.com",
  "appleid.apple.com",
  "apple.com",
  "microsoftonline.com",
  "live.com",
  "microsoft.com",
  "github.com",
  "auth0.com",
  "okta.com",
  "cloudflare.com"
];
const GOOGLE_OAUTH_ENTRY_PATHS = /* @__PURE__ */ new Set([
  "/o/oauth2/auth",
  "/o/oauth2/v2/auth",
  "/signin/oauth"
]);
function isAllowedAuthPopupUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (trimmed === "" || trimmed === "about:blank") {
    return true;
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  return ALLOWED_AUTH_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  );
}
function rewriteGoogleOAuthForAccountSelection(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "accounts.google.com") {
    return null;
  }
  const normalizedPath = parsed.pathname.replace(/\/+$/, "").toLowerCase();
  if (!GOOGLE_OAUTH_ENTRY_PATHS.has(normalizedPath)) {
    return null;
  }
  if (!parsed.searchParams.has("client_id") && !parsed.searchParams.has("redirect_uri")) {
    return null;
  }
  const rawPrompt = parsed.searchParams.get("prompt") ?? "";
  const promptParts = rawPrompt.split(/\s+/).map((p) => p.trim()).filter((p) => p.length > 0 && p.toLowerCase() !== "none");
  const hasSelectAccount = promptParts.some((p) => p === "select_account");
  const hasLoginHint = parsed.searchParams.has("login_hint");
  if (hasSelectAccount && !hasLoginHint) {
    return null;
  }
  const nextPromptParts = [
    "select_account",
    ...promptParts.filter((p) => p !== "select_account")
  ];
  parsed.searchParams.set("prompt", nextPromptParts.join(" "));
  parsed.searchParams.delete("login_hint");
  const rewritten = parsed.toString();
  return rewritten === rawUrl ? null : rewritten;
}
function isProviderLogoutUrl(tabId, rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  if (tabId === "web-chatgpt") {
    const isOpenAiHost = host === "chatgpt.com" || host.endsWith(".chatgpt.com") || host === "openai.com" || host.endsWith(".openai.com");
    if (!isOpenAiHost) return false;
    return path.includes("/logout") || path.includes("/api/auth/signout") || parsed.searchParams.get("logged_out") === "true";
  }
  if (tabId === "web-claude") {
    const isClaudeHost = host === "claude.ai" || host.endsWith(".claude.ai") || host === "anthropic.com" || host.endsWith(".anthropic.com");
    if (!isClaudeHost) return false;
    return path.includes("/logout") || path.includes("/signout");
  }
  if (tabId === "web-gemini") {
    if (host !== "accounts.google.com") return false;
    return path.startsWith("/logout") || path.startsWith("/signoutoptions");
  }
  return false;
}
function isPrimaryProviderHost(tabId, rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (tabId === "web-chatgpt") {
    return host === "chatgpt.com" || host === "www.chatgpt.com";
  }
  if (tabId === "web-claude") {
    return host === "claude.ai" || host === "www.claude.ai";
  }
  if (tabId === "web-gemini") {
    return host === "gemini.google.com";
  }
  return false;
}
const TAB_CONFIGS = {
  "web-claude": {
    url: "https://claude.ai",
    displayName: "Claude.ai",
    partition: "persist:web-claude"
  },
  "web-chatgpt": {
    url: "https://chatgpt.com",
    displayName: "ChatGPT Web",
    partition: "persist:web-chatgpt"
  },
  "web-gemini": {
    url: "https://gemini.google.com",
    displayName: "Gemini Web",
    partition: "persist:web-gemini"
  }
};
const ALL_TAB_IDS = ["web-claude", "web-chatgpt", "web-gemini"];
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}
const KNOWN_CONNECTED_SETTING_KEY = "webTabs:knownConnected";
class WebTabManager {
  constructor(db2, aaService) {
    this.db = db2;
    this.aaService = aaService;
    for (const tabId of ALL_TAB_IDS) {
      const cfg = TAB_CONFIGS[tabId];
      this.statusCache.set(tabId, {
        tabId,
        displayName: cfg.displayName,
        url: cfg.url,
        loaded: false,
        state: "not_loaded",
        detectedModel: null,
        availableModels: [],
        statusMessage: "Not loaded yet — open Web Tabs to sign in or click Reconnect",
        checkedAt: 0
      });
    }
    if (this.db) {
      for (const provider of this.db.listProviders()) {
        if (provider.id === "web-claude" || provider.id === "web-chatgpt" || provider.id === "web-gemini") {
          try {
            const parsed = JSON.parse(provider.configJson);
            if (parsed.discoveredAliases && typeof parsed.discoveredAliases === "object") {
              this.discoveredAliases.set(provider.id, parsed.discoveredAliases);
            }
          } catch {
          }
        }
      }
    }
  }
  win = null;
  views = /* @__PURE__ */ new Map();
  activeTabId = "web-claude";
  visible = false;
  attachedTabId = null;
  offscreenAttached = /* @__PURE__ */ new Set();
  activeBridgeTabs = /* @__PURE__ */ new Set();
  statusCache = /* @__PURE__ */ new Map();
  tabLocks = /* @__PURE__ */ new Map();
  threadBindings = /* @__PURE__ */ new Map();
  probeTimers = /* @__PURE__ */ new Map();
  failedRetryTabs = /* @__PURE__ */ new Set();
  discoveredModels = /* @__PURE__ */ new Map();
  discoveredAliases = /* @__PURE__ */ new Map();
  autoDiscoveredTabs = /* @__PURE__ */ new Set();
  configuredSessions = /* @__PURE__ */ new Set();
  activeAuthPopups = /* @__PURE__ */ new Map();
  pendingOAuthCleanupTabs = /* @__PURE__ */ new Set();
  clearedOAuthWhileLoggedOut = /* @__PURE__ */ new Set();
  attachWindow(win) {
    this.win = win;
    for (const [tabId, view] of this.views.entries()) {
      this.ensureOffscreenAttached(tabId, view);
    }
  }
  ensureOffscreenAttached(tabId, view) {
    if (!this.win || this.attachedTabId === tabId || this.offscreenAttached.has(tabId)) {
      return;
    }
    try {
      this.win.contentView.addChildView(view);
      view.setBounds({ x: -12e3, y: -12e3, width: 1280, height: 860 });
      this.offscreenAttached.add(tabId);
    } catch {
    }
  }
  getKnownConnectedTabs() {
    if (!this.db) return [];
    const raw = this.db.getRawAppSetting(KNOWN_CONNECTED_SETTING_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (id) => id === "web-claude" || id === "web-chatgpt" || id === "web-gemini"
      );
    } catch {
      return [];
    }
  }
  markKnownConnected(tabId) {
    if (!this.db) return;
    const existing = new Set(this.getKnownConnectedTabs());
    if (!existing.has(tabId)) {
      existing.add(tabId);
      this.db.setRawAppSetting(KNOWN_CONNECTED_SETTING_KEY, JSON.stringify([...existing]));
    }
    for (const model of this.db.listProviderModels()) {
      if (model.providerId === tabId && model.status === "unauthenticated") {
        this.db.updateProviderModelHealth(model.modelKey, "healthy", null);
      }
    }
  }
  removeKnownConnected(tabId) {
    if (!this.db) return;
    const existing = this.getKnownConnectedTabs();
    if (!existing.includes(tabId)) return;
    const updated = existing.filter((id) => id !== tabId);
    this.db.setRawAppSetting(KNOWN_CONNECTED_SETTING_KEY, JSON.stringify(updated));
  }
  configurePartitionOAuthInterception(partition) {
    if (this.configuredSessions.has(partition)) return;
    this.configuredSessions.add(partition);
    const tabSession = electron.session.fromPartition(partition);
    tabSession.webRequest.onBeforeRequest(
      {
        urls: [
          "https://accounts.google.com/o/oauth2/*",
          "https://accounts.google.com/signin/oauth*"
        ]
      },
      (details, callback) => {
        if (details.method === "GET" && (details.resourceType === "mainFrame" || details.resourceType === "subFrame")) {
          const rewritten = rewriteGoogleOAuthForAccountSelection(details.url);
          if (rewritten && rewritten !== details.url) {
            callback({ redirectURL: rewritten });
            return;
          }
        }
        callback({});
      }
    );
  }
  async clearStaleOAuthSession(tabId) {
    if ((this.activeAuthPopups.get(tabId) ?? 0) > 0) {
      return;
    }
    const cfg = TAB_CONFIGS[tabId];
    const tabSession = electron.session.fromPartition(cfg.partition);
    const targetDomains = tabId === "web-chatgpt" ? [
      "google.com",
      "googleusercontent.com",
      "auth.openai.com",
      "auth0.openai.com",
      "auth.chatgpt.com",
      "openai.com"
    ] : ["google.com", "googleusercontent.com"];
    const targetOrigins = tabId === "web-chatgpt" ? [
      "https://accounts.google.com",
      "https://auth.openai.com",
      "https://auth0.openai.com"
    ] : ["https://accounts.google.com"];
    try {
      const cookies = await tabSession.cookies.get({});
      for (const cookie of cookies) {
        const domain = (cookie.domain ?? "").replace(/^\./, "").toLowerCase();
        if (!domain) continue;
        const matches = targetDomains.some(
          (target) => domain === target || domain.endsWith(`.${target}`)
        );
        if (!matches) continue;
        const cookieUrl = `${cookie.secure ? "https" : "http"}://${domain}${cookie.path || "/"}`;
        await tabSession.cookies.remove(cookieUrl, cookie.name).catch(() => {
        });
      }
      for (const origin of targetOrigins) {
        await tabSession.clearStorageData({ origin }).catch(() => {
        });
      }
      await tabSession.cookies.flushStore().catch(() => {
      });
    } catch {
    }
  }
  scheduleProbe(tabId, delayMs = 600) {
    const prev = this.probeTimers.get(tabId);
    if (prev) clearTimeout(prev);
    const timer = setTimeout(() => {
      this.probeTimers.delete(tabId);
      void this.probeTab(tabId, false).catch(() => {
      });
    }, delayMs);
    this.probeTimers.set(tabId, timer);
  }
  getOrCreateView(tabId) {
    const existing = this.views.get(tabId);
    if (existing) return existing;
    const cfg = TAB_CONFIGS[tabId];
    this.configurePartitionOAuthInterception(cfg.partition);
    const view = new electron.WebContentsView({
      webPreferences: {
        partition: cfg.partition,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false
      }
    });
    view.webContents.setWindowOpenHandler(({ url }) => {
      if (isAllowedAuthPopupUrl(url)) {
        return {
          action: "allow",
          overrideBrowserWindowOptions: {
            width: 540,
            height: 700,
            autoHideMenuBar: true,
            parent: this.win ?? void 0,
            webPreferences: {
              partition: cfg.partition,
              contextIsolation: true,
              nodeIntegration: false,
              sandbox: true
            }
          }
        };
      }
      if (url.startsWith("https://")) {
        void electron.shell.openExternal(url);
      }
      return { action: "deny" };
    });
    view.webContents.on("did-create-window", (childWin) => {
      this.activeAuthPopups.set(tabId, (this.activeAuthPopups.get(tabId) ?? 0) + 1);
      childWin.once("closed", () => {
        const current = this.activeAuthPopups.get(tabId) ?? 0;
        this.activeAuthPopups.set(tabId, Math.max(0, current - 1));
      });
    });
    const handlePossibleLogout = (navUrl) => {
      if (!isProviderLogoutUrl(tabId, navUrl)) return;
      this.pendingOAuthCleanupTabs.add(tabId);
      this.clearedOAuthWhileLoggedOut.delete(tabId);
      this.threadBindings.delete(tabId);
      this.autoDiscoveredTabs.delete(tabId);
    };
    view.webContents.on("did-navigate", (_event, url) => {
      handlePossibleLogout(url);
    });
    view.webContents.on("did-redirect-navigation", (_event, url) => {
      handlePossibleLogout(url);
    });
    view.webContents.on("did-finish-load", () => {
      const currentUrl = view.webContents.getURL();
      if (this.pendingOAuthCleanupTabs.has(tabId) && !/\/logout\b|\/api\/auth\/signout|\/signout/i.test(currentUrl)) {
        this.pendingOAuthCleanupTabs.delete(tabId);
        this.clearedOAuthWhileLoggedOut.add(tabId);
        void this.clearStaleOAuthSession(tabId);
      }
      this.scheduleProbe(tabId, 700);
    });
    view.webContents.on("did-navigate-in-page", () => {
      this.scheduleProbe(tabId, 450);
    });
    view.webContents.on("did-fail-load", (_event, errorCode, _errorDesc, _validatedUrl, isMainFrame) => {
      if (!isMainFrame || errorCode === -3 || this.failedRetryTabs.has(tabId)) {
        return;
      }
      this.failedRetryTabs.add(tabId);
      setTimeout(() => {
        if (!view.webContents.isDestroyed()) {
          void view.webContents.loadURL(cfg.url);
        }
      }, 2e3);
    });
    this.views.set(tabId, view);
    this.ensureOffscreenAttached(tabId, view);
    void view.webContents.loadURL(cfg.url);
    return view;
  }
  async waitForMainFrameLoad(view, timeoutMs = 15e3, forceWait = false) {
    const currentUrl = view.webContents.getURL();
    if (!forceWait && !view.webContents.isLoadingMainFrame() && Boolean(currentUrl) && currentUrl !== "about:blank") {
      return;
    }
    await new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        view.webContents.removeListener("did-finish-load", finish);
        view.webContents.removeListener("did-fail-load", finish);
        resolve();
      };
      const timer = setTimeout(finish, timeoutMs);
      view.webContents.once("did-finish-load", finish);
      view.webContents.once("did-fail-load", finish);
    });
  }
  detachVisibleOrMoveOffscreen() {
    if (!this.win || !this.attachedTabId) return;
    const currentView = this.views.get(this.attachedTabId);
    if (currentView && !currentView.webContents.isDestroyed()) {
      currentView.setBounds({ x: -12e3, y: -12e3, width: 1280, height: 860 });
      this.offscreenAttached.add(this.attachedTabId);
    }
    this.attachedTabId = null;
  }
  setLayout(input) {
    this.activeTabId = input.activeTabId;
    this.visible = input.visible;
    if (!this.win) {
      return this.getState();
    }
    if (!input.visible || !input.bounds || input.bounds.width < 10 || input.bounds.height < 10) {
      this.detachVisibleOrMoveOffscreen();
      return this.getState();
    }
    const view = this.getOrCreateView(input.activeTabId);
    if (this.attachedTabId !== input.activeTabId) {
      this.detachVisibleOrMoveOffscreen();
      if (this.offscreenAttached.has(input.activeTabId)) {
        this.offscreenAttached.delete(input.activeTabId);
      } else {
        this.win.contentView.addChildView(view);
      }
      this.attachedTabId = input.activeTabId;
    }
    view.setBounds({
      x: Math.round(input.bounds.x),
      y: Math.round(input.bounds.y),
      width: Math.round(input.bounds.width),
      height: Math.round(input.bounds.height)
    });
    this.scheduleProbe(input.activeTabId, 500);
    return this.getState();
  }
  navigate(tabId, action) {
    const view = this.getOrCreateView(tabId);
    const wc = view.webContents;
    if (action === "back" && wc.navigationHistory.canGoBack()) {
      wc.navigationHistory.goBack();
    } else if (action === "forward" && wc.navigationHistory.canGoForward()) {
      wc.navigationHistory.goForward();
    } else if (action === "reload") {
      wc.reload();
    } else if (action === "home") {
      void wc.loadURL(TAB_CONFIGS[tabId].url);
    }
    return this.getState();
  }
  loadUrl(tabId, rawUrl) {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") {
      throw new Error("Only https:// URLs are allowed in Web Tabs");
    }
    const view = this.getOrCreateView(tabId);
    void view.webContents.loadURL(parsed.toString());
    return this.getState();
  }
  async clearSession(tabId) {
    const cfg = TAB_CONFIGS[tabId];
    await this.withTabLock(tabId, async () => {
      const tabSession = electron.session.fromPartition(cfg.partition);
      await tabSession.clearStorageData().catch(() => {
      });
      await tabSession.clearCache().catch(() => {
      });
      await tabSession.clearAuthCache().catch(() => {
      });
      await tabSession.cookies.flushStore().catch(() => {
      });
      this.threadBindings.delete(tabId);
      this.autoDiscoveredTabs.delete(tabId);
      this.discoveredModels.delete(tabId);
      this.pendingOAuthCleanupTabs.delete(tabId);
      this.clearedOAuthWhileLoggedOut.add(tabId);
      this.removeKnownConnected(tabId);
      this.statusCache.set(tabId, {
        tabId,
        displayName: cfg.displayName,
        url: cfg.url,
        loaded: true,
        state: "login_required",
        detectedModel: null,
        availableModels: [],
        statusMessage: `Session cleared — sign in to ${cfg.displayName} with any account`,
        checkedAt: Date.now()
      });
      this.emitStatusChanged();
      const alreadyCreated = this.views.has(tabId);
      const view = this.getOrCreateView(tabId);
      if (alreadyCreated && !view.webContents.isDestroyed()) {
        try {
          await withTimeout(view.webContents.loadURL(cfg.url), 12e3, `${tabId} clearSession loadURL`);
        } catch {
        }
      }
    });
    return this.getState();
  }
  getState() {
    const view = this.views.get(this.activeTabId);
    const wc = view?.webContents;
    return {
      activeTabId: this.activeTabId,
      visible: this.visible,
      url: wc?.getURL() || TAB_CONFIGS[this.activeTabId].url,
      canGoBack: wc ? wc.navigationHistory.canGoBack() : false,
      canGoForward: wc ? wc.navigationHistory.canGoForward() : false
    };
  }
  // --- WebTabBridgeDriver implementation ---
  getTabStatus(tabId) {
    return this.statusCache.get(tabId) ?? {
      tabId,
      displayName: TAB_CONFIGS[tabId].displayName,
      url: TAB_CONFIGS[tabId].url,
      loaded: false,
      state: "not_loaded",
      detectedModel: null,
      availableModels: [],
      statusMessage: "Not loaded",
      checkedAt: 0
    };
  }
  getCachedStatuses() {
    return ALL_TAB_IDS.map((id) => this.getTabStatus(id));
  }
  async ensureTabReadyForBridge(tabId) {
    const view = this.getOrCreateView(tabId);
    this.activeBridgeTabs.add(tabId);
    this.ensureOffscreenAttached(tabId, view);
    await this.waitForMainFrameLoad(view, 15e3);
  }
  releaseTabAfterBridge(tabId) {
    this.activeBridgeTabs.delete(tabId);
  }
  async executeScript(tabId, script) {
    const view = this.views.get(tabId);
    if (!view || view.webContents.isDestroyed()) {
      throw new Error(`Web Tab ${tabId} view is not initialized`);
    }
    return await withTimeout(
      view.webContents.executeJavaScript(script, true),
      12e3,
      `${tabId} script`
    );
  }
  async insertText(tabId, text) {
    const view = this.views.get(tabId);
    if (!view || view.webContents.isDestroyed()) {
      throw new Error(`Web Tab ${tabId} view is not initialized`);
    }
    view.webContents.focus();
    try {
      await withTimeout(view.webContents.insertText(text), 4e3, `${tabId} insertText`);
    } catch {
    }
  }
  async pressKey(tabId, key) {
    const view = this.views.get(tabId);
    if (!view || view.webContents.isDestroyed()) return;
    view.webContents.focus();
    view.webContents.sendInputEvent({ type: "keyDown", keyCode: key });
    if (key === "Return") {
      view.webContents.sendInputEvent({ type: "char", keyCode: "\r" });
    }
    view.webContents.sendInputEvent({ type: "keyUp", keyCode: key });
  }
  async attachFiles(tabId, attachments) {
    if (!attachments || attachments.length === 0) {
      return { attached: false, method: "none", count: 0 };
    }
    const view = this.views.get(tabId);
    if (!view || view.webContents.isDestroyed()) {
      return { attached: false, method: "none", count: 0 };
    }
    const uploadDir = node_path.join(node_os.tmpdir(), "switchboard-uploads", node_crypto.randomUUID());
    node_fs.mkdirSync(uploadDir, { recursive: true });
    const cleanupTimer = setTimeout(() => {
      try {
        node_fs.rmSync(uploadDir, { recursive: true, force: true });
      } catch {
      }
    }, 6e4);
    cleanupTimer.unref?.();
    const tempFilePaths = [];
    for (let idx = 0; idx < attachments.length; idx += 1) {
      const att = attachments[idx];
      try {
        const safeName = (att.name || `attachment-${idx}`).replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = node_path.join(uploadDir, `${idx}-${safeName}`);
        node_fs.writeFileSync(filePath, Buffer.from(att.dataBase64, "base64"));
        tempFilePaths.push(filePath);
      } catch {
      }
    }
    if (tempFilePaths.length === 0) {
      return { attached: false, method: "none", count: 0 };
    }
    const wc = view.webContents;
    const dbg = wc.debugger;
    const wasAttached = dbg.isAttached();
    try {
      if (!wasAttached) {
        dbg.attach("1.3");
      }
      const doc = await dbg.sendCommand("DOM.getDocument", {
        depth: -1,
        pierce: true
      });
      const rootNodeId = doc.root?.nodeId;
      if (rootNodeId) {
        const query = await dbg.sendCommand("DOM.querySelectorAll", {
          nodeId: rootNodeId,
          selector: 'input[type="file"]'
        });
        const nodeIds = query.nodeIds ?? [];
        const hasNonImage = attachments.some((a) => a.kind !== "image");
        let fallbackNodeId = null;
        let preferredNodeId = null;
        for (const nodeId of nodeIds) {
          const attrsRes = await dbg.sendCommand("DOM.getAttributes", { nodeId }).catch(() => ({ attributes: [] }));
          const attrs = attrsRes.attributes ?? [];
          const attrMap = /* @__PURE__ */ new Map();
          for (let i = 0; i + 1 < attrs.length; i += 2) {
            attrMap.set(attrs[i].toLowerCase(), attrs[i + 1]);
          }
          if (attrMap.has("disabled")) continue;
          if (fallbackNodeId === null) fallbackNodeId = nodeId;
          const accept = (attrMap.get("accept") ?? "").toLowerCase();
          if (!hasNonImage) {
            if (!accept || accept.includes("image") || accept.includes("*")) {
              preferredNodeId = nodeId;
              break;
            }
          } else if (!accept || !accept.startsWith("image/")) {
            preferredNodeId = nodeId;
            break;
          }
        }
        const targetNodeId = preferredNodeId ?? fallbackNodeId;
        if (targetNodeId !== null) {
          await dbg.sendCommand("DOM.setFileInputFiles", {
            nodeId: targetNodeId,
            files: tempFilePaths
          });
          return { attached: true, method: "cdp_file_input", count: tempFilePaths.length };
        }
      }
    } catch (err) {
      console.warn(
        `[WebTabManager:${tabId}] CDP setFileInputFiles failed, trying native paste:`,
        err
      );
    } finally {
      if (!wasAttached && dbg.isAttached()) {
        try {
          dbg.detach();
        } catch {
        }
      }
    }
    const imageAttachments = attachments.filter((a) => a.kind === "image");
    if (imageAttachments.length > 0 && !wc.isDestroyed()) {
      const prevFormats = electron.clipboard.availableFormats();
      const prevImage = prevFormats.some((f) => f.startsWith("image/")) ? electron.clipboard.readImage() : null;
      const prevText = prevFormats.includes("text/plain") ? electron.clipboard.readText() : "";
      let pastedCount = 0;
      try {
        wc.focus();
        for (const att of imageAttachments) {
          const img = electron.nativeImage.createFromBuffer(Buffer.from(att.dataBase64, "base64"));
          if (img.isEmpty()) continue;
          electron.clipboard.writeImage(img);
          wc.paste();
          pastedCount += 1;
          await delay(350);
        }
        if (pastedCount > 0) {
          return { attached: true, method: "native_paste", count: pastedCount };
        }
      } finally {
        try {
          if (prevImage && !prevImage.isEmpty()) {
            electron.clipboard.writeImage(prevImage);
          } else if (prevText) {
            electron.clipboard.writeText(prevText);
          } else {
            electron.clipboard.clear();
          }
        } catch {
        }
      }
    }
    return { attached: false, method: "none", count: 0 };
  }
  async navigateToUrl(tabId, url) {
    const view = this.getOrCreateView(tabId);
    try {
      await withTimeout(view.webContents.loadURL(url), 12e3, `${tabId} loadURL`);
    } catch {
    }
    await this.waitForMainFrameLoad(view, 1e4);
  }
  async withTabLock(tabId, fn) {
    const prev = this.tabLocks.get(tabId) ?? Promise.resolve();
    let release;
    const next = new Promise((resolve) => {
      release = resolve;
    });
    this.tabLocks.set(tabId, prev.then(() => next));
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }
  getThreadBinding(tabId) {
    return this.threadBindings.get(tabId) ?? null;
  }
  setThreadBinding(tabId, binding) {
    if (!binding) {
      this.threadBindings.delete(tabId);
    } else {
      this.threadBindings.set(tabId, binding);
    }
  }
  emitStatusChanged() {
    if (!this.win || this.win.isDestroyed()) return;
    try {
      this.win.webContents.send(IPC_CHANNELS.WEBTABS_STATUS_CHANGED, this.getCachedStatuses());
    } catch {
    }
  }
  reportBridgeStatus(tabId, patch) {
    const prev = this.getTabStatus(tabId);
    const next = {
      ...prev,
      ...patch,
      checkedAt: Date.now()
    };
    this.statusCache.set(tabId, next);
    if (next.state === "ready") {
      this.markKnownConnected(tabId);
    }
    this.emitStatusChanged();
  }
  getDiscoveredModelAliases(tabId, modelId) {
    const map = this.discoveredAliases.get(tabId);
    if (!map) return [];
    const exact = map[modelId];
    if (exact) return exact;
    const lower = modelId.toLowerCase();
    for (const [key, aliases] of Object.entries(map)) {
      if (key.toLowerCase() === lower) {
        return aliases;
      }
    }
    return [];
  }
  resolveDisplayedModelLabel(tabId, rawLabel) {
    const discovered = this.discoveredModels.get(tabId) ?? [];
    return resolveDisplayedLabelToDiscovered(rawLabel, discovered);
  }
  syncRawDiscoveredOptions(tabId, activeLabel, rawOptions) {
    const parsed = [];
    for (const opt of rawOptions) {
      const item = parseDiscoveredModelOption(opt.lines, opt.locked, opt.selected);
      if (item) {
        parsed.push(item);
      }
    }
    if (parsed.length === 0 && activeLabel) {
      const cleaned = cleanModelLabel(activeLabel);
      if (cleaned) {
        parsed.push({
          label: cleaned,
          rawTitle: cleaned,
          subtitle: null,
          matchAliases: [cleaned.toLowerCase()],
          locked: false,
          selected: true
        });
      }
    }
    if (parsed.length > 0) {
      this.discoveredModels.set(tabId, parsed);
      if (this.db) {
        const { aliasMap } = syncDiscoveredWebModels(this.db, this.aaService, tabId, parsed);
        if (Object.keys(aliasMap).length > 0) {
          this.discoveredAliases.set(tabId, aliasMap);
        }
      }
    }
    return parsed;
  }
  async discoverModels(tabId) {
    const cfg = TAB_CONFIGS[tabId];
    const result = await this.withTabLock(tabId, async () => {
      try {
        await this.ensureTabReadyForBridge(tabId);
        const raw = await this.executeScript(
          tabId,
          buildDiscoverModelsScript(SITE_DOM_PROFILES[tabId])
        );
        const discovered = this.syncRawDiscoveredOptions(
          tabId,
          raw.activeLabel,
          raw.rawOptions ?? []
        );
        const resolvedActive = this.resolveDisplayedModelLabel(tabId, raw.activeLabel) ?? discovered.find((d) => d.selected)?.label ?? null;
        const prev = this.getTabStatus(tabId);
        const unlockedLabels = discovered.filter((d) => !d.locked).map((d) => d.label);
        const next = {
          ...prev,
          loaded: true,
          detectedModel: resolvedActive ?? prev.detectedModel,
          availableModels: unlockedLabels.length > 0 ? unlockedLabels : prev.availableModels,
          statusMessage: prev.state === "ready" ? `Connected (${resolvedActive ?? cfg.displayName})` : prev.statusMessage,
          checkedAt: Date.now()
        };
        this.statusCache.set(tabId, next);
        this.autoDiscoveredTabs.add(tabId);
        this.emitStatusChanged();
        return { status: next, discovered };
      } finally {
        this.releaseTabAfterBridge(tabId);
      }
    });
    return result;
  }
  async runProbeUnlocked(tabId) {
    const cfg = TAB_CONFIGS[tabId];
    let shouldAutoDiscover = false;
    try {
      const probe = await this.executeScript(
        tabId,
        buildProbeScript(SITE_DOM_PROFILES[tabId])
      );
      const resolvedDetected = this.resolveDisplayedModelLabel(tabId, probe.detectedModel) ?? probe.detectedModel;
      const existingDiscovered = this.discoveredModels.get(tabId) ?? [];
      const availableModels = existingDiscovered.length > 0 ? existingDiscovered.filter((d) => !d.locked).map((d) => d.label) : resolvedDetected ? [resolvedDetected] : [];
      let statusMessage = "";
      if (probe.state === "ready") {
        statusMessage = resolvedDetected ? `Connected (${resolvedDetected})` : `Connected (${cfg.displayName})`;
        if (!this.autoDiscoveredTabs.has(tabId)) {
          this.autoDiscoveredTabs.add(tabId);
          shouldAutoDiscover = true;
        }
      } else if (probe.state === "login_required") {
        statusMessage = `Sign in required in ${cfg.displayName} Web Tab`;
      } else if (probe.state === "challenge_required") {
        statusMessage = `Verification check required in ${cfg.displayName} Web Tab`;
      } else if (probe.state === "rate_limited") {
        statusMessage = probe.rateLimitText || `${cfg.displayName} rate limit reached`;
      } else {
        statusMessage = `Loading ${cfg.displayName}...`;
      }
      const prevState = this.getTabStatus(tabId).state;
      const next = {
        tabId,
        displayName: cfg.displayName,
        url: probe.url || cfg.url,
        loaded: true,
        state: probe.state,
        detectedModel: resolvedDetected,
        availableModels,
        statusMessage,
        checkedAt: Date.now()
      };
      this.statusCache.set(tabId, next);
      if (next.state === "ready") {
        this.clearedOAuthWhileLoggedOut.delete(tabId);
        this.pendingOAuthCleanupTabs.delete(tabId);
        this.markKnownConnected(tabId);
      } else if (next.state === "login_required") {
        if (prevState === "ready") {
          this.threadBindings.delete(tabId);
          this.autoDiscoveredTabs.delete(tabId);
          this.pendingOAuthCleanupTabs.delete(tabId);
          this.clearedOAuthWhileLoggedOut.add(tabId);
          await this.clearStaleOAuthSession(tabId);
        } else if ((tabId === "web-chatgpt" || tabId === "web-claude") && isPrimaryProviderHost(tabId, next.url) && !this.clearedOAuthWhileLoggedOut.has(tabId) && (this.activeAuthPopups.get(tabId) ?? 0) === 0) {
          this.pendingOAuthCleanupTabs.delete(tabId);
          this.clearedOAuthWhileLoggedOut.add(tabId);
          await this.clearStaleOAuthSession(tabId);
        }
      }
      this.emitStatusChanged();
      return { status: next, shouldAutoDiscover };
    } catch (err) {
      const next = {
        tabId,
        displayName: cfg.displayName,
        url: cfg.url,
        loaded: true,
        state: "error",
        detectedModel: null,
        availableModels: [],
        statusMessage: err instanceof Error ? err.message : "Probe failed",
        checkedAt: Date.now()
      };
      this.statusCache.set(tabId, next);
      this.emitStatusChanged();
      return { status: next, shouldAutoDiscover: false };
    }
  }
  async warmupAndRefreshTab(tabId) {
    let shouldAutoDiscover = false;
    const nextStatus = await this.withTabLock(tabId, async () => {
      try {
        await this.ensureTabReadyForBridge(tabId);
        let probed = await this.runProbeUnlocked(tabId);
        for (let attempt = 0; attempt < 3 && probed.status.state !== "ready"; attempt++) {
          await delay(1e3);
          probed = await this.runProbeUnlocked(tabId);
        }
        if (probed.status.state !== "ready") {
          const view = this.views.get(tabId);
          if (view && !view.webContents.isDestroyed()) {
            const reloadDone = this.waitForMainFrameLoad(view, 15e3, true);
            view.webContents.reload();
            await reloadDone;
            await delay(1200);
          }
          let prevSettledState = null;
          for (let attempt = 0; attempt < 6; attempt++) {
            probed = await this.runProbeUnlocked(tabId);
            if (probed.status.state === "ready") {
              break;
            }
            const isSettled = probed.status.state === "login_required" || probed.status.state === "challenge_required" || probed.status.state === "rate_limited";
            if (isSettled && prevSettledState === probed.status.state) {
              break;
            }
            prevSettledState = isSettled ? probed.status.state : null;
            if (attempt < 5) {
              await delay(1200);
            }
          }
        }
        shouldAutoDiscover = probed.shouldAutoDiscover;
        return probed.status;
      } finally {
        this.releaseTabAfterBridge(tabId);
      }
    });
    if (shouldAutoDiscover) {
      setTimeout(() => {
        void this.discoverModels(tabId).catch(() => {
        });
      }, 100);
    }
    return nextStatus;
  }
  async probeTab(tabId, loadIfNeeded = false) {
    const existing = this.views.get(tabId);
    if (!existing && !loadIfNeeded) {
      return this.getTabStatus(tabId);
    }
    let shouldAutoDiscover = false;
    const nextStatus = await this.withTabLock(tabId, async () => {
      try {
        await this.ensureTabReadyForBridge(tabId);
        const probed = await this.runProbeUnlocked(tabId);
        shouldAutoDiscover = probed.shouldAutoDiscover;
        return probed.status;
      } finally {
        this.releaseTabAfterBridge(tabId);
      }
    });
    if (shouldAutoDiscover) {
      setTimeout(() => {
        void this.discoverModels(tabId).catch(() => {
        });
      }, 100);
    }
    return nextStatus;
  }
  async probeAllTabs(loadIfNeeded = false) {
    return Promise.all(ALL_TAB_IDS.map((tabId) => this.probeTab(tabId, loadIfNeeded)));
  }
  async preloadEnabledTabs() {
    const providerMap = new Map(
      (this.db?.listProviders() ?? []).map((provider) => [provider.id, provider.enabled])
    );
    const targets = ALL_TAB_IDS.filter((tabId) => {
      if (!this.db) return true;
      const enabled = providerMap.get(tabId);
      return enabled !== false;
    });
    if (targets.length === 0) return this.getCachedStatuses();
    for (const tabId of targets) {
      const prev = this.getTabStatus(tabId);
      if (prev.state === "not_loaded") {
        this.statusCache.set(tabId, {
          ...prev,
          state: "loading",
          statusMessage: `Loading ${TAB_CONFIGS[tabId].displayName}...`,
          checkedAt: Date.now()
        });
      }
    }
    this.emitStatusChanged();
    await Promise.allSettled(
      targets.map(async (tabId, idx) => {
        if (idx > 0) {
          await delay(idx * 350);
        }
        return this.warmupAndRefreshTab(tabId);
      })
    );
    return this.getCachedStatuses();
  }
  async warmKnownConnectedTabs() {
    await this.preloadEnabledTabs();
  }
  destroyAll() {
    for (const timer of this.probeTimers.values()) {
      clearTimeout(timer);
    }
    this.probeTimers.clear();
    this.activeBridgeTabs.clear();
    this.detachVisibleOrMoveOffscreen();
    if (this.win) {
      for (const tabId of this.offscreenAttached) {
        const view = this.views.get(tabId);
        if (view) {
          try {
            this.win.contentView.removeChildView(view);
          } catch {
          }
        }
      }
    }
    this.offscreenAttached.clear();
    for (const view of this.views.values()) {
      try {
        view.webContents.close();
      } catch {
      }
    }
    this.views.clear();
    this.win = null;
  }
}
registerMediaProxyScheme();
electron.app.setName("Switchboard");
if (process.platform === "win32") {
  electron.app.setAppUserModelId("com.switchboard.app");
}
function resolveAppIconPath() {
  const iconFile = process.platform === "win32" ? "icon.ico" : "icon.png";
  const candidate = node_path.join(__dirname, "../../assets", iconFile);
  return node_fs.existsSync(candidate) ? candidate : void 0;
}
let db = null;
let webTabManager = null;
let mcpHost = null;
function createServices(database) {
  const secrets = new SecretStore(database);
  seedDefaultProviderCatalog(database);
  const aaService = new ArtificialAnalysisService(database, secrets);
  aaService.ensureSeeded();
  const quotaLedger = new QuotaLedger(database);
  const router = new ModelRouter(database, quotaLedger);
  const memoryEngine = new SharedMemoryEngine(database);
  const tabs = new WebTabManager(database, aaService);
  const registry = new ProviderRegistry(database, secrets, void 0, tabs);
  const host = new McpHost(database);
  const codeAgent = new CodeAgentService();
  const orchestrator = new ConversationOrchestrator(
    database,
    registry,
    router,
    quotaLedger,
    memoryEngine,
    host,
    codeAgent
  );
  return {
    db: database,
    secrets,
    aaService,
    quotaLedger,
    router,
    memoryEngine,
    registry,
    orchestrator,
    webTabManager: tabs,
    mcpHost: host,
    codeAgent
  };
}
async function runSmokeTest() {
  const tempDbPath = node_path.join(node_os.tmpdir(), `switchboard-smoke-${Date.now()}.db`);
  const smokeDb = new SwitchboardDatabase(tempDbPath);
  try {
    smokeDb.runMigrations();
    const services = createServices(smokeDb);
    const created = smokeDb.createThread({ title: "Smoke Test Thread" });
    const renamed = smokeDb.renameThread(created.id, "Smoke Test Verified");
    smokeDb.insertMemory({
      content: "Prefer strict TypeScript and clean modular architecture.",
      tags: ["typescript", "architecture"],
      pinned: true
    });
    const ftsMatches = smokeDb.searchMemoriesFts("TypeScript");
    const lightRoute = services.router.selectRoute({
      prompt: "What is the capital of Japan?",
      profile: "smart_stretcher"
    });
    const hardRoute = services.router.selectRoute({
      prompt: "Refactor this TypeScript async worker queue and fix the concurrency deadlock.",
      profile: "smart_stretcher",
      mode: "code"
    });
    const firstModelKey = hardRoute.selected?.modelKey;
    if (!firstModelKey) {
      throw new Error("Expected a selected model for hardRoute");
    }
    services.quotaLedger.simulateCooldown(firstModelKey, 60, "Smoke 429 test");
    const failoverRoute = services.router.selectRoute({
      prompt: "Refactor this TypeScript async worker queue and fix the concurrency deadlock.",
      profile: "smart_stretcher",
      mode: "code"
    });
    const smokeAdapters = [
      {
        providerId: "free-google-aistudio",
        kind: "free_endpoint",
        vendor: "google",
        checkAvailability: async () => ({
          ready: true,
          hasToken: true,
          cliInstalled: false,
          cliPath: null,
          statusMessage: "Smoke ready"
        }),
        streamTurn: async (req) => {
          throw new ProviderExecutionError("HTTP 429 RESOURCE_EXHAUSTED", {
            providerId: "free-google-aistudio",
            modelKey: req.modelKey,
            httpStatus: 429,
            isQuotaError: true
          });
        }
      },
      {
        providerId: "free-github-models",
        kind: "free_endpoint",
        vendor: "github",
        checkAvailability: async () => ({
          ready: true,
          hasToken: true,
          cliInstalled: false,
          cliPath: null,
          statusMessage: "Smoke ready"
        }),
        streamTurn: async (_req, onEvent) => {
          onEvent({ type: "delta", text: "Failover response verified." });
          return { text: "Failover response verified.", inputTokens: 20, outputTokens: 5 };
        }
      }
    ];
    const smokeRegistry = new ProviderRegistry(smokeDb, services.secrets, smokeAdapters);
    const smokeOrch = new ConversationOrchestrator(
      smokeDb,
      smokeRegistry,
      services.router,
      services.quotaLedger,
      services.memoryEngine
    );
    const smokeThread = smokeDb.createThread({ title: "New Conversation" });
    const events = [];
    const ack = await smokeOrch.sendMessage(
      {
        threadId: smokeThread.id,
        prompt: "What is 2+2?",
        profile: "smart_stretcher"
      },
      (e) => events.push(e)
    );
    await smokeOrch.waitForRequest(ack.requestId);
    const phase2FailoverSeen = events.some((e) => e.type === "failover");
    const phase2DoneEvent = events.find((e) => e.type === "done");
    const phase2Verified = phase2FailoverSeen && phase2DoneEvent?.type === "done" && phase2DoneEvent.message.blocks.some((b) => b.type === "switch_notice");
    const artThread = smokeDb.createThread({ title: "Artifact Smoke" });
    const artV1 = smokeDb.upsertArtifactVersion({
      threadId: artThread.id,
      title: "System Diagram",
      artifactType: "mermaid",
      language: "mermaid",
      content: "flowchart LR\n  A[User] --> B[Router]",
      authoredByModel: "cli-claude:claude-sonnet-5-5"
    });
    const artV2 = smokeDb.upsertArtifactVersion({
      threadId: artThread.id,
      title: "System Diagram",
      artifactType: "mermaid",
      language: "mermaid",
      content: "flowchart LR\n  A[User] --> B[Router] --> C[Gemini]",
      authoredByModel: "free-google-aistudio:gemini-4-neon"
    });
    const phase3Verified = artV1.currentVersion === 1 && artV2.currentVersion === 2 && artV2.versions.length === 2 && artV2.versions[0]?.authoredByModel === "cli-claude:claude-sonnet-5-5" && artV2.versions[1]?.authoredByModel === "free-google-aistudio:gemini-4-neon";
    const importedMcp = services.mcpHost.importClaudeDesktopJson(
      JSON.stringify({
        mcpServers: {
          filesystem: { command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem", "."] }
        }
      })
    );
    const parsedTool = parseToolCalls(
      'Checking files.\n<switchboard_tool_call name="filesystem__list_dir">{"path":"."}</switchboard_tool_call>'
    );
    const phase4Verified = importedMcp.importedCount === 1 && parsedTool.toolCalls.length === 1 && parsedTool.toolCalls[0]?.qualifiedName === "filesystem__list_dir";
    const smokeWs = node_path.join(node_os.tmpdir(), `switchboard-ws-${Date.now()}`);
    node_fs.mkdirSync(smokeWs, { recursive: true });
    let pathBlocked = false;
    try {
      resolveSafePath(smokeWs, "../outside.txt");
    } catch {
      pathBlocked = true;
    }
    const wsWrite = services.codeAgent.writeFileWithSnapshot({
      threadId: created.id,
      workspaceRoot: smokeWs,
      relPath: "hello.ts",
      content: "export const x = 1\n",
      authoredByModel: "cli-claude:claude-sonnet-5-5"
    });
    const wsEdit = services.codeAgent.editFileWithSnapshot({
      threadId: created.id,
      workspaceRoot: smokeWs,
      relPath: "hello.ts",
      target: "const x = 1",
      replacement: "const x = 2",
      authoredByModel: "free-google-aistudio:gemini-4-neon"
    });
    const wsUndo = services.codeAgent.undoChange(wsEdit.id);
    const revertedContent = services.codeAgent.readFile(smokeWs, "hello.ts").content;
    node_fs.rmSync(smokeWs, { recursive: true, force: true });
    const phase5Verified = pathBlocked && wsWrite.addedCount >= 1 && wsEdit.addedCount === 1 && wsEdit.removedCount === 1 && wsUndo.ok && revertedContent.includes("const x = 1");
    const webRoute = services.router.selectRoute({
      prompt: "Design a distributed cache architecture with failover guarantees.",
      profile: "max_intelligence",
      includeWebTabs: true
    });
    const webRouteIncludesWeb = Boolean(
      webRoute.selected?.providerKind === "web_tab" || webRoute.fallbacks.some((f) => f.providerKind === "web_tab")
    );
    let webScriptStep = 0;
    const smokeWebDriver = {
      getTabStatus: (tabId) => ({
        tabId,
        displayName: tabId,
        url: "https://claude.ai",
        loaded: true,
        state: "ready",
        detectedModel: "Sonnet 5.5",
        availableModels: ["Sonnet 5.5"],
        statusMessage: "Ready",
        checkedAt: Date.now()
      }),
      ensureTabReadyForBridge: async () => {
      },
      releaseTabAfterBridge: () => {
      },
      executeScript: async (_tabId, script) => {
        if (script.includes("responseCount") && script.includes("availableModels")) {
          return {
            state: "ready",
            url: "https://claude.ai/new",
            detectedModel: "Sonnet 5.5",
            availableModels: ["Sonnet 5.5"],
            rateLimitText: null,
            responseCount: 0,
            latestText: "",
            isGenerating: false
          };
        }
        if (script.includes("picker_not_present")) {
          return {
            status: "already_selected",
            activeLabel: "Sonnet 5.5",
            availableOptions: ["Sonnet 5.5"]
          };
        }
        if (script.includes("selectNodeContents")) {
          return { ok: true, isTextarea: false };
        }
        if (script.includes("needsEnterKey")) {
          return { composerFound: true, hasText: true, submitted: true, needsEnterKey: false };
        }
        if (script.includes("latestMarkdown")) {
          webScriptStep += 1;
          return {
            state: "ready",
            url: "https://claude.ai/chat/1",
            rateLimitText: null,
            responseCount: 1,
            latestMarkdown: "Web bridge reply verified.",
            isGenerating: webScriptStep < 2
          };
        }
        return {};
      },
      insertText: async () => {
      },
      pressKey: async () => {
      },
      navigateToUrl: async () => {
      },
      withTabLock: async (_tabId, fn) => fn(),
      getThreadBinding: () => null,
      setThreadBinding: () => {
      },
      reportBridgeStatus: () => {
      }
    };
    const smokeWebAdapter = new WebSessionAdapter("web-claude", "anthropic", smokeWebDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    });
    const webDeltas = [];
    const webTurnResult = await smokeWebAdapter.streamTurn(
      {
        threadId: created.id,
        providerId: "web-claude",
        modelId: "claude-sonnet-5-5",
        modelKey: "web-claude:claude-sonnet-5-5",
        systemContext: "",
        recentMessages: [],
        currentPrompt: "Ping web bridge",
        signal: new AbortController().signal
      },
      (ev) => {
        if (ev.type === "delta") webDeltas.push(ev.text);
      }
    );
    const webBridgeVerified = webRouteIncludesWeb && webTurnResult.text === "Web bridge reply verified." && webDeltas.join("") === "Web bridge reply verified.";
    const deleted = smokeDb.deleteThread(renamed.id);
    const summary = {
      schemaVersion: smokeDb.getSchemaVersion(),
      tablesCount: smokeDb.getTableCount(),
      fts5Verified: ftsMatches.length === 1,
      threadCrudVerified: deleted && renamed.title === "Smoke Test Verified",
      encryptionAvailable: services.secrets.isEncryptionAvailable(),
      aaModelsCount: smokeDb.getAaModelCount(),
      lightRouteModel: lightRoute.selected?.modelKey ?? null,
      hardRouteModel: firstModelKey,
      failoverModel: failoverRoute.selected?.modelKey ?? null,
      failoverSwitched: Boolean(
        failoverRoute.selected && failoverRoute.selected.modelKey !== firstModelKey
      ),
      phase1Verified: true,
      phase2Verified,
      phase3Verified,
      phase4Verified,
      phase5Verified,
      webBridgeVerified,
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node
    };
    if (!summary.fts5Verified || !summary.threadCrudVerified || summary.schemaVersion < 1 || summary.aaModelsCount < 10 || !summary.failoverSwitched || !summary.phase2Verified || !summary.phase3Verified || !summary.phase4Verified || !summary.phase5Verified || !summary.webBridgeVerified) {
      throw new Error(`Smoke test assertions failed: ${JSON.stringify(summary)}`);
    }
    console.log(`SMOKE_TEST_OK ${JSON.stringify(summary)}`);
    smokeDb.close();
    node_fs.rmSync(tempDbPath, { force: true });
    node_fs.rmSync(`${tempDbPath}-wal`, { force: true });
    node_fs.rmSync(`${tempDbPath}-shm`, { force: true });
    electron.app.exit(0);
  } catch (err) {
    console.error("SMOKE_TEST_FAILED", err);
    try {
      smokeDb.close();
    } catch {
    }
    electron.app.exit(1);
  }
}
function configureCsp() {
  const isDev = Boolean(process.env["ELECTRON_RENDERER_URL"]);
  const csp = isDev ? "default-src 'self' http://localhost:* ws://localhost:*; script-src 'self' 'unsafe-inline' http://localhost:*; style-src 'self' 'unsafe-inline' http://localhost:*; img-src 'self' data: blob: https: switchboard-media:; font-src 'self' data:; frame-src 'self' blob:; object-src 'self' blob:; connect-src 'self' data: blob: switchboard-media: http://localhost:* ws://localhost:*;" : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: switchboard-media:; font-src 'self' data:; frame-src 'self' blob:; object-src 'self' blob:; connect-src 'self' data: blob: switchboard-media:;";
  electron.session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [csp]
      }
    });
  });
}
function createMainWindow(tabs) {
  const appIconPath = resolveAppIconPath();
  const win = new electron.BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: electron.nativeTheme.shouldUseDarkColors ? "#191918" : "#F7F6F2",
    title: "Switchboard",
    ...appIconPath ? { icon: appIconPath } : {},
    autoHideMenuBar: true,
    webPreferences: {
      preload: node_path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.once("ready-to-show", () => {
    if (!win.isDestroyed()) {
      win.show();
    }
  });
  tabs.attachWindow(win);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) {
      void electron.shell.openExternal(url);
    }
    return { action: "deny" };
  });
  win.on("closed", () => {
    tabs.destroyAll();
  });
  if (process.env["ELECTRON_RENDERER_URL"]) {
    void win.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    void win.loadFile(node_path.join(__dirname, "../renderer/index.html"));
  }
  return win;
}
electron.app.whenReady().then(() => {
  if (process.argv.includes("--smoke-test")) {
    void runSmokeTest();
    return;
  }
  configureCsp();
  registerMediaProxyProtocol();
  const dbPath = node_path.join(electron.app.getPath("userData"), "switchboard.db");
  db = new SwitchboardDatabase(dbPath);
  db.runMigrations();
  const initialSettings = db.getSettings();
  electron.nativeTheme.themeSource = initialSettings.theme;
  electron.nativeTheme.on("updated", () => {
    const bg = electron.nativeTheme.shouldUseDarkColors ? "#191918" : "#F7F6F2";
    for (const win of electron.BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.setBackgroundColor(bg);
      }
    }
  });
  const services = createServices(db);
  webTabManager = services.webTabManager;
  mcpHost = services.mcpHost;
  registerIpcHandlers(services);
  const mainWin = createMainWindow(webTabManager);
  mainWin.webContents.once("did-finish-load", () => {
    setTimeout(() => {
      void webTabManager?.preloadEnabledTabs();
    }, 300);
  });
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0 && webTabManager) {
      const activatedWin = createMainWindow(webTabManager);
      activatedWin.webContents.once("did-finish-load", () => {
        setTimeout(() => {
          void webTabManager?.preloadEnabledTabs();
        }, 300);
      });
    }
  });
});
electron.app.on("before-quit", () => {
  void mcpHost?.disconnectAll();
  mcpHost = null;
  webTabManager?.destroyAll();
  webTabManager = null;
  db?.close();
  db = null;
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});

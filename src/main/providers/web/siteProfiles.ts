import type { ChatAttachment, DiscoveredWebModel, WebSessionState, WebTabId } from '@shared/types'
import { extractMessagePlainText, type ProviderTurnRequest } from '../types'

export interface SiteDomProfile {
  tabId: WebTabId
  displayName: string
  homeUrl: string
  newChatUrl: string
  temporaryChatUrl?: string
  loginHosts: string[]
  newChatSelectors: string[]
  temporaryChatSelectors?: string[]
  temporaryChatActiveSelectors?: string[]
  composerSelectors: string[]
  sendButtonSelectors: string[]
  stopButtonSelectors: string[]
  assistantMessageSelectors: string[]
  assistantContentSelectors?: string[]
  streamingIndicatorSelectors: string[]
  modelPickerButtonSelectors: string[]
  modelMenuItemSelectors: string[]
  modelAliases: Record<string, string[]>
}

export interface WebDomProbeResult {
  state: WebSessionState
  url: string
  detectedModel: string | null
  availableModels: string[]
  rateLimitText: string | null
  responseCount: number
  latestText: string
  isGenerating: boolean
}

export interface RawMenuOption {
  lines: string[]
  locked: boolean
  selected: boolean
}

export interface WebModelDiscoveryResult {
  activeLabel: string | null
  rawOptions: RawMenuOption[]
}

export interface WebModelSwitchResult {
  status: 'already_selected' | 'switched' | 'locked_plan' | 'not_found' | 'picker_not_present'
  activeLabel: string | null
  availableOptions: string[]
  rawOptions?: RawMenuOption[]
  reason?: string
}

export interface WebReadResponseResult {
  state: WebSessionState
  url: string
  rateLimitText: string | null
  responseCount: number
  latestMarkdown: string
  isGenerating: boolean
  detectedModel: string | null
  responseModel: string | null
  anchorMatched?: boolean
  diagnostics?: { articlesCount: number; markdownCount: number; hasComposer: boolean }
}

export interface WebSubmitResult {
  composerFound: boolean
  hasText: boolean
  submitted: boolean
  needsEnterKey: boolean
  composerCleared?: boolean
  reason?: string
}

export const SITE_DOM_PROFILES: Record<WebTabId, SiteDomProfile> = {
  'web-claude': {
    tabId: 'web-claude',
    displayName: 'Claude.ai',
    homeUrl: 'https://claude.ai',
    newChatUrl: 'https://claude.ai/new',
    temporaryChatUrl: 'https://claude.ai/new?incognito',
    loginHosts: ['accounts.google.com', 'appleid.apple.com', 'login.microsoftonline.com'],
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
      'textarea'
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
      'div.font-claude-response',
      'div.font-claude-message',
      '[data-is-streaming]'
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
      '[data-radix-collection-item]'
    ],
    modelAliases: {
      'claude-fable-5-2': ['fable 5.2', 'fable', 'claude fable'],
      'claude-opus-5-5': ['opus 5.5', 'opus 5', 'claude opus', 'opus'],
      'claude-sonnet-5-5': ['sonnet 5.5', 'sonnet 5', 'claude sonnet', 'sonnet'],
      'claude-haiku-5-5': ['haiku 5.5', 'haiku 5', 'claude haiku', 'haiku']
    }
  },
  'web-chatgpt': {
    tabId: 'web-chatgpt',
    displayName: 'ChatGPT Web',
    homeUrl: 'https://chatgpt.com',
    newChatUrl: 'https://chatgpt.com/',
    temporaryChatUrl: 'https://chatgpt.com/?temporary-chat=true',
    loginHosts: ['auth.openai.com', 'auth0.openai.com', 'accounts.google.com', 'login.live.com'],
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
      'div#prompt-textarea',
      'textarea#prompt-textarea',
      'form div[contenteditable="true"][role="textbox"]',
      'textarea[placeholder*="Message" i]',
      'textarea'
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
      '.agent-turn'
    ],
    assistantContentSelectors: ['.markdown', '.prose', '[data-message-content]'],
    streamingIndicatorSelectors: [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop streaming" i]',
      '.result-streaming',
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
      'gpt-6.2-astra': ['gpt-6.2 astra', 'astra', 'gpt-6.2', 'gpt-6 astra', 'pro', 'thinking'],
      'gpt-6.2-sol': ['gpt-6.2 sol', 'sol', 'auto', 'gpt-6'],
      'gpt-6-luna': ['gpt-6 luna', 'luna', 'instant', 'fast', 'light']
    }
  },
  'web-gemini': {
    tabId: 'web-gemini',
    displayName: 'Gemini Web',
    homeUrl: 'https://gemini.google.com',
    newChatUrl: 'https://gemini.google.com/app',
    loginHosts: ['accounts.google.com'],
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
      'textarea'
    ],
    sendButtonSelectors: [
      'button[aria-label*="Send message" i]',
      'button.send-button',
      'button[mattooltip*="Send" i]',
      'button[aria-label*="Send" i]'
    ],
    stopButtonSelectors: [
      'button[aria-label*="Stop generating" i]',
      'button[aria-label*="Stop response" i]',
      'button[aria-label="Stop" i]',
      'button[aria-label^="Stop " i]',
      'button.stop-button'
    ],
    assistantMessageSelectors: ['model-response', 'message-content .markdown'],
    assistantContentSelectors: ['message-content .markdown', '.model-response-text', 'message-content'],
    streamingIndicatorSelectors: [
      'button[aria-label*="Stop generating" i]',
      'button[aria-label*="Stop response" i]',
      'model-response[aria-busy="true"]',
      '.loading-indicator'
    ],
    modelPickerButtonSelectors: [
      'button[data-test-id="bard-mode-menu-button"]',
      'bard-mode-switcher button',
      '[data-test-id*="mode-switcher"] button',
      '[data-test-id*="model-selector"] button',
      'button.input-area-switch',
      'button.gds-mode-switch-button',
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
      'button.mat-mdc-menu-item',
      '.mat-mdc-menu-content button'
    ],
    modelAliases: {
      'gemini-4-neon': ['4 neon', 'gemini 4 neon', 'neon', 'thinking'],
      'gemini-4-carbon': ['4 carbon', 'gemini 4 carbon', 'carbon', 'pro', 'deep research'],
      'gemini-4-hydrogen': ['4 hydrogen', 'gemini 4 hydrogen', 'hydrogen', 'fast', 'flash']
    }
  }
}

const ICON_LIGATURE_RE =
  /\b(keyboard_arrow_down|keyboard_arrow_up|arrow_drop_down|arrow_drop_up|expand_more|expand_less|chevron_down|chevron_right|check_circle|check|auto_awesome|spark|sparkles|bolt|lock|verified)\b/gi

const GENERIC_UI_MENU_LABELS = new Set([
  'upgrade',
  'upgrade plan',
  'upgrade to plus',
  'upgrade to pro',
  'get plus',
  'get pro',
  'settings',
  'help',
  'help & faq',
  'temporary chat',
  'learn more',
  'manage',
  'compare plans',
  'more',
  'tools',
  'attach',
  'new chat'
])

const GENERIC_MODE_NAMES = new Set(['fast', 'thinking', 'pro', 'auto', 'instant', 'flash', 'standard'])

export function cleanModelLabel(raw: string): string {
  return raw
    .replace(ICON_LIGATURE_RE, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function slugifyWebModelId(label: string): string {
  return cleanModelLabel(label)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'web-model'
}

function extractSpecificModelFromSubtitle(subtitle: string): string | null {
  const match = subtitle.match(
    /\b((?:Gemini|Claude)\s+\d+(?:\.\d+)?(?:\s+[A-Za-z0-9.-]+){0,2}|GPT-\d+(?:\.\d+)?(?:\s+[A-Za-z0-9.-]+){0,2}|o\d+(?:-mini|-pro)?)\b/i
  )
  return match?.[1] ? cleanModelLabel(match[1]) : null
}

export function parseDiscoveredModelOption(
  rawLines: string[],
  locked: boolean,
  selected: boolean
): DiscoveredWebModel | null {
  const cleanedLines = rawLines.map(cleanModelLabel).filter(Boolean)
  if (cleanedLines.length === 0) return null

  const rawTitle = cleanedLines[0]
  const titleLower = rawTitle.toLowerCase()
  if (GENERIC_UI_MENU_LABELS.has(titleLower)) {
    return null
  }
  if (titleLower.startsWith('upgrade to ') || titleLower.startsWith('manage ')) {
    return null
  }

  const subtitle = cleanedLines.length > 1 ? cleanModelLabel(cleanedLines.slice(1).join(' ')) || null : null
  const matchAliases = new Set<string>([titleLower])

  let label = rawTitle
  if (GENERIC_MODE_NAMES.has(titleLower) && subtitle) {
    const specific = extractSpecificModelFromSubtitle(subtitle)
    if (specific) {
      matchAliases.add(specific.toLowerCase())
      label = specific.toLowerCase().includes(titleLower)
        ? specific
        : `${specific} (${rawTitle})`
    }
  } else if (subtitle) {
    const specific = extractSpecificModelFromSubtitle(subtitle)
    if (specific && !titleLower.includes(specific.toLowerCase())) {
      matchAliases.add(specific.toLowerCase())
    }
  }

  return {
    label,
    rawTitle,
    subtitle,
    matchAliases: [...matchAliases],
    locked,
    selected
  }
}

export function matchModelAlias(label: string, aliases: string[]): boolean {
  const normalized = cleanModelLabel(label).toLowerCase()
  if (!normalized) return false
  return aliases.some((alias) => normalized.includes(alias.toLowerCase()))
}

const SOFT_DOWNGRADE_PHRASES = [
  'responses will use',
  'using another model',
  'continue with',
  'switched to',
  'until it resets',
  'fallback model'
]

export function isSoftDowngradeNotice(text: string): boolean {
  const lower = text.toLowerCase()
  return SOFT_DOWNGRADE_PHRASES.some((phrase) => lower.includes(phrase))
}

export function parseWebRateLimitText(text: string): boolean {
  if (isSoftDowngradeNotice(text)) return false
  const lower = text.toLowerCase()
  return (
    lower.includes('usage limit') ||
    lower.includes('message limit') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes("you've reached") ||
    lower.includes('you reached') ||
    lower.includes('limit reached') ||
    lower.includes('limit resets') ||
    lower.includes('try again later') ||
    lower.includes('out of free') ||
    lower.includes('quota exceeded')
  )
}

function stripImageUrlsAndBoilerplate(text: string): string {
  if (!text) return ''
  return text
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/data:image\/[^\s)]+/gi, '')
    .replace(/https?:\/\/[^\s)>\]"']+/gi, (url) => {
      if (url.length <= 100) return url
      try {
        const parsed = new URL(url)
        return `${parsed.origin}/...`
      } catch {
        return `${url.slice(0, 60)}...`
      }
    })
    .replace(/^You are continuing thread ".*" on model .*(?:\r?\n)*/gim, '')
    .replace(/^When generating standalone deliverables[^\r\n]*(?:\r?\n)*/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function buildWebBridgePrompt(
  req: ProviderTurnRequest,
  options: { isSameConversation: boolean }
): string {
  const cleanPrompt = req.currentPrompt.trim()
  if (options.isSameConversation && !req.systemContext.includes('<switchboard_tool_call')) {
    const hasToolResults = req.recentMessages.some((m) =>
      m.blocks.some((b) => b.type === 'tool_result')
    )
    if (!hasToolResults) {
      return cleanPrompt
    }
  }

  const recentFiltered = req.recentMessages.slice(-4).filter((m, idx, arr) => {
    if (idx === arr.length - 1 && m.role === 'user') {
      const textOnly = m.blocks
        .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
        .map((b) => b.text)
        .join('\n')
        .trim()
      const hasAttachment = m.blocks.some((b) => b.type === 'attachment')
      if (textOnly === cleanPrompt) return false
      if (!textOnly && hasAttachment && (req.attachments?.length ?? 0) > 0) return false
    }
    return true
  })

  const recentLines: string[] = []
  let recentTotalChars = 0
  for (const m of recentFiltered) {
    const rawTxt = stripImageUrlsAndBoilerplate(extractMessagePlainText(m)).trim()
    if (!rawTxt) continue
    const capped = rawTxt.length > 320 ? `${rawTxt.slice(0, 317).trimEnd()}...` : rawTxt
    const who =
      m.role === 'assistant' ? `Assistant (${m.modelId ?? m.providerId ?? 'prior'})` : 'User'
    const line = `${who}: ${capped}`
    if (recentTotalChars + line.length > 1200 && recentLines.length > 0) break
    recentLines.push(line)
    recentTotalChars += line.length
  }

  const rawSystem = req.systemContext.trim()
  const hasRealSharedContext =
    rawSystem.length > 0 &&
    (rawSystem.includes('Thread Continuity Handoff') ||
      rawSystem.includes('Shared Persistent Memory Pool') ||
      rawSystem.includes('Active Thread Artifacts') ||
      rawSystem.includes('Pinned Shared Memories') ||
      rawSystem.includes('Relevant Shared Memories'))

  const compactSystem = hasRealSharedContext ? stripImageUrlsAndBoilerplate(rawSystem) : ''

  if (!compactSystem && recentLines.length === 0) {
    return cleanPrompt
  }

  const sections: string[] = []
  if (compactSystem) {
    sections.push(`[Switchboard Shared Context]\n${compactSystem.slice(0, 900)}`)
  }
  if (recentLines.length > 0) {
    sections.push(`[Recent Conversation Before Handoff]\n${recentLines.join('\n')}`)
  }
  sections.push(`[Current Request]\n${cleanPrompt}`)
  return sections.join('\n\n')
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
`

export function buildProbeScript(profile: SiteDomProfile): string {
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
  })()`
}

export function isTemporaryChatUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    const search = parsed.search.toLowerCase()
    const path = parsed.pathname.toLowerCase()
    return search.includes('temporary-chat=true') || search.includes('incognito') || path.includes('incognito')
  } catch {
    return false
  }
}

export function buildStartNewChatScript(profile: SiteDomProfile): string {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const btn = findFirstVisible(profile.newChatSelectors);
    if (btn) {
      btn.click();
      return { clicked: true, fallbackUrl: profile.newChatUrl };
    }
    return { clicked: false, fallbackUrl: profile.newChatUrl };
  })()`
}

export function buildStartTemporaryChatScript(profile: SiteDomProfile): string {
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
  })()`
}

export function buildDiscoverModelsScript(profile: SiteDomProfile): string {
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
  })()`
}

export function buildSwitchModelScript(
  profile: SiteDomProfile,
  modelId: string,
  extraAliases: string[] = []
): string {
  const aliases = Array.from(
    new Set([
      ...extraAliases.map((a) => a.toLowerCase()),
      ...(profile.modelAliases[modelId] ?? []),
      modelId.toLowerCase()
    ])
  )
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
  })()`
}

export function buildFocusAndClearComposerScript(profile: SiteDomProfile): string {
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
  })()`
}

export function buildAttachFilesScript(
  profile: SiteDomProfile,
  attachments: ChatAttachment[]
): string {
  const payload = attachments.map((a) => ({
    name: a.name,
    mimeType: a.mimeType,
    dataBase64: a.dataBase64,
    kind: a.kind
  }))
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
  })()`
}

export function buildVerifyAndSubmitScript(
  profile: SiteDomProfile,
  fallbackText: string
): string {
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
  })()`
}

export function buildCheckComposerEmptyScript(profile: SiteDomProfile): string {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const composer = findFirstVisible(profile.composerSelectors);
    if (!composer) return { found: false, empty: true };
    const tag = composer.tagName.toLowerCase();
    const value = (tag === 'textarea' || tag === 'input') ? (composer.value || '') : (composer.innerText || composer.textContent || '');
    return { found: true, empty: !value.trim() };
  })()`
}

export function stripTranscriptChrome(md: string): string {
  return md
    .replace(/^(?:Claude|ChatGPT|Gemini)\s+responded:\s*/i, '')
    .replace(/(?:\r?\n|^)Give feedback\s*(?=\r?\n|$)/gi, '')
    .replace(/(?:\s*You're using the free version of ChatGPT\.[^\r\n]*(?:\s*Upgrade to Go)?)+\s*$/i, '')
    .replace(/(?:\s*Upgrade to Go)+\s*$/i, '')
    .replace(/(?:\s*just now)+\s*$/i, '')
    .trim()
}

export function buildReadResponseScript(
  profile: SiteDomProfile,
  promptAnchor = '',
  submittedPrompt = '',
  previousReplyText = ''
): string {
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
  })()`
}

export function buildClickStopScript(profile: SiteDomProfile): string {
  return `(() => {
    const profile = ${JSON.stringify(profile)};
    ${SHARED_DOM_HELPERS_JS}
    const stopBtn = findFirstVisible(profile.stopButtonSelectors);
    if (stopBtn) {
      stopBtn.click();
      return true;
    }
    return false;
  })()`
}

export function buildCheckAttachmentUploadScript(profile: SiteDomProfile): string {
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
  })()`
}

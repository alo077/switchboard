import type { WebTabId } from '@shared/types'

const ALLOWED_AUTH_SUFFIXES = [
  'claude.ai',
  'anthropic.com',
  'chatgpt.com',
  'openai.com',
  'google.com',
  'googleusercontent.com',
  'appleid.apple.com',
  'apple.com',
  'microsoftonline.com',
  'live.com',
  'microsoft.com',
  'github.com',
  'auth0.com',
  'okta.com',
  'cloudflare.com'
] as const

const GOOGLE_OAUTH_ENTRY_PATHS = new Set([
  '/o/oauth2/auth',
  '/o/oauth2/v2/auth',
  '/signin/oauth'
])

export function isAllowedAuthPopupUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim()
  if (trimmed === '' || trimmed === 'about:blank') {
    return true
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return false
  }

  if (parsed.protocol !== 'https:') {
    return false
  }

  const host = parsed.hostname.toLowerCase()
  return ALLOWED_AUTH_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  )
}

export function rewriteGoogleOAuthForAccountSelection(rawUrl: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    return null
  }

  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'accounts.google.com') {
    return null
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '').toLowerCase()
  if (!GOOGLE_OAUTH_ENTRY_PATHS.has(normalizedPath)) {
    return null
  }

  if (!parsed.searchParams.has('client_id') && !parsed.searchParams.has('redirect_uri')) {
    return null
  }

  const rawPrompt = parsed.searchParams.get('prompt') ?? ''
  const promptParts = rawPrompt
    .split(/\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && p.toLowerCase() !== 'none')

  const hasSelectAccount = promptParts.some((p) => p === 'select_account')
  const hasLoginHint = parsed.searchParams.has('login_hint')
  if (hasSelectAccount && !hasLoginHint) {
    return null
  }

  const nextPromptParts = [
    'select_account',
    ...promptParts.filter((p) => p !== 'select_account')
  ]
  parsed.searchParams.set('prompt', nextPromptParts.join(' '))
  parsed.searchParams.delete('login_hint')

  const rewritten = parsed.toString()
  return rewritten === rawUrl ? null : rewritten
}

export function isProviderLogoutUrl(tabId: WebTabId, rawUrl: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    return false
  }

  if (parsed.protocol !== 'https:') return false
  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname.toLowerCase()

  if (tabId === 'web-chatgpt') {
    const isOpenAiHost =
      host === 'chatgpt.com' ||
      host.endsWith('.chatgpt.com') ||
      host === 'openai.com' ||
      host.endsWith('.openai.com')
    if (!isOpenAiHost) return false
    return (
      path.includes('/logout') ||
      path.includes('/api/auth/signout') ||
      parsed.searchParams.get('logged_out') === 'true'
    )
  }

  if (tabId === 'web-claude') {
    const isClaudeHost =
      host === 'claude.ai' ||
      host.endsWith('.claude.ai') ||
      host === 'anthropic.com' ||
      host.endsWith('.anthropic.com')
    if (!isClaudeHost) return false
    return path.includes('/logout') || path.includes('/signout')
  }

  if (tabId === 'web-gemini') {
    if (host !== 'accounts.google.com') return false
    return path.startsWith('/logout') || path.startsWith('/signoutoptions')
  }

  return false
}

export function isPrimaryProviderHost(tabId: WebTabId, rawUrl: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    return false
  }

  if (parsed.protocol !== 'https:') return false
  const host = parsed.hostname.toLowerCase()

  if (tabId === 'web-chatgpt') {
    return host === 'chatgpt.com' || host === 'www.chatgpt.com'
  }
  if (tabId === 'web-claude') {
    return host === 'claude.ai' || host === 'www.claude.ai'
  }
  if (tabId === 'web-gemini') {
    return host === 'gemini.google.com'
  }
  return false
}

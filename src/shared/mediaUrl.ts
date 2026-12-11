import type { WebTabId } from './types'

const VALID_WEB_TABS: ReadonlySet<WebTabId> = new Set([
  'web-claude',
  'web-chatgpt',
  'web-gemini'
])

const PROXIED_IMAGE_HOSTS = [
  'chatgpt.com',
  'chat.openai.com',
  'oaiusercontent.com',
  'openai.com',
  'claude.ai',
  'anthropic.com',
  'gemini.google.com',
  'googleusercontent.com',
  'gstatic.com'
]

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (!host) return true
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1'
  ) {
    return true
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!ipv4Match) return false
  const a = Number(ipv4Match[1])
  const b = Number(ipv4Match[2])
  if (a === 127 || a === 10 || a === 0) return true
  if (a === 169 && b === 254) return true
  if (a === 192 && b === 168) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  return false
}

export function isAllowedRemoteImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return false
    if (isPrivateOrLocalHostname(parsed.hostname)) return false
    return true
  } catch {
    return false
  }
}

export function shouldProxyImageByDefault(rawUrl: string): boolean {
  if (!isAllowedRemoteImageUrl(rawUrl)) return false
  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase()
    return PROXIED_IMAGE_HOSTS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))
  } catch {
    return false
  }
}

export function buildMediaProxyUrl(rawUrl: string, providerId?: string | null): string {
  const tab = providerId && VALID_WEB_TABS.has(providerId as WebTabId) ? providerId : 'auto'
  return `switchboard-media://proxy?tab=${encodeURIComponent(tab)}&url=${encodeURIComponent(rawUrl)}`
}

export function resolvePartitionsForImageUrl(
  rawUrl: string,
  tabHint?: string | null
): string[] {
  const partitions: string[] = []
  const pushUnique = (part: string): void => {
    if (!partitions.includes(part)) {
      partitions.push(part)
    }
  }

  if (tabHint && VALID_WEB_TABS.has(tabHint as WebTabId)) {
    pushUnique(`persist:${tabHint}`)
  }

  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase()
    if (host.includes('chatgpt') || host.includes('openai') || host.includes('oaiusercontent')) {
      pushUnique('persist:web-chatgpt')
    } else if (host.includes('claude') || host.includes('anthropic')) {
      pushUnique('persist:web-claude')
    } else if (host.includes('google') || host.includes('gemini') || host.includes('gstatic')) {
      pushUnique('persist:web-gemini')
    }
  } catch {
    // ignore URL parse error; fallback order covers all tabs
  }

  for (const tab of VALID_WEB_TABS) {
    pushUnique(`persist:${tab}`)
  }

  return partitions
}

import { protocol, session } from 'electron'
import { isAllowedRemoteImageUrl, resolvePartitionsForImageUrl } from '@shared/mediaUrl'

export const MEDIA_PROXY_SCHEME = 'switchboard-media'

let schemeRegistered = false
let protocolRegistered = false

export function registerMediaProxyScheme(): void {
  if (schemeRegistered) return
  schemeRegistered = true
  protocol.registerSchemesAsPrivileged([
    {
      scheme: MEDIA_PROXY_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        bypassCSP: false
      }
    }
  ])
}

export function registerMediaProxyProtocol(): void {
  if (protocolRegistered) return
  protocolRegistered = true

  protocol.handle(MEDIA_PROXY_SCHEME, async (request) => {
    let targetUrl = ''
    let tabHint: string | null = null
    try {
      const parsed = new URL(request.url)
      targetUrl = parsed.searchParams.get('url') ?? ''
      tabHint = parsed.searchParams.get('tab')
    } catch {
      return new Response('Bad Request', { status: 400 })
    }

    if (!isAllowedRemoteImageUrl(targetUrl)) {
      return new Response('Forbidden', { status: 403 })
    }

    const candidates: Array<{ name: string; fetchFn: typeof session.defaultSession.fetch }> = [
      ...resolvePartitionsForImageUrl(targetUrl, tabHint).map((part) => {
        const s = session.fromPartition(part)
        return { name: part, fetchFn: s.fetch.bind(s) }
      }),
      { name: 'default', fetchFn: session.defaultSession.fetch.bind(session.defaultSession) }
    ]

    for (const candidate of candidates) {
      try {
        const resp = await candidate.fetchFn(targetUrl, {
          headers: {
            Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
          },
          signal: AbortSignal.timeout(12_000)
        })
        if (!resp.ok) continue
        const rawType = resp.headers.get('content-type') || ''
        const ct = rawType.split(';')[0].trim().toLowerCase()
        if (!ct.startsWith('image/') && ct !== 'application/octet-stream') {
          continue
        }
        return new Response(resp.body, {
          status: 200,
          headers: {
            'Content-Type': ct || 'image/png',
            'Cache-Control': 'private, max-age=3600'
          }
        })
      } catch {
        // try next partition or default session
      }
    }

    return new Response('Image unavailable', { status: 502 })
  })
}

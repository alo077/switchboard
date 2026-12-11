import { describe, expect, it } from 'vitest'
import {
  isAllowedAuthPopupUrl,
  isPrimaryProviderHost,
  isProviderLogoutUrl,
  rewriteGoogleOAuthForAccountSelection
} from '../src/main/webviews/authUrlPolicy'
import {
  buildMediaProxyUrl,
  isAllowedRemoteImageUrl,
  resolvePartitionsForImageUrl,
  shouldProxyImageByDefault
} from '../src/shared/mediaUrl'

describe('WebTabManager OAuth popup URL policy', () => {
  it('allows blank bootstrap popups and known HTTPS OAuth provider hosts', () => {
    expect(isAllowedAuthPopupUrl('')).toBe(true)
    expect(isAllowedAuthPopupUrl('about:blank')).toBe(true)
    expect(isAllowedAuthPopupUrl('https://accounts.google.com/o/oauth2/v2/auth')).toBe(true)
    expect(isAllowedAuthPopupUrl('https://claude.ai/api/auth/google')).toBe(true)
    expect(isAllowedAuthPopupUrl('https://auth.openai.com/authorize')).toBe(true)
    expect(isAllowedAuthPopupUrl('https://appleid.apple.com/auth/authorize')).toBe(true)
    expect(
      isAllowedAuthPopupUrl('https://login.microsoftonline.com/common/oauth2/v2.0/authorize')
    ).toBe(true)
  })

  it('denies insecure schemes and unrelated or spoofed hosts', () => {
    expect(isAllowedAuthPopupUrl('javascript:alert(1)')).toBe(false)
    expect(isAllowedAuthPopupUrl('file:///C:/Windows/win.ini')).toBe(false)
    expect(isAllowedAuthPopupUrl('http://accounts.google.com')).toBe(false)
    expect(isAllowedAuthPopupUrl('https://evil-google.com.attacker.net')).toBe(false)
    expect(isAllowedAuthPopupUrl('https://example.com/blog')).toBe(false)
  })
})

describe('Media proxy URL policy and partition routing', () => {
  it('allows public https URLs and rejects insecure or private hosts', () => {
    expect(isAllowedRemoteImageUrl('https://upload.wikimedia.org/wikipedia/commons/a.jpg')).toBe(
      true
    )
    expect(isAllowedRemoteImageUrl('https://files.oaiusercontent.com/file-abc.webp')).toBe(true)
    expect(isAllowedRemoteImageUrl('http://example.com/image.png')).toBe(false)
    expect(isAllowedRemoteImageUrl('file:///C:/secret.png')).toBe(false)
    expect(isAllowedRemoteImageUrl('javascript:alert(1)')).toBe(false)
    expect(isAllowedRemoteImageUrl('https://localhost/secret.png')).toBe(false)
    expect(isAllowedRemoteImageUrl('https://127.0.0.1/secret.png')).toBe(false)
    expect(isAllowedRemoteImageUrl('https://192.168.1.10/secret.png')).toBe(false)
    expect(isAllowedRemoteImageUrl('https://10.0.0.5/secret.png')).toBe(false)
    expect(isAllowedRemoteImageUrl('https://172.16.4.1/secret.png')).toBe(false)
  })

  it('routes known AI platform image hosts through the authenticated proxy by default', () => {
    expect(shouldProxyImageByDefault('https://chatgpt.com/backend-api/estuary/content?id=1')).toBe(
      true
    )
    expect(shouldProxyImageByDefault('https://sdmntprwestus.oaiusercontent.com/files/a.png')).toBe(
      true
    )
    expect(shouldProxyImageByDefault('https://upload.wikimedia.org/a.jpg')).toBe(false)
    expect(buildMediaProxyUrl('https://chatgpt.com/img.png', 'web-chatgpt')).toBe(
      'switchboard-media://proxy?tab=web-chatgpt&url=https%3A%2F%2Fchatgpt.com%2Fimg.png'
    )
  })

  it('orders partition candidates starting with tab hint then host inference', () => {
    expect(
      resolvePartitionsForImageUrl('https://chatgpt.com/backend-api/file', 'web-chatgpt')[0]
    ).toBe('persist:web-chatgpt')
    expect(resolvePartitionsForImageUrl('https://claude.ai/api/files/1')).toEqual([
      'persist:web-claude',
      'persist:web-chatgpt',
      'persist:web-gemini'
    ])
    expect(resolvePartitionsForImageUrl('https://lh3.googleusercontent.com/abc')).toEqual([
      'persist:web-gemini',
      'persist:web-claude',
      'persist:web-chatgpt'
    ])
  })
})

describe('Google OAuth account chooser & logout cleanup policy', () => {
  it('adds prompt=select_account and removes login_hint on Google OAuth entrypoints', () => {
    const rewritten = rewriteGoogleOAuthForAccountSelection(
      'https://accounts.google.com/o/oauth2/v2/auth?client_id=123&redirect_uri=https%3A%2F%2Fauth.openai.com%2Fcallback&login_hint=old%40gmail.com&response_type=code'
    )
    expect(rewritten).not.toBeNull()
    const parsed = new URL(rewritten!)
    expect(parsed.searchParams.get('prompt')).toBe('select_account')
    expect(parsed.searchParams.has('login_hint')).toBe(false)
    expect(parsed.searchParams.get('client_id')).toBe('123')
  })

  it('replaces prompt=none and preserves prompt=consent alongside select_account', () => {
    const fromNone = rewriteGoogleOAuthForAccountSelection(
      'https://accounts.google.com/o/oauth2/auth?client_id=123&prompt=none'
    )
    expect(new URL(fromNone!).searchParams.get('prompt')).toBe('select_account')

    const withConsent = rewriteGoogleOAuthForAccountSelection(
      'https://accounts.google.com/signin/oauth/?redirect_uri=https%3A%2F%2Fclaude.ai%2Fcb&prompt=consent'
    )
    expect(new URL(withConsent!).searchParams.get('prompt')).toBe('select_account consent')
  })

  it('returns null when select_account is already enforced without login_hint or for sub-step URLs', () => {
    expect(
      rewriteGoogleOAuthForAccountSelection(
        'https://accounts.google.com/o/oauth2/v2/auth?client_id=123&prompt=select_account'
      )
    ).toBeNull()
    expect(
      rewriteGoogleOAuthForAccountSelection(
        'https://accounts.google.com/o/oauth2/v2/auth/oauthchooseaccount?client_id=123'
      )
    ).toBeNull()
    expect(
      rewriteGoogleOAuthForAccountSelection(
        'https://chatgpt.com/o/oauth2/v2/auth?client_id=123'
      )
    ).toBeNull()
  })

  it('identifies provider logout URLs and distinguishes primary provider hosts from OAuth hosts', () => {
    expect(isProviderLogoutUrl('web-chatgpt', 'https://chatgpt.com/api/auth/signout')).toBe(true)
    expect(isProviderLogoutUrl('web-chatgpt', 'https://auth.openai.com/u/logout')).toBe(true)
    expect(isProviderLogoutUrl('web-chatgpt', 'https://chatgpt.com/?logged_out=true')).toBe(true)
    expect(isProviderLogoutUrl('web-chatgpt', 'https://chatgpt.com/c/123')).toBe(false)

    expect(isProviderLogoutUrl('web-claude', 'https://claude.ai/logout')).toBe(true)
    expect(isProviderLogoutUrl('web-claude', 'https://claude.ai/chats')).toBe(false)

    expect(isProviderLogoutUrl('web-gemini', 'https://accounts.google.com/Logout')).toBe(true)
    expect(isProviderLogoutUrl('web-gemini', 'https://gemini.google.com/app')).toBe(false)

    expect(isPrimaryProviderHost('web-chatgpt', 'https://chatgpt.com/auth/login')).toBe(true)
    expect(isPrimaryProviderHost('web-chatgpt', 'https://accounts.google.com/o/oauth2/v2/auth')).toBe(false)
    expect(isPrimaryProviderHost('web-chatgpt', 'https://auth.openai.com/authorize')).toBe(false)
    expect(isPrimaryProviderHost('web-claude', 'https://claude.ai/login')).toBe(true)
    expect(isPrimaryProviderHost('web-gemini', 'https://gemini.google.com/')).toBe(true)
  })
})

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SwitchboardDatabase } from '../src/main/db/database'

describe('SwitchboardDatabase (Phase 0)', () => {
  let db: SwitchboardDatabase

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
  })

  afterEach(() => {
    db.close()
  })

  it('runs initial migration idempotently and creates core tables', () => {
    expect(db.getSchemaVersion()).toBe(1)
    const initialCount = db.getTableCount()
    expect(initialCount).toBeGreaterThanOrEqual(16)

    // Calling runMigrations a second time should be a no-op
    db.runMigrations()
    expect(db.getSchemaVersion()).toBe(1)
    expect(db.getTableCount()).toBe(initialCount)
  })

  it('supports full thread CRUD lifecycle', () => {
    expect(db.listThreads()).toEqual([])

    const first = db.createThread({ title: 'Initial Research', mode: 'chat' })
    expect(first.title).toBe('Initial Research')
    expect(first.mode).toBe('chat')
    expect(first.routingProfile).toBe('smart_stretcher')

    const second = db.createThread({
      title: 'Refactor Auth',
      mode: 'code',
      routingProfile: 'max_intelligence',
      workspacePath: 'C:/tmp/repo'
    })
    expect(second.mode).toBe('code')
    expect(second.routingProfile).toBe('max_intelligence')
    expect(second.workspacePath).toBe('C:/tmp/repo')

    const list = db.listThreads()
    expect(list).toHaveLength(2)

    const fetched = db.getThread(first.id)
    expect(fetched?.title).toBe('Initial Research')

    const renamed = db.renameThread(first.id, 'Renamed Research')
    expect(renamed.title).toBe('Renamed Research')

    expect(db.deleteThread(first.id)).toBe(true)
    expect(db.getThread(first.id)).toBeNull()
    expect(db.listThreads()).toHaveLength(1)
  })

  it('persists app settings with validation', () => {
    const defaults = db.getSettings()
    expect(defaults).toEqual({
      activeMode: 'chat',
      defaultRoutingProfile: 'smart_stretcher',
      sidebarCollapsed: false,
      theme: 'system'
    })

    const updated = db.setSetting('activeMode', 'router')
    expect(updated.activeMode).toBe('router')

    const updatedProfile = db.setSetting('defaultRoutingProfile', 'fastest')
    expect(updatedProfile.defaultRoutingProfile).toBe('fastest')

    const updatedSidebar = db.setSetting('sidebarCollapsed', true)
    expect(updatedSidebar.sidebarCollapsed).toBe(true)

    expect(db.setSetting('theme', 'light').theme).toBe('light')
    expect(db.setSetting('theme', 'dark').theme).toBe('dark')
    expect(db.setSetting('theme', 'system').theme).toBe('system')

    expect(() => db.setSetting('activeMode', 'invalid' as never)).toThrow()
    expect(() => db.setSetting('theme', 'sepia' as never)).toThrow()
  })

  it('syncs shared memories into FTS5 via triggers and searches by keyword', () => {
    db.insertMemory({
      scope: 'global',
      content: 'User prefers Tailwind CSS v4 with dark warm slate theme.',
      tags: ['ui', 'tailwind'],
      pinned: true
    })
    db.insertMemory({
      scope: 'project',
      scopeId: 'proj-1',
      content: 'Backend uses node:sqlite DatabaseSync with WAL mode.',
      tags: ['sqlite', 'backend']
    })

    const tailwindHits = db.searchMemoriesFts('Tailwind')
    expect(tailwindHits).toHaveLength(1)
    expect(tailwindHits[0]?.pinned).toBe(true)
    expect(tailwindHits[0]?.tags).toContain('tailwind')

    const sqliteHits = db.searchMemoriesFts('DatabaseSync')
    expect(sqliteHits).toHaveLength(1)
    expect(sqliteHits[0]?.scope).toBe('project')

    expect(db.searchMemoriesFts('nonexistent_token')).toEqual([])
  })
})

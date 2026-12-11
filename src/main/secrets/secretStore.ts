import { safeStorage } from 'electron'
import type { SwitchboardDatabase } from '../db/database'

const SECRET_PREFIX = 'secret:'

export class SecretStore {
  constructor(private readonly db: SwitchboardDatabase) {}

  isEncryptionAvailable(): boolean {
    try {
      return safeStorage.isEncryptionAvailable()
    } catch {
      return false
    }
  }

  setSecret(name: string, plaintext: string): void {
    const key = `${SECRET_PREFIX}${name.trim()}`
    if (!name.trim()) {
      throw new Error('Secret name cannot be empty')
    }
    if (!this.isEncryptionAvailable()) {
      throw new Error('OS encryption (safeStorage) is unavailable; refusing to store plaintext secret')
    }
    const encrypted = safeStorage.encryptString(plaintext)
    this.db.setRawAppSetting(key, JSON.stringify(encrypted.toString('base64')))
  }

  getSecret(name: string): string | null {
    const key = `${SECRET_PREFIX}${name.trim()}`
    const raw = this.db.getRawAppSetting(key)
    if (!raw) return null
    if (!this.isEncryptionAvailable()) {
      throw new Error('OS encryption (safeStorage) is unavailable; cannot decrypt secret')
    }
    const base64 = JSON.parse(raw) as string
    return safeStorage.decryptString(Buffer.from(base64, 'base64'))
  }

  deleteSecret(name: string): boolean {
    const key = `${SECRET_PREFIX}${name.trim()}`
    return this.db.deleteRawAppSetting(key)
  }
}

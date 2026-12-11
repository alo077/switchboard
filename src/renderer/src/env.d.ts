/// <reference types="vite/client" />
import type { SwitchboardApi } from '@shared/ipc'

declare global {
  interface Window {
    switchboard: SwitchboardApi
  }
}

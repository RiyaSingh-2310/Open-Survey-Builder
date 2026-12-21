import { debugEnabled } from '@/setupDebug'

export function debugLog(...args: unknown[]) {
  if (debugEnabled) {
    console.log(...args)
  }
}

export function debugWarn(...args: unknown[]) {
  if (debugEnabled) {
    console.warn(...args)
  }
}

import type { ChatPreset } from '../lib/chat-links'

export function useChatPresets() {
  return {
    presets: [] as ChatPreset[],
    loading: false,
    chatPresets: [] as ChatPreset[],
    serverAddress: '',
  }
}

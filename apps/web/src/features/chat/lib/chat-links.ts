export function getChatLink() {
  return ''
}

export function chatLinkRequiresApiKey(_url?: string) {
  return false
}

export function resolveChatUrl(_opts?: { template?: string; apiKey?: string; serverAddress?: string }) {
  return ''
}

export type ChatPreset = {
  id: string
  name: string
  model?: string
  type?: string
  url?: string
  template?: string
}

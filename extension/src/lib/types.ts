export interface IngestPayload {
  kind: 'link' | 'note' | 'transcript'
  context: 'link' | 'text' | 'audio'
  content: string
  url?: string
  title?: string
  metadata?: Record<string, unknown>
}

export interface IngestResponse {
  id: string
  kind: string
}

export interface SaveRequestMessage {
  action: 'SAVE_LINK'
  payload: {
    url: string
    title: string
    description: string
    quote?: string
  }
}

export interface SaveResponseMessage {
  success: boolean
  id?: string
  error?: string
}

export interface ActiveTabInfo {
  url: string
  title: string
  favIconUrl?: string
  selectedText?: string
}

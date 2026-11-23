export type ItemKind = 'note' | 'link' | 'transcript'
export type ItemContext = 'text' | 'audio' | 'link'
export type ItemSource = 'whatsapp' | 'extension' | 'esp32' | 'bookmark' | 'web'
export type ContentType = 'note' | 'youtube' | 'instagram' | 'twitter' | 'link'
export type EnrichmentStatus = 'done' | 'skipped' | 'failed'

export interface Item {
  id: string
  kind: ItemKind
  context: ItemContext
  content: string
  original?: string | null
  source: ItemSource
  url?: string | null
  content_type: ContentType
  auto_tags: string[]
  enrichment_status: EnrichmentStatus
  meta?: Record<string, any>
  created_at: string
  updated_at?: string | null
}

export interface ItemListResponse {
  items: Item[]
  total: int
  limit: int
  offset: int
}

export type int = number

export interface ItemUpdate {
  content?: string
  url?: string
  auto_tags?: string[]
  kind?: ItemKind
}

export interface ChatSourceItem {
  id: string
  content: string
  url?: string | null
  content_type: string
  auto_tags: string[]
}

export interface ChatResponse {
  reply: string
  action: 'keep' | 'ai' | 'list' | 'none'
  sources: ChatSourceItem[]
}

export interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  action?: 'keep' | 'ai' | 'list' | 'none'
  sources?: ChatSourceItem[]
  timestamp: Date
}

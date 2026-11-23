import { config } from './config'
import {
  Item,
  ItemListResponse,
  ItemUpdate,
  ChatResponse,
} from './types'

function getHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (config.extensionToken) {
    headers['x-extension-token'] = config.extensionToken
  }
  if (config.userId) {
    headers['x-user-id'] = config.userId
  }
  return headers
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${config.apiUrl}${path}`
  let res: Response
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        ...getHeaders(),
        ...(options.headers || {}),
      },
    })
  } catch (err: any) {
    throw new Error(`Failed to reach Keep API at ${config.apiUrl}. Please verify backend service is running.`)
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Authentication failed (401 Unauthorized). Check VITE_EXTENSION_TOKEN in your .env.')
    }
    const errText = await res.text().catch(() => '')
    let detail = errText
    try {
      const parsed = JSON.parse(errText)
      detail = parsed.detail || errText
    } catch {
      // ignore
    }
    throw new Error(detail || `HTTP Error ${res.status}: ${res.statusText}`)
  }

  return res.json()
}

export interface FetchItemsParams {
  q?: string
  kind?: string
  source?: string
  content_type?: string
  tag?: string
  limit?: number
  offset?: number
}

export async function fetchItems(params: FetchItemsParams = {}): Promise<ItemListResponse> {
  const query = new URLSearchParams()
  if (params.q) query.set('q', params.q)
  if (params.kind) query.set('kind', params.kind)
  if (params.source) query.set('source', params.source)
  if (params.content_type) query.set('content_type', params.content_type)
  if (params.tag) query.set('tag', params.tag)
  if (params.limit !== undefined) query.set('limit', String(params.limit))
  if (params.offset !== undefined) query.set('offset', String(params.offset))

  const queryString = query.toString() ? `?${query.toString()}` : ''
  return request<ItemListResponse>(`/items${queryString}`)
}

export async function getItem(id: string): Promise<Item> {
  return request<Item>(`/items/${id}`)
}

export async function updateItem(id: string, data: ItemUpdate): Promise<Item> {
  return request<Item>(`/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteItem(id: string): Promise<{ status: string; id: string }> {
  return request<{ status: string; id: string }>(`/items/${id}`, {
    method: 'DELETE',
  })
}

export async function sendChatMessage(message: string): Promise<ChatResponse> {
  return request<ChatResponse>('/chat', {
    method: 'POST',
    body: JSON.stringify({ message }),
  })
}

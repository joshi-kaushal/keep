import { config } from './config'
import { IngestPayload, IngestResponse } from './types'

export async function saveItem(payload: IngestPayload): Promise<IngestResponse> {
  if (!config.extensionToken) {
    throw new Error('VITE_EXTENSION_TOKEN is not configured in extension/.env.')
  }

  const url = `${config.apiUrl}/ingest/extension`
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-extension-token': config.extensionToken,
        'x-user-id': config.userId,
      },
      body: JSON.stringify(payload),
    })
  } catch (err: any) {
    throw new Error(`Failed to reach Keep backend at ${config.apiUrl}. Is the server running?`)
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Authentication failed (401 Unauthorized). Check VITE_EXTENSION_TOKEN in extension/.env.')
    }
    const errText = await res.text().catch(() => '')
    throw new Error(`Server returned ${res.status}: ${errText || res.statusText}`)
  }

  return res.json()
}

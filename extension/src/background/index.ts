import { saveItem } from '../lib/api'
import { IngestPayload, SaveRequestMessage, SaveResponseMessage } from '../lib/types'

chrome.runtime.onMessage.addListener(
  (
    message: SaveRequestMessage,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: SaveResponseMessage) => void
  ) => {
    if (message?.action === 'SAVE_LINK') {
      handleSaveLink(message.payload)
        .then((result) => sendResponse(result))
        .catch((err: Error) => {
          sendResponse({
            success: false,
            error: err.message || 'An unexpected error occurred while saving.',
          })
        })
      return true // Keep channel open for async response
    }
    return false
  }
)

async function handleSaveLink(
  payload: SaveRequestMessage['payload']
): Promise<SaveResponseMessage> {
  const { url, title, description, quote } = payload

  // Format content matching Keep RAG ingestion convention:
  // "User description\n\n> Selected quote\n\nhttps://example.com"
  const contentParts: string[] = [description.trim()]
  if (quote && quote.trim()) {
    contentParts.push(`> ${quote.trim()}`)
  }
  contentParts.push(url.trim())

  const content = contentParts.join('\n\n')

  const ingestPayload: IngestPayload = {
    kind: 'link',
    context: 'link',
    content,
    url: url.trim(),
    title: title.trim(),
    metadata: {
      url: url.trim(),
      title: title.trim(),
      description: description.trim(),
      quote: quote?.trim() || null,
      saved_at: new Date().toISOString(),
    },
  }

  try {
    setBadge('...', '#3b82f6')
    const response = await saveItem(ingestPayload)
    setBadge('OK', '#10b981')
    setTimeout(() => clearBadge(), 3000)
    return { success: true, id: response.id }
  } catch (err: any) {
    setBadge('ERR', '#ef4444')
    setTimeout(() => clearBadge(), 4000)
    throw err
  }
}

function setBadge(text: string, color: string) {
  try {
    chrome.action.setBadgeText({ text })
    chrome.action.setBadgeBackgroundColor({ color })
  } catch {
    // Ignore in non-action environments
  }
}

function clearBadge() {
  try {
    chrome.action.setBadgeText({ text: '' })
  } catch {
    // Ignore in non-action environments
  }
}

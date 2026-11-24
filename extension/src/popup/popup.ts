import { ActiveTabInfo, SaveRequestMessage, SaveResponseMessage } from '../lib/types'

// DOM Elements
const loadingOverlay = document.getElementById('loading-overlay') as HTMLElement
const successOverlay = document.getElementById('success-overlay') as HTMLElement
const tabFavicon = document.getElementById('tab-favicon') as HTMLImageElement
const tabTitle = document.getElementById('tab-title') as HTMLElement
const tabUrl = document.getElementById('tab-url') as HTMLElement
const quotePreview = document.getElementById('quote-preview') as HTMLElement
const quoteText = document.getElementById('quote-text') as HTMLElement
const removeQuoteBtn = document.getElementById('remove-quote-btn') as HTMLButtonElement
const saveForm = document.getElementById('save-form') as HTMLFormElement
const descriptionInput = document.getElementById('description-input') as HTMLTextAreaElement
const formError = document.getElementById('form-error') as HTMLElement
const apiError = document.getElementById('api-error') as HTMLElement
const apiErrorText = document.getElementById('api-error-text') as HTMLElement
const saveBtn = document.getElementById('save-btn') as HTMLButtonElement
const shortcutKey = document.getElementById('shortcut-key') as HTMLElement

// State
let currentTab: ActiveTabInfo = {
  url: '',
  title: '',
  favIconUrl: '',
  selectedText: '',
}

// OS detection for keyboard shortcut hint
const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
if (shortcutKey && isMac) {
  shortcutKey.textContent = 'Cmd'
}

// Initialize Popup
document.addEventListener('DOMContentLoaded', async () => {
  await loadActiveTab()
  descriptionInput.focus()
})

async function loadActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab || !tab.url) {
      tabTitle.textContent = 'Unable to detect active tab'
      tabUrl.textContent = ''
      return
    }

    currentTab.url = tab.url
    currentTab.title = tab.title || tab.url
    currentTab.favIconUrl = tab.favIconUrl || ''

    tabTitle.textContent = currentTab.title
    tabTitle.title = currentTab.title
    tabUrl.textContent = currentTab.url
    tabUrl.title = currentTab.url

    if (currentTab.favIconUrl) {
      tabFavicon.src = currentTab.favIconUrl
      tabFavicon.style.display = 'block'
    } else {
      tabFavicon.style.display = 'none'
    }

    // Attempt to grab selected text if tab has a valid web page URL
    if (tab.id && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      try {
        const [result] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => window.getSelection()?.toString() || '',
        })
        const selected = result?.result?.trim()
        if (selected) {
          currentTab.selectedText = selected
          quoteText.textContent = `"${selected}"`
          quotePreview.classList.remove('hidden')
        }
      } catch {
        // Scripting may be restricted on internal browser pages (e.g. chrome://)
      }
    }
  } catch (err) {
    console.error('Failed to query active tab:', err)
  }
}

// Quote dismissal
removeQuoteBtn.addEventListener('click', () => {
  currentTab.selectedText = ''
  quotePreview.classList.add('hidden')
})

// Shortcut: Ctrl+Enter / Cmd+Enter to submit
descriptionInput.addEventListener('keydown', (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    saveForm.requestSubmit()
  }
})

// Save Form Submission
saveForm.addEventListener('submit', async (e: Event) => {
  e.preventDefault()
  hideErrors()

  const description = descriptionInput.value.trim()
  if (!description) {
    showFormError('Description is required.')
    descriptionInput.focus()
    return
  }

  if (!currentTab.url) {
    showFormError('No valid page URL detected to save.')
    return
  }

  // Show loading
  loadingOverlay.classList.remove('hidden')
  saveBtn.disabled = true

  const message: SaveRequestMessage = {
    action: 'SAVE_LINK',
    payload: {
      url: currentTab.url,
      title: currentTab.title,
      description,
      quote: currentTab.selectedText || undefined,
    },
  }

  chrome.runtime.sendMessage(message, (response: SaveResponseMessage) => {
    loadingOverlay.classList.add('hidden')
    saveBtn.disabled = false

    if (chrome.runtime.lastError) {
      showApiError(chrome.runtime.lastError.message || 'Failed to communicate with background service.')
      return
    }

    if (response?.success) {
      successOverlay.classList.remove('hidden')
      // Auto-close after 1.5 seconds
      setTimeout(() => {
        window.close()
      }, 1500)
    } else {
      showApiError(response?.error || 'Failed to save link to Keep.')
    }
  })
})

function showFormError(msg: string) {
  formError.textContent = msg
  formError.classList.remove('hidden')
}

function showApiError(msg: string) {
  apiErrorText.textContent = msg
  apiError.classList.remove('hidden')
}

function hideErrors() {
  formError.classList.add('hidden')
  apiError.classList.add('hidden')
}

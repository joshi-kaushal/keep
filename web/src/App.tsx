import { useState, useEffect, useCallback } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Navbar } from './components/Navbar'
import { TableFilters } from './components/TableFilters'
import { ItemsTable } from './components/ItemsTable'
import { EditItemModal } from './components/EditItemModal'
import { DeleteItemModal } from './components/DeleteItemModal'
import { AddItemModal } from './components/AddItemModal'
import { ChatInterface } from './components/ChatInterface'
import {
  fetchItems,
  updateItem,
  deleteItem,
  sendChatMessage,
} from './lib/api'
import { Item, ItemUpdate, ChatMessage } from './lib/types'

export function App() {
  const [activeTab, setActiveTab] = useState<'knowledge' | 'assistant'>('knowledge')

  // Table state
  const [items, setItems] = useState<Item[]>([])
  const [total, setTotal] = useState(0)
  const [limit] = useState(20)
  const [offset, setOffset] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedKind, setSelectedKind] = useState('')
  const [selectedSource, setSelectedSource] = useState('')
  const [selectedContentType, setSelectedContentType] = useState('')
  const [selectedTag, setSelectedTag] = useState('')
  const [isLoadingItems, setIsLoadingItems] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  // Modals state
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [deletingItem, setDeletingItem] = useState<Item | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoadingChat, setIsLoadingChat] = useState(false)

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setOffset(0)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Fetch Items
  const loadItems = useCallback(async () => {
    setIsLoadingItems(true)
    setApiError(null)
    try {
      const data = await fetchItems({
        q: debouncedSearch || undefined,
        kind: selectedKind || undefined,
        source: selectedSource || undefined,
        content_type: selectedContentType || undefined,
        tag: selectedTag || undefined,
        limit,
        offset,
      })
      setItems(data.items)
      setTotal(data.total)
    } catch (err: any) {
      setApiError(err.message || 'Failed to load items')
    } finally {
      setIsLoadingItems(false)
    }
  }, [debouncedSearch, selectedKind, selectedSource, selectedContentType, selectedTag, limit, offset])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  // Handlers for Items
  const handleEditSave = async (id: string, updates: ItemUpdate) => {
    await updateItem(id, updates)
    await loadItems()
  }

  const handleDeleteConfirm = async (id: string) => {
    await deleteItem(id)
    await loadItems()
  }

  const handleQuickAdd = async (content: string) => {
    const keepMessage = content.trim().startsWith('/') ? content.trim() : `/keep ${content.trim()}`
    await sendChatMessage(keepMessage)
    await loadItems()
  }

  const handleResetFilters = () => {
    setSearch('')
    setSelectedKind('')
    setSelectedSource('')
    setSelectedContentType('')
    setSelectedTag('')
    setOffset(0)
  }

  // Handlers for Chat
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMsg])
    setIsLoadingChat(true)

    try {
      const res = await sendChatMessage(text)
      const assistantMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'assistant',
        text: res.reply,
        action: res.action,
        sources: res.sources,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMsg])

      // If action was keep, refresh items in knowledge base
      if (res.action === 'keep') {
        loadItems()
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'assistant',
        text: `⚠️ Error: ${err.message || 'Failed to communicate with Keep API.'}`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setIsLoadingChat(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        totalCount={total}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {apiError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
              <span>{apiError}</span>
            </div>
            <button
              onClick={loadItems}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-medium transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {activeTab === 'knowledge' ? (
          <div>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">Saved Library</h1>
                <p className="text-xs text-slate-400">
                  Search, filter, update, or remove entries stored in your personal vector memory.
                </p>
              </div>
              <button
                onClick={loadItems}
                disabled={isLoadingItems}
                className="inline-flex items-center space-x-1.5 text-xs text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl transition-all self-start sm:self-auto"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingItems ? 'animate-spin text-emerald-400' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <TableFilters
              search={search}
              onSearchChange={setSearch}
              selectedKind={selectedKind}
              onKindChange={(val) => {
                setSelectedKind(val)
                setOffset(0)
              }}
              selectedSource={selectedSource}
              onSourceChange={(val) => {
                setSelectedSource(val)
                setOffset(0)
              }}
              selectedContentType={selectedContentType}
              onContentTypeChange={(val) => {
                setSelectedContentType(val)
                setOffset(0)
              }}
              selectedTag={selectedTag}
              onClearTag={() => {
                setSelectedTag('')
                setOffset(0)
              }}
              onResetFilters={handleResetFilters}
            />

            <ItemsTable
              items={items}
              total={total}
              limit={limit}
              offset={offset}
              isLoading={isLoadingItems}
              onPageChange={setOffset}
              onEdit={setEditingItem}
              onDelete={setDeletingItem}
              onTagClick={(tag) => {
                setSelectedTag(tag)
                setOffset(0)
              }}
              onOpenAddModal={() => setIsAddModalOpen(true)}
            />
          </div>
        ) : (
          <ChatInterface
            messages={messages}
            onSendMessage={handleSendMessage}
            onClearChat={() => setMessages([])}
            isLoading={isLoadingChat}
          />
        )}
      </main>

      {/* Modals */}
      <EditItemModal
        item={editingItem}
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        onSave={handleEditSave}
      />

      <DeleteItemModal
        item={deletingItem}
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleDeleteConfirm}
      />

      <AddItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleQuickAdd}
      />
    </div>
  )
}

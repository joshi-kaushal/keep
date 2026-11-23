import React, { useState, useEffect } from 'react'
import { Check, Plus, Tag, X } from 'lucide-react'
import { Item, ItemKind, ItemUpdate } from '../lib/types'

interface EditItemModalProps {
  item: Item | null
  isOpen: boolean
  onClose: () => void
  onSave: (id: string, updates: ItemUpdate) => Promise<void>
}

export const EditItemModal: React.FC<EditItemModalProps> = ({
  item,
  isOpen,
  onClose,
  onSave,
}) => {
  const [content, setContent] = useState('')
  const [url, setUrl] = useState('')
  const [kind, setKind] = useState<ItemKind>('note')
  const [tags, setTags] = useState<string[]>([])
  const [newTagInput, setNewTagInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (item) {
      setContent(item.content || '')
      setUrl(item.url || '')
      setKind(item.kind || 'note')
      setTags(item.auto_tags ? [...item.auto_tags] : [])
      setError(null)
    }
  }, [item])

  if (!isOpen || !item) return null

  const handleAddTag = () => {
    const trimmed = newTagInput.trim().toLowerCase().replace(/^#/, '')
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed])
      setNewTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) {
      setError('Content cannot be empty')
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await onSave(item.id, {
        content: content.trim(),
        url: url.trim() || undefined,
        kind,
        auto_tags: tags,
      })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to save item changes')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div>
            <h3 className="text-base font-semibold text-slate-100">Edit Stored Item</h3>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">ID: {item.id}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {/* Kind Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Kind / Category
            </label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as ItemKind)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="note">Note</option>
              <option value="link">Link</option>
              <option value="transcript">Transcript</option>
            </select>
          </div>

          {/* Content field */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Content Text
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter note content, description or quote..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 focus:border-emerald-500 focus:outline-none resize-none"
              required
            />
          </div>

          {/* URL field */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Target URL (Optional)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Tags Editor */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Tags
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5 p-2.5 bg-slate-950/70 border border-slate-800 rounded-xl min-h-[44px]">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-800 text-emerald-300 text-xs font-mono border border-slate-700"
                >
                  <Tag className="h-3 w-3" />
                  <span>#{t}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(t)}
                    className="hover:text-rose-400 ml-1"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {tags.length === 0 && (
                <span className="text-xs text-slate-500 italic p-1">No tags configured</span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddTag()
                  }
                }}
                placeholder="Add tag and press Enter..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 flex items-center space-x-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center space-x-1.5 px-5 py-2 rounded-xl text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white shadow-md disabled:opacity-50 transition-all cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

import React, { useState } from 'react'
import { Plus, Sparkles, X } from 'lucide-react'

interface AddItemModalProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (content: string) => Promise<void>
}

export const AddItemModal: React.FC<AddItemModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) {
      setError('Please enter a note or link')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await onAdd(content.trim())
      setContent('')
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to capture item')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">Capture Note or Link</h3>
              <p className="text-xs text-slate-400">Auto-classified and embedded with Gemini</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          <div>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste a link, write a thought, or paste a quote: e.g. https://github.com/fastapi/fastapi high performance web framework"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 focus:border-emerald-500 focus:outline-none resize-none placeholder-slate-500"
              autoFocus
              required
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-xs text-slate-500 flex items-center space-x-1">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>Background AI enrichment runs automatically</span>
            </span>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center space-x-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md disabled:opacity-50 transition-all cursor-pointer"
              >
                <span>{isSubmitting ? 'Saving...' : 'Save & Embed'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

import React from 'react'
import {
  ExternalLink,
  Pencil,
  Trash2,
  Youtube,
  Instagram,
  Twitter,
  Globe,
  FileText,
  Mic,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Sparkles,
} from 'lucide-react'
import { Item } from '../lib/types'

interface ItemsTableProps {
  items: Item[]
  total: number
  limit: number
  offset: number
  isLoading: boolean
  onPageChange: (newOffset: number) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
  onTagClick: (tag: string) => void
  onOpenAddModal: () => void
}

export const ItemsTable: React.FC<ItemsTableProps> = ({
  items,
  total,
  limit,
  offset,
  isLoading,
  onPageChange,
  onEdit,
  onDelete,
  onTagClick,
  onOpenAddModal,
}) => {
  const currentPage = Math.floor(offset / limit) + 1
  const totalPages = Math.max(1, Math.ceil(total / limit))

  const renderTypeIcon = (item: Item) => {
    switch (item.content_type) {
      case 'youtube':
        return <Youtube className="h-4 w-4 text-red-400" />
      case 'instagram':
        return <Instagram className="h-4 w-4 text-pink-400" />
      case 'twitter':
        return <Twitter className="h-4 w-4 text-sky-400" />
      case 'link':
        return <Globe className="h-4 w-4 text-blue-400" />
      default:
        if (item.kind === 'transcript' || item.context === 'audio') {
          return <Mic className="h-4 w-4 text-amber-400" />
        }
        return <FileText className="h-4 w-4 text-emerald-400" />
    }
  }

  const renderSourceBadge = (source: string) => {
    const map: Record<string, { bg: string; text: string; border: string }> = {
      whatsapp: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
      extension: { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/20' },
      web: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20' },
      bookmark: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
      esp32: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20' },
    }
    const style = map[source] || { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/20' }
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-medium border ${style.bg} ${style.text} ${style.border}`}>
        {source}
      </span>
    )
  }

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
      {/* Table container */}
      <div className="overflow-x-auto min-h-[360px]">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-950/60 border-b border-slate-800/80 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th scope="col" className="px-5 py-3.5 font-semibold w-12 text-center">Type</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Content & URL</th>
              <th scope="col" className="px-5 py-3.5 font-semibold hidden md:table-cell">Tags</th>
              <th scope="col" className="px-5 py-3.5 font-semibold hidden sm:table-cell">Source</th>
              <th scope="col" className="px-5 py-3.5 font-semibold hidden lg:table-cell">Saved</th>
              <th scope="col" className="px-5 py-3.5 font-semibold text-right w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {isLoading ? (
              // Loading skeleton
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="px-5 py-4 text-center">
                    <div className="h-6 w-6 bg-slate-800 rounded mx-auto" />
                  </td>
                  <td className="px-5 py-4 space-y-2">
                    <div className="h-4 bg-slate-800 rounded w-3/4" />
                    <div className="h-3 bg-slate-800/60 rounded w-1/2" />
                  </td>
                  <td className="px-5 py-4 hidden md:table-cell">
                    <div className="flex gap-1">
                      <div className="h-5 w-12 bg-slate-800 rounded-full" />
                      <div className="h-5 w-16 bg-slate-800 rounded-full" />
                    </div>
                  </td>
                  <td className="px-5 py-4 hidden sm:table-cell">
                    <div className="h-5 w-16 bg-slate-800 rounded-full" />
                  </td>
                  <td className="px-5 py-4 hidden lg:table-cell">
                    <div className="h-4 w-24 bg-slate-800 rounded" />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="h-6 w-12 bg-slate-800 rounded ml-auto" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              // Empty State
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center text-slate-400">
                  <div className="max-w-sm mx-auto flex flex-col items-center">
                    <div className="h-14 w-14 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-500 mb-3 border border-slate-700/60">
                      <Inbox className="h-7 w-7" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-200">No items found</h3>
                    <p className="text-xs text-slate-400 mt-1 mb-4">
                      Try clearing active filters or capture a new note or link right now.
                    </p>
                    <button
                      onClick={onOpenAddModal}
                      className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg shadow transition-all"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Capture Item</span>
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              // Table rows
              items.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-800/40 transition-colors group"
                >
                  {/* Type Icon */}
                  <td className="px-5 py-4 text-center align-top pt-5">
                    <div className="p-2 rounded-lg bg-slate-800/80 inline-flex items-center justify-center border border-slate-700/50" title={`Kind: ${item.kind} | Content Type: ${item.content_type}`}>
                      {renderTypeIcon(item)}
                    </div>
                  </td>

                  {/* Content & Link */}
                  <td className="px-5 py-4 align-top">
                    <div className="space-y-1">
                      <p className="text-slate-100 font-normal leading-relaxed line-clamp-3 select-text whitespace-pre-wrap">
                        {item.content}
                      </p>
                      {item.url && (
                        <div className="flex items-center space-x-1.5 pt-1">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center space-x-1 text-xs text-emerald-400 hover:text-emerald-300 hover:underline max-w-md truncate"
                          >
                            <span className="truncate">{item.url}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                      )}
                      {item.enrichment_status === 'done' && (
                        <span className="inline-flex items-center text-[10px] text-emerald-400/80 font-mono">
                          ● AI Enriched
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Tags */}
                  <td className="px-5 py-4 align-top hidden md:table-cell">
                    <div className="flex flex-wrap gap-1.5 max-w-xs">
                      {item.auto_tags && item.auto_tags.length > 0 ? (
                        item.auto_tags.map((tag) => (
                          <button
                            key={tag}
                            onClick={() => onTagClick(tag)}
                            className="px-2 py-0.5 rounded-md text-xs font-mono bg-slate-800 text-slate-300 hover:bg-emerald-500/20 hover:text-emerald-300 border border-slate-700 hover:border-emerald-500/30 transition-colors"
                            title="Filter by tag"
                          >
                            #{tag}
                          </button>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500 italic">No tags</span>
                      )}
                    </div>
                  </td>

                  {/* Source */}
                  <td className="px-5 py-4 align-top hidden sm:table-cell">
                    {renderSourceBadge(item.source)}
                  </td>

                  {/* Saved Date */}
                  <td className="px-5 py-4 align-top text-xs text-slate-400 hidden lg:table-cell whitespace-nowrap">
                    {formatDate(item.created_at)}
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                    <div className="flex items-center justify-end space-x-1">
                      <button
                        onClick={() => onEdit(item)}
                        className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                        title="Edit entry"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onDelete(item)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                        title="Delete entry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-5 py-3.5 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <div>
          {total > 0 ? (
            <span>
              Showing <strong className="text-slate-200">{offset + 1}</strong> to{' '}
              <strong className="text-slate-200">{Math.min(offset + limit, total)}</strong> of{' '}
              <strong className="text-slate-200">{total}</strong> items
            </span>
          ) : (
            <span>0 items</span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <span>
            Page <strong className="text-slate-200">{currentPage}</strong> of{' '}
            <strong className="text-slate-200">{totalPages}</strong>
          </span>
          <div className="flex space-x-1">
            <button
              onClick={() => onPageChange(Math.max(0, offset - limit))}
              disabled={offset === 0 || isLoading}
              className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => onPageChange(offset + limit)}
              disabled={offset + limit >= total || isLoading}
              className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

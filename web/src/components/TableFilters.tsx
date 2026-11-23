import React from 'react'
import { Filter, Search, Tag, X } from 'lucide-react'

interface TableFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  selectedKind: string
  onKindChange: (kind: string) => void
  selectedSource: string
  onSourceChange: (source: string) => void
  selectedContentType: string
  onContentTypeChange: (ct: string) => void
  selectedTag: string
  onClearTag: () => void
  onResetFilters: () => void
}

export const TableFilters: React.FC<TableFiltersProps> = ({
  search,
  onSearchChange,
  selectedKind,
  onKindChange,
  selectedSource,
  onSourceChange,
  selectedContentType,
  onContentTypeChange,
  selectedTag,
  onClearTag,
  onResetFilters,
}) => {
  const hasActiveFilters = Boolean(
    search || selectedKind || selectedSource || selectedContentType || selectedTag
  )

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-sm mb-6 space-y-3">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes, links, URLs or tags..."
            className="w-full bg-slate-950/80 border border-slate-800 focus:border-emerald-500 rounded-xl pl-10 pr-9 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dropdowns */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Kind Filter */}
          <select
            value={selectedKind}
            onChange={(e) => onKindChange(e.target.value)}
            className="bg-slate-950/80 border border-slate-800 text-slate-300 rounded-xl px-3 py-2.5 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Kinds</option>
            <option value="note">Notes</option>
            <option value="link">Links</option>
            <option value="transcript">Transcripts</option>
          </select>

          {/* Source Filter */}
          <select
            value={selectedSource}
            onChange={(e) => onSourceChange(e.target.value)}
            className="bg-slate-950/80 border border-slate-800 text-slate-300 rounded-xl px-3 py-2.5 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Sources</option>
            <option value="web">Web App</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="extension">Browser Extension</option>
            <option value="bookmark">Bookmarks</option>
            <option value="esp32">ESP32</option>
          </select>

          {/* Content Type Filter */}
          <select
            value={selectedContentType}
            onChange={(e) => onContentTypeChange(e.target.value)}
            className="bg-slate-950/80 border border-slate-800 text-slate-300 rounded-xl px-3 py-2.5 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="note">Note</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="twitter">Twitter</option>
            <option value="link">General Link</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="px-3 py-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/20 transition-all flex items-center space-x-1"
            >
              <Filter className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Tag Pill */}
      {selectedTag && (
        <div className="flex items-center space-x-2 pt-1 text-xs text-slate-400">
          <span>Filtered by tag:</span>
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono">
            <Tag className="h-3 w-3" />
            <span>#{selectedTag}</span>
            <button
              onClick={onClearTag}
              className="ml-1 hover:text-white"
              title="Clear tag filter"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        </div>
      )}
    </div>
  )
}

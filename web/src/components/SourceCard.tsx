import React from 'react'
import { ExternalLink, FileText, Globe, Tag, Youtube } from 'lucide-react'
import { ChatSourceItem } from '../lib/types'

interface SourceCardProps {
  source: ChatSourceItem
  index?: number
}

export const SourceCard: React.FC<SourceCardProps> = ({ source, index }) => {
  const renderIcon = () => {
    if (source.content_type === 'youtube') {
      return <Youtube className="h-3.5 w-3.5 text-red-400" />
    }
    if (source.url) {
      return <Globe className="h-3.5 w-3.5 text-blue-400" />
    }
    return <FileText className="h-3.5 w-3.5 text-emerald-400" />
  }

  return (
    <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-300 space-y-2 hover:border-slate-700/80 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-1.5 text-slate-400">
          {renderIcon()}
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            {source.content_type || 'note'} {index !== undefined && `#${index + 1}`}
          </span>
        </div>
        {source.url && (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1 text-emerald-400 hover:text-emerald-300 hover:underline"
          >
            <span>Open</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      <p className="text-slate-200 line-clamp-3 leading-relaxed font-sans">
        {source.content}
      </p>

      {source.auto_tags && source.auto_tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {source.auto_tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-400 font-mono"
            >
              <Tag className="h-2.5 w-2.5 text-slate-500" />
              <span>{t}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

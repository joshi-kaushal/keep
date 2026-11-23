import React from 'react'
import { Bookmark, Bot, Database, Plus, Sparkles, User } from 'lucide-react'
import { config } from '../lib/config'

interface NavbarProps {
  activeTab: 'knowledge' | 'assistant'
  onSelectTab: (tab: 'knowledge' | 'assistant') => void
  onOpenAddModal: () => void
  totalCount?: number
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAddModal,
  totalCount,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Bookmark className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold tracking-tight text-white">keep</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                v0.1
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">Personal Memory & Link Capture</p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <nav className="flex items-center space-x-1 p-1 bg-slate-800/80 rounded-xl border border-slate-700/60">
          <button
            onClick={() => onSelectTab('knowledge')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 text-sm font-medium rounded-lg transition-all ${
              activeTab === 'knowledge'
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Database className="h-4 w-4" />
            <span>Knowledge Base</span>
            {totalCount !== undefined && (
              <span
                className={`text-xs px-1.5 py-0.2 rounded-full ${
                  activeTab === 'knowledge'
                    ? 'bg-emerald-700/60 text-white'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {totalCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectTab('assistant')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 text-sm font-medium rounded-lg transition-all ${
              activeTab === 'assistant'
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Bot className="h-4 w-4" />
            <span>Assistant Chat</span>
            <Sparkles className="h-3 w-3 text-amber-300 animate-pulse" />
          </button>
        </nav>

        {/* Action button & User */}
        <div className="flex items-center space-x-3">
          <button
            onClick={onOpenAddModal}
            className="flex items-center space-x-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium px-3.5 py-2 rounded-lg shadow-md hover:shadow-emerald-500/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Capture</span>
          </button>

          <div className="flex items-center space-x-2 pl-2 border-l border-slate-800 text-xs text-slate-400">
            <div className="h-8 w-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
              <User className="h-4 w-4" />
            </div>
            <span className="font-mono text-slate-300 hidden md:inline">{config.userId}</span>
          </div>
        </div>
      </div>
    </header>
  )
}

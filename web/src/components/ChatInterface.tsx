import React, { useState, useRef, useEffect } from 'react'
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Layers,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'
import { ChatMessage } from '../lib/types'
import { SourceCard } from './SourceCard'

interface ChatInterfaceProps {
  messages: ChatMessage[]
  onSendMessage: (text: string) => Promise<void>
  onClearChat: () => void
  isLoading: boolean
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  onSendMessage,
  onClearChat,
  isLoading,
}) => {
  const [input, setInput] = useState('')
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({})
  const scrollRef = useRef<HTMLDivElement>(null)

  const quickPrompts = [
    { label: '💡 Find cafes', prompt: '/ai which cafes or food spots have I saved?' },
    { label: '📋 Recent items', prompt: '/list 10' },
    { label: '📝 Save quick note', prompt: '/keep Remember to check system monitoring logs' },
    { label: '❓ Ask AI about notes', prompt: '/ai summarize my most interesting bookmarks' },
  ]

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim()
    if (!text || isLoading) return
    setInput('')
    await onSendMessage(text)
  }

  const toggleSources = (msgId: string) => {
    setExpandedSources((prev) => ({ ...prev, [msgId]: !prev[msgId] }))
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm font-semibold text-slate-100">Keep Assistant</h2>
              <span className="flex items-center space-x-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>RAG Active</span>
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Ask questions or use <code className="text-emerald-400 font-mono">/keep</code>,{' '}
              <code className="text-emerald-400 font-mono">/list</code>,{' '}
              <code className="text-emerald-400 font-mono">/ai</code>
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            onClick={onClearChat}
            className="flex items-center space-x-1 px-3 py-1.5 text-xs text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors border border-transparent hover:border-rose-500/20"
            title="Clear conversation"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear Chat</span>
          </button>
        )}
      </div>

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6">
            <div className="h-16 w-16 rounded-3xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-emerald-400 shadow-inner">
              <Sparkles className="h-8 w-8" />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-base font-semibold text-slate-100">
                How can I help you today?
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                I can answer questions based on all your saved links and notes using vector
                semantic search, or capture new items on the fly.
              </p>
            </div>

            {/* Quick Starters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg pt-2">
              {quickPrompts.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(q.prompt)}
                  className="text-left p-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/30 text-xs text-slate-300 transition-all group"
                >
                  <div className="font-semibold text-slate-200 group-hover:text-emerald-400">
                    {q.label}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                    {q.prompt}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.sender === 'assistant' && (
                <div className="h-8 w-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 shadow-sm space-y-3 ${
                  msg.sender === 'user'
                    ? 'bg-emerald-600 text-white rounded-tr-none'
                    : 'bg-slate-950/90 border border-slate-800 text-slate-200 rounded-tl-none'
                }`}
              >
                {/* Text Body */}
                <div className="text-sm leading-relaxed whitespace-pre-wrap select-text font-normal">
                  {msg.text}
                </div>

                {/* Retrieved Sources Accordion */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80">
                    <button
                      onClick={() => toggleSources(msg.id)}
                      className="flex items-center space-x-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>
                        {expandedSources[msg.id]
                          ? `Hide sources (${msg.sources.length})`
                          : `View referenced sources (${msg.sources.length})`}
                      </span>
                      {expandedSources[msg.id] ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {expandedSources[msg.id] && (
                      <div className="mt-3 grid grid-cols-1 gap-2 pt-1 animate-in fade-in duration-150">
                        {msg.sources.map((src, i) => (
                          <SourceCard key={src.id || i} source={src} index={i} />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div
                  className={`text-[10px] font-mono ${
                    msg.sender === 'user' ? 'text-emerald-200/70 text-right' : 'text-slate-500'
                  }`}
                >
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              {msg.sender === 'user' && (
                <div className="h-8 w-8 rounded-xl bg-emerald-600/40 border border-emerald-500/30 flex items-center justify-center text-emerald-200 shrink-0 mt-0.5">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-start gap-3 justify-start">
            <div className="h-8 w-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <Bot className="h-4 w-4 animate-spin" />
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-2xl rounded-tl-none p-4 text-xs text-slate-400 flex items-center space-x-2">
              <span className="flex space-x-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce" />
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.2s]" />
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.4s]" />
              </span>
              <span>Searching notes and generating answer...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/80">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your notes, or type /keep, /list..."
            disabled={isLoading}
            className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-2xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="h-11 w-11 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:hover:bg-emerald-500 text-white flex items-center justify-center shadow-md transition-all cursor-pointer"
            title="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  )
}

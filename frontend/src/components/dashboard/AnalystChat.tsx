'use client'
import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, TrendingUp } from 'lucide-react'
import { useAskAnalyst } from '@/hooks/useFinOps'
import type { AnalystResponse } from '@/types'

interface Message {
  role: 'user' | 'assistant'
  content: string
  data?: Record<string, unknown>[]
  sql?: string | null
  error?: string | null
}

const SUGGESTED_QUESTIONS = [
  'Kenapa profit bulan ini turun?',
  'Departemen mana yang paling banyak pengeluaran?',
  'Berapa total revenue 3 bulan terakhir?',
  'Vendor mana yang paling sering terlambat bayar?',
  'Apa kategori pengeluaran terbesar?',
]

export function AnalystChat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Halo! Saya adalah AI Financial Analyst Anda. Tanyakan apa saja tentang keuangan perusahaan Anda.' },
  ])
  const [input, setInput] = useState('')
  const [showSQL, setShowSQL] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const { mutate: ask, isPending } = useAskAnalyst()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (question: string) => {
    if (!question.trim() || isPending) return
    const userMsg: Message = { role: 'user', content: question }
    setMessages((prev) => [...prev, userMsg])
    setInput('')

    ask(question, {
      onSuccess: (res: AnalystResponse) => {
        setMessages((prev) => [...prev, {
          role: 'assistant',
          content: res.answer,
          data: res.data,
          sql: res.sql,
          error: res.error,
        }])
      },
      onError: () => {
        setMessages((prev) => [...prev, {
          role: 'assistant',
          content: 'Maaf, terjadi kesalahan. Silakan coba lagi.',
          error: 'Request failed',
        }])
      },
    })
  }

  return (
    <div className="bg-white rounded-xl shadow-sm flex flex-col h-[600px]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-100 rounded-lg"><Bot size={18} className="text-indigo-600" /></div>
          <div>
            <p className="font-semibold text-sm text-gray-800">AI Financial Analyst</p>
            <p className="text-xs text-gray-400">Powered by GPT-4</p>
          </div>
        </div>
        <button onClick={() => setShowSQL(!showSQL)} className="text-xs text-gray-400 hover:text-gray-600">
          {showSQL ? 'Hide SQL' : 'Show SQL'}
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`p-1.5 rounded-full flex-shrink-0 h-8 w-8 flex items-center justify-center
              ${msg.role === 'user' ? 'bg-indigo-600' : 'bg-gray-100'}`}>
              {msg.role === 'user' ? <User size={14} className="text-white" /> : <Bot size={14} className="text-gray-600" />}
            </div>
            <div className={`max-w-[80%] space-y-2 ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
              <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed
                ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-gray-50 text-gray-800 rounded-tl-sm'}`}>
                {msg.content}
              </div>
              {showSQL && msg.sql && (
                <div className="bg-gray-900 text-green-400 text-xs p-3 rounded-lg font-mono max-w-full overflow-x-auto">
                  {msg.sql}
                </div>
              )}
              {msg.data && msg.data.length > 0 && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-2 text-xs text-blue-700">
                  <TrendingUp size={12} className="inline mr-1" />
                  {msg.data.length} records retrieved
                </div>
              )}
            </div>
          </div>
        ))}
        {isPending && (
          <div className="flex gap-3">
            <div className="p-1.5 bg-gray-100 rounded-full h-8 w-8 flex items-center justify-center">
              <Bot size={14} className="text-gray-600" />
            </div>
            <div className="bg-gray-50 rounded-2xl rounded-tl-sm px-4 py-3">
              <Loader2 size={16} className="animate-spin text-gray-400" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested questions */}
      {messages.length <= 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button key={q} onClick={() => sendMessage(q)}
              className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-full hover:bg-indigo-100 transition-colors">
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-gray-100">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
            placeholder="Tanyakan tentang keuangan perusahaan..."
            className="flex-1 text-sm border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            disabled={isPending}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={isPending || !input.trim()}
            className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

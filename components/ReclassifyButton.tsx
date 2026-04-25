'use client'

import { useState, useEffect } from 'react'
import { RefreshCw, Sparkles, AlertCircle } from 'lucide-react'

interface ReclassifyButtonProps {
  itemId: string
  currentCategory?: string
  onSuccess?: (result: any) => void
}

interface AIStatus {
  healthy: boolean
  model: string
  latency?: number
  error?: string
}

export function ReclassifyButton({ itemId, currentCategory, onSuccess }: ReclassifyButtonProps) {
  const [loading, setLoading] = useState(false)
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    fetch('/api/ai/status')
      .then(r => r.json())
      .then(data => setAiStatus(data))
      .catch(() => setAiStatus({ healthy: false, model: 'unknown' }))
  }, [])

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3000)
  }

  const handleReclassify = async () => {
    setLoading(true)
    setShowMenu(false)
    
    try {
      const res = await fetch('/api/reclassify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemIds: [itemId] })
      })
      
      const data = await res.json()
      
      if (!data.success) {
        showToast('error', data.error || '分类失败')
        return
      }
      
      const result = data.results[0]
      const method = result.classifiedBy === 'ai' ? 'AI' : '规则(降级)'
      showToast('success', `已分类为: ${result.categoryName || '未分类'} (${method})`)
      onSuccess?.(result)
    } catch (error) {
      showToast('error', '分类请求失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative">
      {toast && (
        <div className={`absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap z-50 ${
          toast.type === 'success' 
            ? 'bg-green-100 text-green-700 border border-green-200' 
            : 'bg-red-100 text-red-700 border border-red-200'
        }`}>
          {toast.message}
        </div>
      )}
      
      <div className="relative">
        <button
          onClick={handleReclassify}
          disabled={loading}
          className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
          title={aiStatus?.healthy ? 'AI 分类' : '规则分类 (AI不可用)'}
        >
          {aiStatus?.healthy ? (
            <Sparkles className={`h-4 w-4 text-purple-500 ${loading ? 'animate-pulse' : ''}`} />
          ) : (
            <RefreshCw className={`h-4 w-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
          )}
        </button>
        
        {aiStatus && !aiStatus.healthy && (
          <div className="absolute right-0 top-full mt-1 w-40 bg-amber-50 rounded-lg border border-amber-200 px-2 py-1 text-xs text-amber-700 z-50">
            <div className="flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              AI 服务不可用，使用规则分类
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

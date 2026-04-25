'use client'

import { useState } from 'react'
import { Calendar, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react'

export default function ImportPage() {
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  })
  
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<{
    success: boolean
    message: string
    error?: string
    count?: number
    total?: number
    filtered?: number
    subjectFilter?: string | null
  } | null>(null)

  const handleSync = async () => {
    setSyncing(true)
    setSyncResult(null)
    
    try {
      const response = await fetch('/api/email/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate: dateRange.startDate || undefined,
          endDate: dateRange.endDate || undefined
        })
      })
      
      const data = await response.json()
      
      setSyncResult({
        success: response.ok,
        message: data.message || (response.ok ? '同步成功' : '同步失败'),
        error: data.error,
        count: data.count,
        total: data.total,
        filtered: data.filtered,
        subjectFilter: data.subjectFilter
      })
    } catch (error) {
      setSyncResult({
        success: false,
        message: '同步失败，请检查网络连接'
      })
    } finally {
      setSyncing(false)
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">导入账单</h2>
        <p className="text-slate-600 mt-1">从QQ邮箱拉取招商银行信用卡电子账单</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">选择时间周期</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                开始日期
              </div>
            </label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                结束日期
              </div>
            </label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-3">
          留空则拉取最近3个月的账单
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">同步选项</h3>
        
        <div className="space-y-3">
          <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
            <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
            <div>
              <p className="font-medium text-slate-900">仅导入新账单</p>
              <p className="text-sm text-slate-600">跳过已导入的账单邮件</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
            <input type="checkbox" className="w-4 h-4 text-blue-600" />
            <div>
              <p className="font-medium text-slate-900">自动分类</p>
              <p className="text-sm text-slate-600">导入后自动对账单明细进行分类</p>
            </div>
          </label>
        </div>
      </div>

      {syncResult && (
        <div className={`mb-6 p-4 rounded-lg flex items-start gap-2 ${
          syncResult.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          {syncResult.success ? (
            <CheckCircle className="h-5 w-5 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 mt-0.5" />
          )}
          <div>
            <p className="font-medium">{syncResult.message}</p>
            {syncResult.error && (
              <p className="text-sm mt-1 text-red-600">
                错误详情: {syncResult.error}
              </p>
            )}
            {syncResult.count !== undefined && (
              <>
                <p className="text-sm mt-1">共导入 {syncResult.count} 封账单邮件</p>
                {syncResult.subjectFilter && (
                  <p className="text-sm mt-1">
                    主题筛选: "{syncResult.subjectFilter}" 
                    ({syncResult.filtered}/{syncResult.total} 封邮件符合条件)
                  </p>
                )}
                {!syncResult.subjectFilter && syncResult.total && (
                  <p className="text-sm mt-1">
                    共扫描 {syncResult.total} 封邮件
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <button
        onClick={handleSync}
        disabled={syncing}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {syncing ? (
          <>
            <RefreshCw className="h-5 w-5 animate-spin" />
            正在同步...
          </>
        ) : (
          <>
            <RefreshCw className="h-5 w-5" />
            开始同步
          </>
        )}
      </button>

      <div className="mt-8 bg-slate-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-3">导入说明</h3>
        <ul className="space-y-2 text-slate-700">
          <li className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2"></div>
            <span>系统将从配置的邮箱文件夹中拉取招商银行账单邮件</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2"></div>
            <span>支持解析招商银行信用卡电子账单的PDF附件和邮件正文</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2"></div>
            <span>导入的账单将自动进行智能分类，您也可以手动调整</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2"></div>
            <span>首次导入建议选择最近3个月的时间范围</span>
          </li>
        </ul>
      </div>
    </main>
  )
}

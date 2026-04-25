'use client'

import { useState } from 'react'
import { BarChart3, Calendar, TrendingUp, TrendingDown, PieChart, ChevronDown, ChevronUp, RefreshCw, Sparkles, AlertCircle } from 'lucide-react'
import { ReclassifyButton } from '@/components/ReclassifyButton'

export default function AnalyzePage() {
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  })
  
  const [analyzing, setAnalyzing] = useState(false)
  const [report, setReport] = useState<any>(null)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())

  const handleAnalyze = async () => {
    setAnalyzing(true)
    
    try {
      const startDate = dateRange.startDate || new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0]
      const endDate = dateRange.endDate || new Date().toISOString().split('T')[0]
      
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate,
          endDate
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        setReport(data.data)
      } else {
        alert('分析失败，请先导入账单')
      }
    } catch (error) {
      alert('分析失败')
    } finally {
      setAnalyzing(false)
    }
  }

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId)
    } else {
      newExpanded.add(categoryId)
    }
    setExpandedCategories(newExpanded)
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">账单分析</h2>
        <p className="text-slate-600 mt-1">查看消费分析和建议</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">选择分析周期</h3>
        
        <div className="grid grid-cols-2 gap-4 mb-4">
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

        <button
          onClick={handleAnalyze}
          disabled={analyzing}
          className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {analyzing ? (
            <>
              <TrendingUp className="h-5 w-5 animate-pulse" />
              分析中...
            </>
          ) : (
            <>
              <BarChart3 className="h-5 w-5" />
              开始分析
            </>
          )}
        </button>
      </div>

      {!report ? (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-12 text-center">
          <BarChart3 className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">暂无分析报告</h3>
          <p className="text-slate-600 mb-4">请选择时间周期并点击"开始分析"生成报告</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <p className="text-sm text-slate-600">总支出</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                ¥{report.totalAmount?.toFixed(2) || '0.00'}
              </p>
            </div>
            
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <p className="text-sm text-slate-600">交易笔数</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {report.totalItems || 0}
              </p>
            </div>
            
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <p className="text-sm text-slate-600">分类数量</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {report.categorySummary?.length || 0}
              </p>
            </div>
          </div>

          {report.categorySummary && report.categorySummary.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <PieChart className="h-5 w-5" />
                分类汇总
              </h3>
              
              <div className="space-y-3">
                {report.categorySummary.map((cat: any, index: number) => (
                  <div key={index}>
                    <div 
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => toggleCategory(cat.categoryId)}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{cat.categoryIcon || '📦'}</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-slate-900">{cat.categoryName}</p>
                            {expandedCategories.has(cat.categoryId) ? (
                              <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                          <p className="text-sm text-slate-600">{cat.itemCount} 笔交易</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900">¥{cat.totalAmount?.toFixed(2)}</p>
                        <p className="text-sm text-slate-600">{cat.percentage?.toFixed(1)}%</p>
                      </div>
                    </div>
                    
                    {expandedCategories.has(cat.categoryId) && cat.items && (
                      <div className="mt-2 ml-8 border-l-2 border-slate-200 pl-4 space-y-2">
                        {cat.items
                          .sort((a: any, b: any) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime())
                          .map((item: any, itemIndex: number) => (
                          <div 
                            key={itemIndex}
                            className="flex items-center justify-between py-2 px-3 bg-white rounded border border-slate-100 hover:border-slate-200 transition-colors"
                          >
                            <div className="flex-1">
                              <p className="text-sm font-medium text-slate-900">{item.description}</p>
                              <p className="text-xs text-slate-500">
                                {new Date(item.transactionDate).toLocaleDateString('zh-CN')}
                                {item.merchantName && ` · ${item.merchantName}`}
                                {item.classifiedBy && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded text-xs bg-slate-100">
                                    {item.classifiedBy === 'ai' ? 'AI' : '规则'}
                                  </span>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-slate-900">
                                ¥{item.amount.toFixed(2)}
                              </p>
                              <ReclassifyButton 
                                itemId={item.id}
                                onSuccess={(result) => {
                                  setReport(null)
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {report.reconciliation && report.reconciliation.reconciledPairs.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <TrendingDown className="h-5 w-5" />
                退款对冲明细
              </h3>
              
              <div className="space-y-3">
                <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm text-slate-700">
                    已对冲 <span className="font-semibold">{report.reconciliation.reconciledPairs.length}</span> 笔退款交易，
                    对冲金额 <span className="font-semibold">¥{report.reconciliation.reconciledPairs.reduce((sum: number, p: any) => sum + p.purchase.amount, 0).toFixed(2)}</span>
                  </p>
                </div>
                
                <div className="space-y-2">
                  {report.reconciliation.reconciledPairs.map((pair: any, index: number) => (
                    <div key={index} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-slate-900">{pair.reason}</p>
                        <p className="text-sm font-semibold text-red-600">-¥{pair.purchase.amount.toFixed(2)}</p>
                      </div>
                      <div className="text-xs text-slate-500 space-y-1">
                        <p>
                          <span className="text-green-600">消费:</span> {pair.purchase.description} 
                          ({new Date(pair.purchase.transactionDate).toLocaleDateString('zh-CN')})
                        </p>
                        <p>
                          <span className="text-red-600">退款:</span> {pair.refund.description} 
                          ({new Date(pair.refund.transactionDate).toLocaleDateString('zh-CN')})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                
                {report.reconciliation.unmatchedRefunds.length > 0 && (
                  <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">{report.reconciliation.unmatchedRefunds.length}</span> 笔退款未找到对应消费记录
                    </p>
                    <div className="mt-2 space-y-1">
                      {report.reconciliation.unmatchedRefunds.slice(0, 3).map((refund: any, i: number) => (
                        <p key={i} className="text-xs text-slate-600">
                          {refund.description} - ¥{refund.amount.toFixed(2)} 
                          ({new Date(refund.transactionDate).toLocaleDateString('zh-CN')})
                        </p>
                      ))}
                      {report.reconciliation.unmatchedRefunds.length > 3 && (
                        <p className="text-xs text-slate-500">
                          还有 {report.reconciliation.unmatchedRefunds.length - 3} 笔...
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {report.aiAnalysis && (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-500" />
                AI 智能分析
              </h3>
              
              <div className="space-y-4">
                {report.aiAnalysis.summary && (
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-slate-900 mb-2">消费总结</h4>
                    <p className="text-slate-700">{report.aiAnalysis.summary}</p>
                  </div>
                )}
                
                {report.aiAnalysis.suggestions && report.aiAnalysis.suggestions.length > 0 && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-slate-900 mb-2">💡 消费建议</h4>
                    <ul className="space-y-2">
                      {report.aiAnalysis.suggestions.map((suggestion: string, i: number) => (
                        <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                          <span className="text-blue-500 mt-0.5">•</span>
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {report.aiAnalysis.risks && report.aiAnalysis.risks.length > 0 && (
                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <h4 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      风险提示
                    </h4>
                    <ul className="space-y-2">
                      {report.aiAnalysis.risks.map((risk: string, i: number) => (
                        <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                          <span className="text-amber-500 mt-0.5">⚠</span>
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {report.aiAnalysis.highlights && report.aiAnalysis.highlights.length > 0 && (
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <h4 className="font-semibold text-slate-900 mb-2">✨ 亮点发现</h4>
                    <ul className="space-y-2">
                      {report.aiAnalysis.highlights.map((highlight: string, i: number) => (
                        <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                          <span className="text-green-500 mt-0.5">✓</span>
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {report.aiAnalysis.overallTrend && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 rounded-lg">
                        <h4 className="font-semibold text-slate-900 mb-2">整体趋势</h4>
                        <p className="text-slate-700">
                          {report.aiAnalysis.overallTrend.trend === 'increasing' ? '📈 上升趋势' :
                           report.aiAnalysis.overallTrend.trend === 'decreasing' ? '📉 下降趋势' :
                           '➡️ 稳定趋势'}
                        </p>
                        <p className="text-sm text-slate-600 mt-1">
                          变化率: {report.aiAnalysis.overallTrend.changeRate?.toFixed(1)}%
                        </p>
                      </div>
                      
                      <div className="p-4 bg-slate-50 rounded-lg">
                        <h4 className="font-semibold text-slate-900 mb-2">预测</h4>
                        <p className="text-2xl font-bold text-slate-900">
                          ¥{report.aiAnalysis.overallTrend.prediction?.toFixed(2)}
                        </p>
                        <p className="text-sm text-slate-600 mt-1">下一周期预计消费</p>
                      </div>
                    </div>
                    
                    {report.aiAnalysis.overallTrend.insights && report.aiAnalysis.overallTrend.insights.length > 0 && (
                      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <h4 className="font-semibold text-slate-900 mb-2">趋势洞察</h4>
                        <ul className="space-y-1">
                          {report.aiAnalysis.overallTrend.insights.map((insight: string, i: number) => (
                            <li key={i} className="text-sm text-slate-700">• {insight}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {report.suggestions && report.suggestions.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <TrendingDown className="h-5 w-5" />
                消费建议
              </h3>
              
              <div className="space-y-3">
                {report.suggestions.map((suggestion: any, index: number) => (
                  <div 
                    key={index} 
                    className={`p-4 rounded-lg ${
                      suggestion.type === 'warning' ? 'bg-amber-50 border border-amber-200' :
                      suggestion.type === 'success' ? 'bg-green-50 border border-green-200' :
                      'bg-blue-50 border border-blue-200'
                    }`}
                  >
                    <h4 className="font-semibold mb-1">{suggestion.title}</h4>
                    <p className="text-sm">{suggestion.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  )
}

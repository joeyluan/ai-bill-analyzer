import { AIAnalyzer, AIAnalysisResult } from './ai-analyzer'
import { RefundReconciler, ReconcileResult } from './refund-reconciler'

export interface CategorySummary {
  categoryId: string
  categoryName: string
  categoryIcon?: string | null
  categoryColor?: string | null
  totalAmount: number
  itemCount: number
  percentage: number
  avgAmount: number
  items: Array<{
    description: string
    amount: number
    transactionDate: string
    merchantName?: string | null
  }>
}

export interface TrendData {
  date: string
  amount: number
  count: number
}

export interface Suggestion {
  type: 'warning' | 'info' | 'success'
  title: string
  content: string
  priority: 'high' | 'medium' | 'low'
  category?: string
}

export interface AnalysisReport {
  reportDate: Date
  periodStart: Date
  periodEnd: Date
  totalAmount: number
  totalItems: number
  categorySummary: CategorySummary[]
  trendData: TrendData[]
  suggestions: Suggestion[]
  aiAnalysis?: AIAnalysisResult
  reconciliation?: ReconcileResult
}

export interface BillItemForAnalysis {
  amount: number
  description: string
  transactionDate: string | Date
  transactionType?: string
  categoryId?: string | null
  category?: {
    id: string
    name: string
    icon?: string | null
    color?: string | null
  } | null
  merchantName?: string | null
}

export interface BillForAnalysis {
  id: string
  billDate: string | Date
  items: BillItemForAnalysis[]
}

export class ReportGenerator {
  
  async generate(
    bills: BillForAnalysis[],
    startDate: Date,
    endDate: Date
  ): Promise<AnalysisReport> {
    const allItems = bills.flatMap(bill => bill.items)
    
    // 退款对冲处理
    const reconciler = new RefundReconciler()
    const reconciliation = reconciler.reconcile(
      allItems.map((item, index) => ({
        ...item,
        id: `item-${index}`,
        transactionType: (item.transactionType || 'PURCHASE') as 'PURCHASE' | 'REFUND' | 'CASH' | 'OTHER'
      }))
    )
    
    // 使用对冲后的有效交易
    const validItems = reconciliation.validTransactions
    
    const totalAmount = validItems.reduce((sum, item) => sum + Number(item.amount), 0)
    
    const categorySummary = this.summarizeByCategory(validItems, totalAmount)
    
    const trendData = this.analyzeTrend(validItems)
    
    const suggestions = this.generateSuggestions(categorySummary, trendData, totalAmount)
    
    // AI智能分析
    const aiAnalyzer = new AIAnalyzer()
    const aiAnalysis = aiAnalyzer.analyze(
      categorySummary.map(c => ({
        categoryName: c.categoryName,
        totalAmount: c.totalAmount,
        percentage: c.percentage,
        itemCount: c.itemCount
      })),
      trendData,
      validItems
    )
    
    // 将AI建议添加到suggestions
    for (const rec of aiAnalysis.recommendations) {
      suggestions.push({
        type: 'info',
        title: 'AI建议',
        content: rec,
        priority: 'medium'
      })
    }
    
    // 添加退款对冲信息
    if (reconciliation.reconciledPairs.length > 0) {
      suggestions.unshift({
        type: 'info',
        title: '退款对冲',
        content: `已对冲 ${reconciliation.reconciledPairs.length} 笔退款交易，实际消费金额已扣除退款`,
        priority: 'high'
      })
    }
    
    if (reconciliation.unmatchedRefunds.length > 0) {
      suggestions.push({
        type: 'warning',
        title: '未匹配退款',
        content: `${reconciliation.unmatchedRefunds.length} 笔退款未找到对应消费记录，已计入统计`,
        priority: 'medium'
      })
    }
    
    return {
      reportDate: new Date(),
      periodStart: startDate,
      periodEnd: endDate,
      totalAmount,
      totalItems: validItems.length,
      categorySummary,
      trendData,
      suggestions,
      aiAnalysis,
      reconciliation
    }
  }

  private summarizeByCategory(
    items: BillItemForAnalysis[],
    allTotalAmount: number
  ): CategorySummary[] {
    const categoryMap = new Map<string, {
      category: BillItemForAnalysis['category']
      items: BillItemForAnalysis[]
    }>()

    for (const item of items) {
      const key = item.categoryId || 'uncategorized'
      
      if (!categoryMap.has(key)) {
        categoryMap.set(key, {
          category: item.category,
          items: []
        })
      }
      
      categoryMap.get(key)!.items.push(item)
    }

    const summary: CategorySummary[] = []
    
    for (const [key, value] of categoryMap) {
      const categoryTotalAmount = value.items.reduce((sum, item) => sum + Number(item.amount), 0)
      const itemCount = value.items.length
      
      summary.push({
        categoryId: key,
        categoryName: value.category?.name || '未分类',
        categoryIcon: value.category?.icon,
        categoryColor: value.category?.color,
        totalAmount: categoryTotalAmount,
        itemCount,
        percentage: allTotalAmount > 0 ? (categoryTotalAmount / allTotalAmount) * 100 : 0,
        avgAmount: itemCount > 0 ? categoryTotalAmount / itemCount : 0,
        items: value.items.map(item => ({
          description: item.description,
          amount: item.amount,
          transactionDate: typeof item.transactionDate === 'string' ? item.transactionDate : item.transactionDate.toISOString(),
          merchantName: item.merchantName
        }))
      })
    }

    return summary.sort((a, b) => b.totalAmount - a.totalAmount)
  }

  private analyzeTrend(items: BillItemForAnalysis[]): TrendData[] {
    const dailyMap = new Map<string, { amount: number; count: number }>()

    for (const item of items) {
      const dateObj = typeof item.transactionDate === 'string' 
        ? new Date(item.transactionDate) 
        : item.transactionDate
      const dateKey = dateObj.toISOString().split('T')[0]
      
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { amount: 0, count: 0 })
      }
      
      const data = dailyMap.get(dateKey)!
      data.amount += Number(item.amount)
      data.count += 1
    }

    const trendData: TrendData[] = []
    
    for (const [date, data] of dailyMap) {
      trendData.push({
        date,
        amount: data.amount,
        count: data.count
      })
    }

    return trendData.sort((a, b) => a.date.localeCompare(b.date))
  }

  private generateSuggestions(
    categorySummary: CategorySummary[],
    trendData: TrendData[],
    totalAmount: number
  ): Suggestion[] {
    const suggestions: Suggestion[] = []

    if (trendData.length >= 7) {
      const recentDays = trendData.slice(-7)
      const avgDaily = recentDays.reduce((sum, d) => sum + d.amount, 0) / 7
      const lastDay = recentDays[recentDays.length - 1]
      
      if (lastDay.amount > avgDaily * 2) {
        suggestions.push({
          type: 'warning',
          title: '单日支出异常',
          content: `最近一天支出${lastDay.amount.toFixed(2)}元，是近7日日均${avgDaily.toFixed(2)}元的${(lastDay.amount / avgDaily).toFixed(1)}倍，请检查是否有异常消费`,
          priority: 'high'
        })
      }
    }

    if (categorySummary.length > 0) {
      const topCategory = categorySummary[0]
      
      if (topCategory.percentage > 50) {
        suggestions.push({
          type: 'info',
          title: '消费过于集中',
          content: `${topCategory.categoryName}支出占比${topCategory.percentage.toFixed(1)}%，建议适当分散消费，避免单一类别支出过高`,
          priority: 'medium',
          category: topCategory.categoryName
        })
      }
      
      const foodCategory = categorySummary.find(c => c.categoryName === '餐饮美食')
      if (foodCategory && foodCategory.percentage > 30) {
        suggestions.push({
          type: 'info',
          title: '餐饮支出较高',
          content: `餐饮支出占比${foodCategory.percentage.toFixed(1)}%，建议适当控制外卖和外出就餐频率，可节省开支`,
          priority: 'medium',
          category: '餐饮美食'
        })
      }
    }

    const uncategorized = categorySummary.find(c => c.categoryName === '未分类')
    if (uncategorized && uncategorized.percentage > 20) {
      suggestions.push({
        type: 'info',
        title: '未分类账单较多',
        content: `${uncategorized.percentage.toFixed(1)}%的支出未分类，建议完善分类规则或手动分类，以便更准确地分析消费情况`,
        priority: 'low'
      })
    }

    if (suggestions.length === 0) {
      suggestions.push({
        type: 'success',
        title: '消费情况良好',
        content: '您的消费分布较为均衡，继续保持良好的消费习惯',
        priority: 'low'
      })
    }

    return suggestions.sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 }
      return priorityOrder[a.priority] - priorityOrder[b.priority]
    })
  }
}

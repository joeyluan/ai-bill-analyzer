export interface TrendAnalysis {
  trend: 'increasing' | 'decreasing' | 'stable'
  changeRate: number
  prediction: number
  insights: string[]
}

export interface CategoryInsight {
  categoryName: string
  trend: 'increasing' | 'decreasing' | 'stable'
  avgAmount: number
  frequency: number
  suggestion: string
}

export interface AIAnalysisResult {
  overallTrend: TrendAnalysis
  categoryInsights: CategoryInsight[]
  spendingPattern: string
  recommendations: string[]
}

export class AIAnalyzer {
  
  analyzeTrend(data: Array<{ date: string; amount: number }>): TrendAnalysis {
    if (data.length < 2) {
      return {
        trend: 'stable',
        changeRate: 0,
        prediction: data[0]?.amount || 0,
        insights: ['数据不足，无法分析趋势']
      }
    }

    // 按日期排序
    const sorted = data.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    
    // 计算移动平均
    const windowSize = Math.min(7, Math.floor(sorted.length / 2))
    const movingAvg: number[] = []
    
    for (let i = windowSize - 1; i < sorted.length; i++) {
      const sum = sorted.slice(i - windowSize + 1, i + 1).reduce((s, d) => s + d.amount, 0)
      movingAvg.push(sum / windowSize)
    }

    // 计算趋势
    const recentAvg = movingAvg.slice(-Math.floor(movingAvg.length / 2)).reduce((s, v) => s + v, 0) / Math.floor(movingAvg.length / 2)
    const earlierAvg = movingAvg.slice(0, Math.floor(movingAvg.length / 2)).reduce((s, v) => s + v, 0) / Math.floor(movingAvg.length / 2)
    
    const changeRate = earlierAvg > 0 ? ((recentAvg - earlierAvg) / earlierAvg) * 100 : 0
    
    // 预测下一个周期
    const lastValue = sorted[sorted.length - 1].amount
    const prediction = lastValue * (1 + changeRate / 100)

    // 生成洞察
    const insights: string[] = []
    
    if (changeRate > 20) {
      insights.push(`消费呈上升趋势，近${windowSize}天平均增长${changeRate.toFixed(1)}%`)
      insights.push('建议关注消费增长原因，适当控制支出')
    } else if (changeRate < -20) {
      insights.push(`消费呈下降趋势，近${windowSize}天平均下降${Math.abs(changeRate).toFixed(1)}%`)
      insights.push('消费控制良好，继续保持')
    } else {
      insights.push('消费趋势稳定，波动较小')
    }

    // 检测异常值
    const avg = sorted.reduce((s, d) => s + d.amount, 0) / sorted.length
    const stdDev = Math.sqrt(sorted.reduce((s, d) => s + Math.pow(d.amount - avg, 2), 0) / sorted.length)
    
    const anomalies = sorted.filter(d => Math.abs(d.amount - avg) > 2 * stdDev)
    if (anomalies.length > 0) {
      insights.push(`检测到${anomalies.length}笔异常消费，建议关注`)
    }

    return {
      trend: changeRate > 10 ? 'increasing' : changeRate < -10 ? 'decreasing' : 'stable',
      changeRate,
      prediction,
      insights
    }
  }

  analyzeCategory(
    categoryName: string,
    items: Array<{ amount: number; transactionDate: string | Date }>
  ): CategoryInsight {
    const avgAmount = items.reduce((s, i) => s + i.amount, 0) / items.length
    const frequency = items.length
    
    // 计算时间趋势
    const sorted = items.sort((a, b) => new Date(a.transactionDate).getTime() - new Date(b.transactionDate).getTime())
    const midPoint = Math.floor(sorted.length / 2)
    
    const recentSum = sorted.slice(midPoint).reduce((s, i) => s + i.amount, 0)
    const earlierSum = sorted.slice(0, midPoint).reduce((s, i) => s + i.amount, 0)
    
    const trend = recentSum > earlierSum * 1.2 ? 'increasing' : 
                  recentSum < earlierSum * 0.8 ? 'decreasing' : 'stable'

    // 生成建议
    let suggestion = ''
    
    if (categoryName.includes('餐饮')) {
      if (avgAmount > 50) {
        suggestion = '餐饮消费较高，建议适当控制外卖和外出就餐频率'
      } else {
        suggestion = '餐饮消费合理，继续保持'
      }
    } else if (categoryName.includes('交通')) {
      if (frequency > 10) {
        suggestion = '出行频率较高，可考虑办理月卡或年卡节省开支'
      } else {
        suggestion = '交通支出正常'
      }
    } else if (categoryName.includes('购物')) {
      if (avgAmount > 200) {
        suggestion = '购物消费偏高，建议理性消费，避免冲动购物'
      } else {
        suggestion = '购物消费合理'
      }
    } else if (categoryName.includes('娱乐')) {
      if (avgAmount > 100) {
        suggestion = '娱乐支出较高，可寻找更经济的休闲方式'
      } else {
        suggestion = '娱乐支出适中'
      }
    } else {
      suggestion = '保持关注，合理控制支出'
    }

    return {
      categoryName,
      trend,
      avgAmount,
      frequency,
      suggestion
    }
  }

  generateSpendingPattern(
    categorySummary: Array<{ categoryName: string; totalAmount: number; percentage: number }>
  ): string {
    const sorted = [...categorySummary].sort((a, b) => b.percentage - a.percentage)
    
    const top1 = sorted[0]
    const top2 = sorted[1]
    const top3 = sorted[2]

    let pattern = `消费主要集中在${top1.categoryName}（${top1.percentage.toFixed(1)}%）`
    
    if (top2 && top2.percentage > 10) {
      pattern += `，其次是${top2.categoryName}（${top2.percentage.toFixed(1)}%）`
    }
    
    if (top1.percentage > 50) {
      pattern += '。消费过于集中，建议适当分散消费类别'
    } else if (top1.percentage < 30) {
      pattern += '。消费分布较为均衡'
    } else {
      pattern += '。消费结构相对合理'
    }

    return pattern
  }

  generateRecommendations(
    categoryInsights: CategoryInsight[],
    totalAmount: number
  ): string[] {
    const recommendations: string[] = []

    // 基于消费金额的建议
    if (totalAmount > 5000) {
      recommendations.push('月消费金额较高，建议制定预算计划，控制非必要支出')
    }

    // 基于分类的建议
    const increasingCategories = categoryInsights.filter(c => c.trend === 'increasing')
    if (increasingCategories.length > 2) {
      recommendations.push('多个分类消费呈上升趋势，建议审视消费习惯')
    }

    // 基于频率的建议
    const highFrequency = categoryInsights.filter(c => c.frequency > 10)
    if (highFrequency.length > 0) {
      recommendations.push(`${highFrequency.map(c => c.categoryName).join('、')}消费频率较高，可考虑批量采购或订阅服务节省开支`)
    }

    // 基于金额的建议
    const highAmount = categoryInsights.filter(c => c.avgAmount > 100)
    if (highAmount.length > 0) {
      recommendations.push(`${highAmount.map(c => c.categoryName).join('、')}单笔消费较高，建议寻找更经济的替代方案`)
    }

    // 如果没有特别建议
    if (recommendations.length === 0) {
      recommendations.push('消费习惯良好，继续保持')
    }

    return recommendations
  }

  analyze(
    categorySummary: Array<{ categoryName: string; totalAmount: number; percentage: number; itemCount: number }>,
    trendData: Array<{ date: string; amount: number; count: number }>,
    items: Array<{ amount: number; transactionDate: string | Date; categoryId?: string | null; category?: { name: string } | null }>
  ): AIAnalysisResult {
    // 分析整体趋势
    const overallTrend = this.analyzeTrend(trendData)

    // 分析各分类
    const categoryInsights: CategoryInsight[] = []
    
    for (const cat of categorySummary) {
      const catItems = items.filter(i => i.category?.name === cat.categoryName)
      if (catItems.length > 0) {
        categoryInsights.push(this.analyzeCategory(cat.categoryName, catItems))
      }
    }

    // 生成消费模式描述
    const spendingPattern = this.generateSpendingPattern(categorySummary)

    // 生成建议
    const recommendations = this.generateRecommendations(
      categoryInsights,
      categorySummary.reduce((s, c) => s + c.totalAmount, 0)
    )

    return {
      overallTrend,
      categoryInsights,
      spendingPattern,
      recommendations
    }
  }
}

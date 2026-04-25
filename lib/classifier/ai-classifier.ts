import fs from 'fs'
import path from 'path'
import { AIClient, getAIClient } from '../ai/client'
import { ClassificationResult, AnalysisResult } from '../ai/types'

export interface BillItemForClassify {
  amount: number
  description: string
  transactionDate: string | Date
  transactionType: string
  merchantName?: string | null
}

export interface AIClassifyResult extends ClassificationResult {
  categoryName?: string
  categoryIcon?: string
  categoryColor?: string
}

export class AIClassifier {
  private client: AIClient
  private skill: string

  constructor(client?: AIClient) {
    this.client = client || getAIClient()
    
    const skillPath = path.join(process.cwd(), 'skills/bill-classification/SKILL.md')
    try {
      this.skill = fs.readFileSync(skillPath, 'utf-8')
    } catch {
      this.skill = this.getDefaultSkill()
    }
  }

  async classifyBatch(items: BillItemForClassify[]): Promise<AIClassifyResult[]> {
    if (items.length === 0) return []

    const prompt = this.buildClassifyPrompt(items)
    
    try {
      const response = await this.client.chat([
        { role: 'system', content: this.skill },
        { role: 'user', content: prompt },
      ])

      return this.parseClassifyResponse(response, items.length)
    } catch (error) {
      console.error('AI classifyBatch error:', error)
      throw error
    }
  }

  async analyze(
    items: Array<{ 
      description: string
      amount: number
      categoryName: string
      transactionDate: string 
    }>,
    period: { start: string; end: string }
  ): Promise<AnalysisResult> {
    const prompt = this.buildAnalysisPrompt(items, period)
    
    try {
      const response = await this.client.chat([
        { role: 'system', content: this.skill },
        { role: 'user', content: prompt },
      ])

      return this.parseAnalysisResponse(response)
    } catch (error) {
      console.error('AI analyze error:', error)
      throw error
    }
  }

  private buildClassifyPrompt(items: BillItemForClassify[]): string {
    return `
请对以下交易进行自由分类。

## 待分类交易
${items.map((item, i) => 
  `[${i}] 描述: ${item.description} | 金额: ¥${item.amount} | 商户: ${item.merchantName || '未知'} | 类型: ${item.transactionType}`
).join('\n')}

## 输出要求
返回 JSON 数组，每个交易返回：
{
  "index": 0,
  "categoryName": "分类名称（自由定义，如：餐饮美食、交通出行、购物消费、娱乐休闲、生活服务、医疗健康、教育学习、金融理财、其他支出）",
  "categoryIcon": "emoji图标",
  "categoryColor": "#颜色代码",
  "confidence": 0.95,
  "reason": "分类理由"
}

## 分类原则
1. **支付方式不是分类依据**: 财付通、支付宝、微信支付等仅是支付渠道
2. **剥离支付前缀识别真实商户**:
   - 财付通-海棠居 → 海棠居(餐厅) → 餐饮美食
   - 财付通-米村拌饭 → 米村拌饭(餐厅) → 餐饮美食
   - 支付宝-滴滴出行 → 滴滴出行(打车) → 交通出行
3. **根据商户性质判断**:
   - 餐饮: 餐厅、外卖、饮品、拌饭、面馆、甜品等
   - 交通: 打车、加油、公共交通、出行、机票
   - 购物: 电商、超市、百货、便利店
   - 娱乐: 电影、游戏、旅游、健身
   - 生活: 水电燃气、通讯、物业、宽带
   - 医疗: 医院、药店、体检
   - 教育: 培训、课程、书籍
   - 金融: 理财、基金、还款、手续费
4. **金额辅助判断**: 小额(<50)倾向餐饮/交通，大额(>500)倾向购物/医疗
5. **自由定义**: 如果以上分类不合适，可以自由定义新的分类名称
`
  }

  private buildAnalysisPrompt(
    items: Array<{ 
      description: string
      amount: number
      categoryName: string
      transactionDate: string 
    }>,
    period: { start: string; end: string }
  ): string {
    const categoryStats = this.groupByCategory(items)
    const total = items.reduce((sum, i) => sum + i.amount, 0)
    
    return `
请分析以下消费数据。

## 分析周期
${period.start} 至 ${period.end}

## 消费统计
总支出: ¥${total.toFixed(2)}
总笔数: ${items.length} 笔

分类统计:
${Object.entries(categoryStats).map(([name, data]) => 
  `- ${name}: ¥${data.total.toFixed(2)} (${data.count}笔, ${((data.total / total) * 100).toFixed(1)}%)`
).join('\n')}

## 详细交易 (最近50笔)
${items.slice(0, 50).map(i => 
  `- ${i.transactionDate}: ${i.description} ¥${i.amount} [${i.categoryName}]`
).join('\n')}
${items.length > 50 ? `\n... 还有 ${items.length - 50} 笔交易` : ''}

## 输出要求
返回 JSON 对象，格式如下：
{
  "summary": "消费总结(2-3句话，包含主要消费方向和建议)",
  "suggestions": ["建议1", "建议2", "建议3"],
  "risks": ["风险提示1"],
  "highlights": ["亮点1"]
}
`
  }

  private parseClassifyResponse(response: string, expectedCount: number): AIClassifyResult[] {
    try {
      const jsonMatch = response.match(/\[[\s\S]*\]/)
      if (!jsonMatch) {
        throw new Error('No JSON array found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      const results: AIClassifyResult[] = []
      for (let i = 0; i < expectedCount; i++) {
        const item = parsed.find((p: any) => p.index === i)
        if (item) {
          results.push({
            categoryId: null,
            categoryName: item.categoryName || '其他支出',
            categoryIcon: item.categoryIcon || '📦',
            categoryColor: item.categoryColor || '#95A5A6',
            confidence: Math.min(1, Math.max(0, item.confidence || 0.8)),
            reason: item.reason || 'AI 分类',
            classifiedBy: 'ai',
          })
        } else {
          results.push({
            categoryId: null,
            categoryName: '其他支出',
            categoryIcon: '📦',
            categoryColor: '#95A5A6',
            confidence: 0.5,
            reason: 'AI 未返回结果',
            classifiedBy: 'ai',
          })
        }
      }

      return results
    } catch (error) {
      console.error('Parse classify response error:', error, response)
      return Array(expectedCount).fill({
        categoryId: null,
        categoryName: '其他支出',
        categoryIcon: '📦',
        categoryColor: '#95A5A6',
        confidence: 0.3,
        reason: 'AI 响应解析失败',
        classifiedBy: 'ai',
      })
    }
  }

  private parseAnalysisResponse(response: string): AnalysisResult {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON object found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      return {
        summary: parsed.summary || '分析完成',
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
        risks: Array.isArray(parsed.risks) ? parsed.risks : [],
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      }
    } catch (error) {
      console.error('Parse analysis response error:', error, response)
      return {
        summary: 'AI 分析响应解析失败',
        suggestions: [],
        risks: [],
        highlights: [],
      }
    }
  }

  private groupByCategory(items: Array<{ categoryName: string; amount: number }>): Record<string, { total: number; count: number }> {
    const stats: Record<string, { total: number; count: number }> = {}
    
    for (const item of items) {
      const name = item.categoryName || '未分类'
      if (!stats[name]) {
        stats[name] = { total: 0, count: 0 }
      }
      stats[name].total += item.amount
      stats[name].count += 1
    }

    return stats
  }

  private getDefaultSkill(): string {
    return `
# 账单分类与分析 Skill

## 分类原则
1. 支付方式不是分类依据: 财付通、支付宝、微信支付等仅是支付渠道
2. 剥离支付前缀识别真实商户
3. 根据商户性质判断分类
4. 可以自由定义新的分类名称
`
  }
}

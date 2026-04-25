import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db/file-db'
import { ReportGenerator } from '@/lib/analyzer/report-generator'
import { AIClassifier } from '@/lib/classifier/ai-classifier'
import { getAIClient } from '@/lib/ai/client'

const analyzeSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = analyzeSchema.parse(body)
    
    const userId = 'default-user'
    
    const startDate = new Date(validated.startDate)
    const endDate = new Date(validated.endDate)
    
    // 使用文件存储获取账单
    const allBills = db.bills.getAll() as any[]
    
    const bills = allBills.filter((bill: any) => {
      const billDate = new Date(bill.billDate)
      return billDate >= startDate && billDate <= endDate
    })
    
    if (bills.length === 0) {
      return NextResponse.json({
        success: false,
        error: '未找到指定时间范围内的账单，请先导入账单'
      }, { status: 400 })
    }
    
    // 获取分类信息
    const categories = db.categories.getAll() as any[]
    const categoryMap = new Map(categories.map((c: any) => [c.id, c]))
    
    const billsForAnalysis = bills.map((bill: any) => ({
      id: bill.id,
      billDate: bill.billDate,
      items: bill.items.map((item: any) => ({
        amount: item.amount,
        description: item.description,
        transactionDate: item.transactionDate,
        categoryId: item.categoryId,
        category: item.categoryId ? categoryMap.get(item.categoryId) : null,
        merchantName: item.merchantName,
        transactionType: item.transactionType
      }))
    }))
    
    const generator = new ReportGenerator()
    const report = await generator.generate(billsForAnalysis, startDate, endDate)
    
    let aiAnalysis = null
    try {
      const aiClient = getAIClient()
      const aiStatus = await aiClient.healthCheck()
      
      if (aiStatus.healthy) {
        const aiClassifier = new AIClassifier(aiClient)
        
        const allItems = bills.flatMap((bill: any) => bill.items.map((item: any) => ({
          description: item.description,
          amount: item.amount,
          categoryName: item.categoryId ? (categoryMap.get(item.categoryId) as any)?.name : '未分类',
          transactionDate: item.transactionDate,
        })))
        
        aiAnalysis = await aiClassifier.analyze(allItems, {
          start: validated.startDate,
          end: validated.endDate
        })
        
        const periodKey = `${validated.startDate}_${validated.endDate}`
        db.analysis.save(periodKey, aiAnalysis)
      }
    } catch (error) {
      console.error('AI analysis error:', error)
    }
    
    // 保存报告到文件存储
    const reportId = `report-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const savedReport = {
      id: reportId,
      userId,
      reportDate: report.reportDate,
      periodStart: report.periodStart,
      periodEnd: report.periodEnd,
      categorySummary: report.categorySummary,
      trendData: report.trendData,
      suggestions: report.suggestions,
      createdAt: new Date().toISOString(),
    }
    
    // 保存报告（如果需要的话，可以添加到file-db）
    // db.reports.save(savedReport)
    
    return NextResponse.json({
      success: true,
      data: {
        ...report,
        id: reportId,
        aiAnalysis
      }
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: '验证失败',
        details: error.issues
      }, { status: 400 })
    }
    
    console.error('Analyze error:', error)
    return NextResponse.json({
      success: false,
      error: '分析失败'
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    
    const userId = 'default-user'
    
    // 使用文件存储获取报告（如果实现了的话）
    // const reports = db.reports.getAll()
    const reports: any[] = []
    const total = reports.length
    
    return NextResponse.json({
      success: true,
      data: reports,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Get reports error:', error)
    return NextResponse.json({
      success: false,
      error: '获取报告失败'
    }, { status: 500 })
  }
}

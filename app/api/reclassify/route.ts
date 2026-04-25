import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db/file-db'
import { HybridClassifier } from '@/lib/classifier/hybrid-classifier'

const reclassifySchema = z.object({
  itemIds: z.array(z.string()).min(1),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { itemIds } = reclassifySchema.parse(body)
    
    let categories = db.categories.getAll()
    
    const items = db.billItems.getByIds(itemIds)
    if (items.length === 0) {
      return NextResponse.json({
        success: false,
        error: '未找到指定的交易记录'
      }, { status: 404 })
    }

    const classifier = new HybridClassifier({ categories })

    const classifyItems = items.map(item => ({
      description: item.description,
      amount: item.amount,
      transactionDate: item.transactionDate,
      transactionType: item.transactionType,
      merchantName: item.merchantName,
    }))

    const results = await classifier.batchClassify(classifyItems)

    categories = db.categories.getAll()

    db.classifications.batchSave(itemIds, results.map(r => ({
      categoryId: r.categoryId,
      confidence: r.confidence,
      classificationReason: r.reason,
      classifiedBy: r.classifiedBy,
    })))

    const enrichedResults = results.map((r, i) => ({
      ...r,
      itemId: itemIds[i],
    }))

    return NextResponse.json({
      success: true,
      results: enrichedResults,
      meta: {
        aiUsed: results.some(r => r.classifiedBy === 'ai'),
        processedAt: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('Reclassify error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '分类失败'
    }, { status: 500 })
  }
}

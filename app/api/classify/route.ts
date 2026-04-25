import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db/file-db'
import { HybridClassifier } from '@/lib/classifier/hybrid-classifier'

const classifySchema = z.object({
  items: z.array(z.object({
    description: z.string(),
    amount: z.number(),
    transactionDate: z.string(),
    transactionType: z.string(),
    merchantName: z.string().optional().nullable(),
  })).min(1),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { items } = classifySchema.parse(body)
    
    let categories = db.categories.getAll()

    const classifier = new HybridClassifier({ categories })

    const results = await classifier.batchClassify(items)

    categories = db.categories.getAll()

    return NextResponse.json({
      success: true,
      results,
      meta: {
        aiUsed: results.some(r => r.classifiedBy === 'ai'),
        processedAt: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('Classify error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '分类失败'
    }, { status: 500 })
  }
}

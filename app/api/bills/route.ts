import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/file-db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    
    let bills = db.bills.getAll()
    
    if (period) {
      bills = bills.filter((bill: any) => bill.billPeriod === period)
    }
    
    const total = bills.length
    const start = (page - 1) * limit
    const paginatedBills = bills.slice(start, start + limit)
    
    return NextResponse.json({
      success: true,
      data: paginatedBills,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Get bills error:', error)
    return NextResponse.json({
      success: false,
      error: '获取账单失败'
    }, { status: 500 })
  }
}

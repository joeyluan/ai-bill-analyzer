import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/file-db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const bill = db.bills.findById(id)
    
    if (!bill) {
      return NextResponse.json({
        success: false,
        error: '账单不存在'
      }, { status: 404 })
    }
    
    return NextResponse.json({
      success: true,
      data: bill
    })
  } catch (error) {
    console.error('Get bill error:', error)
    return NextResponse.json({
      success: false,
      error: '获取账单失败'
    }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    const bills = db.bills.getAll()
    const index = bills.findIndex((b: any) => b.id === id)
    
    if (index === -1) {
      return NextResponse.json({
        success: false,
        error: '账单不存在'
      }, { status: 404 })
    }
    
    bills.splice(index, 1)
    
    const fs = require('fs')
    const path = require('path')
    const BILLS_FILE = path.join(process.cwd(), 'data', 'bills.json')
    fs.writeFileSync(BILLS_FILE, JSON.stringify(bills, null, 2))
    
    return NextResponse.json({
      success: true,
      message: '账单已删除'
    })
  } catch (error) {
    console.error('Delete bill error:', error)
    return NextResponse.json({
      success: false,
      error: '删除账单失败'
    }, { status: 500 })
  }
}

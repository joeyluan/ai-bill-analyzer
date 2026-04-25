import { NextResponse } from 'next/server'
import { getAIClient } from '@/lib/ai/client'

export async function GET() {
  try {
    const client = getAIClient()
    const status = await client.healthCheck()
    
    return NextResponse.json({
      success: true,
      ...status
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      healthy: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

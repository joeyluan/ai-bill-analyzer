import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { encrypt } from '@/lib/crypto/encryption'
import { EmailClient } from '@/lib/email/imap-client'

const testSchema = z.object({
  emailAccount: z.string().email(),
  password: z.string().min(1),
  imapServer: z.string().default('imap.qq.com'),
  imapPort: z.string().default('993'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = testSchema.parse(body)
    
    const encryptedPassword = encrypt(validated.password)
    
    const client = new EmailClient({
      emailAccount: validated.emailAccount,
      encryptedPassword,
      imapServer: validated.imapServer,
      imapPort: parseInt(validated.imapPort),
      folderName: 'INBOX',
    })
    
    const isConnected = await client.testConnection()
    
    if (isConnected) {
      return NextResponse.json({
        success: true,
        message: '连接测试成功'
      })
    } else {
      return NextResponse.json({
        success: false,
        error: '连接测试失败，请检查配置信息'
      }, { status: 400 })
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: '验证失败',
        details: error.issues
      }, { status: 400 })
    }
    
    console.error('Test connection error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '连接测试失败'
    }, { status: 500 })
  }
}

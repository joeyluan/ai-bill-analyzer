import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { encrypt } from '@/lib/crypto/encryption'
import { db } from '@/lib/db/file-db'

const configSchema = z.object({
  emailAccount: z.string().email(),
  password: z.string().min(1),
  imapServer: z.string().default('imap.qq.com'),
  imapPort: z.string().default('993'),
  folderName: z.string().default('招商银行'),
  subjectFilter: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = configSchema.parse(body)
    
    const encryptedPassword = encrypt(validated.password)
    
    const config = db.emailConfig.save({
      id: 'default-config',
      emailAccount: validated.emailAccount,
      encryptedPassword,
      imapServer: validated.imapServer,
      imapPort: parseInt(validated.imapPort),
      folderName: validated.folderName,
      subjectFilter: validated.subjectFilter || '',
      lastSyncAt: null,
      syncEnabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })
    
    return NextResponse.json({
      success: true,
      message: '配置保存成功',
      data: {
        emailAccount: config.emailAccount,
        imapServer: config.imapServer,
        imapPort: config.imapPort,
        folderName: config.folderName,
        subjectFilter: config.subjectFilter,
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
    
    console.error('Save config error:', error)
    return NextResponse.json({
      success: false,
      error: '保存配置失败'
    }, { status: 500 })
  }
}

export async function GET() {
  try {
    const config = db.emailConfig.get()
    
    if (!config) {
      return NextResponse.json({
        success: false,
        error: '未找到配置'
      }, { status: 404 })
    }
    
    return NextResponse.json({
      success: true,
      data: {
        emailAccount: config.emailAccount,
        imapServer: config.imapServer,
        imapPort: config.imapPort,
        folderName: config.folderName,
        subjectFilter: config.subjectFilter || '',
        lastSyncAt: config.lastSyncAt,
        syncEnabled: config.syncEnabled,
      }
    })
  } catch (error) {
    console.error('Get config error:', error)
    return NextResponse.json({
      success: false,
      error: '获取配置失败'
    }, { status: 500 })
  }
}

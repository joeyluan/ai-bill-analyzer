import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/file-db'
import { EmailClient } from '@/lib/email/imap-client'

export async function GET() {
  try {
    const emailConfig = db.emailConfig.get()
    
    if (!emailConfig) {
      return NextResponse.json({
        success: false,
        error: '请先配置邮箱'
      }, { status: 400 })
    }
    
    const client = new EmailClient({
      emailAccount: emailConfig.emailAccount,
      encryptedPassword: emailConfig.encryptedPassword,
      imapServer: emailConfig.imapServer,
      imapPort: emailConfig.imapPort,
      folderName: 'INBOX',
    })
    
    const folders = await client.getFolders()
    await client.disconnect()
    
    return NextResponse.json({
      success: true,
      data: folders
    })
  } catch (error) {
    console.error('Get folders error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取文件夹失败'
    }, { status: 500 })
  }
}

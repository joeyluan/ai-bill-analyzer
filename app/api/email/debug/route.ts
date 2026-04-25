import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db/file-db'
import { EmailClient } from '@/lib/email/imap-client'

const debugSchema = z.object({
  folder: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  limit: z.number().optional(),
  subjectContains: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = debugSchema.parse(body)
    
    const emailConfig = db.emailConfig.get()
    
    if (!emailConfig) {
      return NextResponse.json({
        success: false,
        error: '请先配置邮箱'
      }, { status: 400 })
    }
    
    const endDate = validated.endDate ? new Date(validated.endDate) : new Date()
    const startDate = validated.startDate 
      ? new Date(validated.startDate)
      : new Date(endDate.getTime() - 120 * 24 * 60 * 60 * 1000) // 默认4个月
    
    const client = new EmailClient({
      emailAccount: emailConfig.emailAccount,
      encryptedPassword: emailConfig.encryptedPassword,
      imapServer: emailConfig.imapServer,
      imapPort: emailConfig.imapPort,
      folderName: validated.folder,
    })
    
    // 不使用from条件，拉取所有邮件
    const messages = await client.fetchMessages(validated.folder, {
      startDate,
      endDate,
    })
    
    await client.disconnect()
    
    // 应用主题筛选
    let filteredMessages = messages
    if (validated.subjectContains) {
      filteredMessages = messages.filter(msg => 
        msg.subject.includes(validated.subjectContains!)
      )
    }
    
    // 返回邮件摘要信息
    const summary = filteredMessages.slice(0, validated.limit || 20).map(msg => ({
      subject: msg.subject,
      from: msg.from,
      date: msg.date,
      hasAttachment: msg.attachments.length > 0,
      attachmentCount: msg.attachments.length,
      preview: msg.text?.substring(0, 200) || msg.html?.substring(0, 200) || '',
    }))
    
    return NextResponse.json({
      success: true,
      total: messages.length,
      filtered: filteredMessages.length,
      showing: summary.length,
      messages: summary,
    })
  } catch (error) {
    console.error('Debug error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '调试失败'
    }, { status: 500 })
  }
}

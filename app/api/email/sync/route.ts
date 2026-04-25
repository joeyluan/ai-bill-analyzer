import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db/file-db'
import { EmailClient } from '@/lib/email/imap-client'
import { CMBBillParser } from '@/lib/parser/cmb-parser'
import { HybridClassifier } from '@/lib/classifier/hybrid-classifier'
import { getDefaultCategoriesForUser } from '@/lib/constants/default-categories'
import { getAIClient } from '@/lib/ai/client'

const syncSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = syncSchema.parse(body)
    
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
      : new Date(endDate.getTime() - 90 * 24 * 60 * 60 * 1000)
    
    const client = new EmailClient({
      emailAccount: emailConfig.emailAccount,
      encryptedPassword: emailConfig.encryptedPassword,
      imapServer: emailConfig.imapServer,
      imapPort: emailConfig.imapPort,
      folderName: emailConfig.folderName,
    })
    
    // 不使用from条件，拉取所有邮件，通过主题筛选过滤
    const messages = await client.fetchMessages(emailConfig.folderName, {
      startDate,
      endDate,
    })
    
    await client.disconnect()
    
    const parser = new CMBBillParser()
    
    let categories = db.categories.getAll()
    
    if (categories.length === 0) {
      categories = getDefaultCategoriesForUser('default-user').map((cat, index) => ({
        id: `cat-${index}`,
        ...cat,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      db.categories.saveAll(categories)
    }
    
    const classifier = new HybridClassifier({ categories })
    
    // 应用主题筛选
    const subjectFilter = emailConfig.subjectFilter?.trim()
    const filteredMessages = subjectFilter
      ? messages.filter(msg => msg.subject.includes(subjectFilter))
      : messages
    
    let importedCount = 0
    
    console.log(`Total messages: ${messages.length}`)
    console.log(`Filtered messages: ${filteredMessages.length}`)
    
    for (const message of filteredMessages) {
      console.log(`Processing message: ${message.subject} from ${message.date}`)
      
      const existingBill = db.bills.findByMessageId(message.messageId)
      
      if (existingBill) {
        console.log(`  - Already exists, skipping`)
        continue
      }
      
      const content = message.text || message.html || ''
      console.log(`  - Content length: ${content.length}`)
      
      const parsedBill = parser.parse(content, message.date)
      
      let billData = parsedBill
      if (!parsedBill) {
        console.log(`  - Parse failed, creating basic bill from email info`)
        
        const monthMatch = message.subject.match(/(\d{4})年(\d{1,2})月/)
        const billPeriod = monthMatch 
          ? `${monthMatch[1]}-${monthMatch[2].padStart(2, '0')}`
          : `${message.date.getFullYear()}-${String(message.date.getMonth() + 1).padStart(2, '0')}`
        
        billData = {
          cardNumber: '0000',
          billPeriod,
          billDate: message.date,
          totalAmount: 0,
          items: []
        }
      }
      
      if (!billData) {
        console.log(`  - No bill data, skipping`)
        continue
      }
      
      console.log(`  - Parsed: ${billData.items.length} items`)
      
      const billId = `bill-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      
      const classificationResults = await classifier.batchClassify(
        billData.items.map(item => ({
          transactionDate: item.transactionDate,
          description: item.description,
          amount: item.amount,
          transactionType: item.transactionType,
          merchantName: item.merchantName,
        }))
      )
      
      const bill = {
        id: billId,
        userId: 'default-user',
        emailMessageId: message.messageId,
        emailSubject: message.subject,
        emailDate: message.date.toISOString(),
        billDate: billData.billDate.toISOString(),
        billPeriod: billData.billPeriod,
        cardNumber: billData.cardNumber,
        cardType: '招商银行信用卡',
        totalAmount: billData.totalAmount,
        paymentDueDate: billData.paymentDueDate?.toISOString(),
        minPayment: billData.minPayment,
        parseStatus: 'COMPLETED',
        items: billData.items.map((item, index) => ({
          id: `item-${billId}-${index}`,
          transactionDate: item.transactionDate.toISOString(),
          description: item.description,
          amount: item.amount,
          transactionType: item.transactionType,
          merchantName: item.merchantName,
          categoryId: classificationResults[index].categoryId,
          categoryName: classificationResults[index].categoryName,
          categoryIcon: classificationResults[index].categoryIcon,
          categoryColor: classificationResults[index].categoryColor,
          confidence: classificationResults[index].confidence,
          classificationReason: classificationResults[index].reason,
          classifiedBy: classificationResults[index].classifiedBy || 'rule',
          classifiedAt: new Date().toISOString(),
        })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      db.bills.save(bill)
      importedCount++
    }
    
    db.emailConfig.save({
      ...emailConfig,
      lastSyncAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })
    
    return NextResponse.json({
      success: true,
      message: '同步完成',
      count: importedCount,
      total: messages.length,
      filtered: filteredMessages.length,
      subjectFilter: subjectFilter || null
    })
  } catch (error) {
    console.error('Sync error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '同步失败'
    }, { status: 500 })
  }
}

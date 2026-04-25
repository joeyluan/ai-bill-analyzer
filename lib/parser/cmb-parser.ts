import * as cheerio from 'cheerio'

export interface ParsedBill {
  cardNumber: string
  billPeriod: string
  billDate: Date
  totalAmount: number
  paymentDueDate?: Date
  minPayment?: number
  items: ParsedBillItem[]
}

export interface ParsedBillItem {
  transactionDate: Date
  description: string
  amount: number
  transactionType: 'PURCHASE' | 'REFUND' | 'CASH' | 'OTHER'
  merchantName?: string
}

export class CMBBillParser {
  
  parse(emailContent: string, emailDate: Date): ParsedBill | null {
    try {
      // 先尝试从HTML解析
      let items = this.extractItemsFromHTML(emailContent, emailDate)
      
      // 如果HTML解析失败，尝试文本解析
      if (items.length === 0) {
        items = this.extractItems(emailContent)
      }
      
      const bill: ParsedBill = {
        cardNumber: this.extractCardNumber(emailContent),
        billPeriod: this.extractBillPeriod(emailContent, emailDate),
        billDate: emailDate,
        totalAmount: this.extractTotalAmount(emailContent),
        paymentDueDate: this.extractDueDate(emailContent),
        minPayment: this.extractMinPayment(emailContent),
        items: items
      }

      if (!bill.cardNumber || bill.items.length === 0) {
        return null
      }

      return bill
    } catch (error) {
      console.error('Failed to parse CMB bill:', error)
      return null
    }
  }

  private extractCardNumber(content: string): string {
    // 先尝试从HTML中提取卡号后四位
    try {
      const $ = cheerio.load(content)
      let cardLast4 = ''
      
      // 查找所有单元格，寻找4位数字（卡号后四位）
      $('td').each((i, el) => {
        const text = $(el).text().trim()
        if (/^\d{4}$/.test(text) && !cardLast4) {
          // 检查是否是卡号后四位（通常在交易记录中）
          cardLast4 = text
        }
      })
      
      if (cardLast4) {
        return cardLast4
      }
    } catch (error) {
      // Ignore cheerio errors
    }
    
    // 回退到文本模式匹配
    const patterns = [
      /卡号[：:]\s*\*+\s*(\d{4})/,
      /尾号[：:]\s*(\d{4})/,
      /信用卡[：:]\s*\*+\s*(\d{4})/,
      /卡号末四位[：:]\s*(\d{4})/,
    ]

    for (const pattern of patterns) {
      const match = content.match(pattern)
      if (match) {
        return match[1]
      }
    }

    return ''
  }

  private extractBillPeriod(content: string, emailDate?: Date): string {
    // 先尝试从HTML中提取账单周期
    try {
      const $ = cheerio.load(content)
      
      // 查找包含账单周期的单元格
      let foundPeriod: string | null = null
      
      $('td').each((i, el) => {
        if (foundPeriod) return
        
        const text = $(el).text().trim()
        
        // 查找格式：2026/03/06-2026/04/05（账单周期）
        const match = text.match(/(\d{4})\/(\d{2})\/\d{2}-(\d{4})\/(\d{2})\/\d{2}/)
        if (match) {
          const endYear = match[3]
          const endMonth = match[4]
          foundPeriod = `${endYear}-${endMonth}`
        }
      })
      
      if (foundPeriod) {
        return foundPeriod
      }
    } catch (error) {
      // Ignore cheerio errors
    }
    
    // 回退到文本模式匹配
    const patterns = [
      /账单周期[：:]\s*(\d{4})年(\d{1,2})月/,
      /(\d{4})年(\d{1,2})月账单/,
      /(\d{4})-(\d{2})账单/,
    ]

    for (const pattern of patterns) {
      const match = content.match(pattern)
      if (match) {
        const year = match[1]
        const month = match[2].padStart(2, '0')
        return `${year}-${month}`
      }
    }

    // 如果还是提取失败，使用邮件日期
    if (emailDate) {
      return `${emailDate.getFullYear()}-${String(emailDate.getMonth() + 1).padStart(2, '0')}`
    }

    // 最后才使用当前日期
    const date = new Date()
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  }

  private extractTotalAmount(content: string): number {
    // 先尝试从HTML中提取账单总额
    try {
      const $ = cheerio.load(content)
      
      // 查找所有单元格
      let foundAmount: number | null = null
      
      $('td').each((i, el) => {
        if (foundAmount) return // 已经找到，跳过
        
        const text = $(el).text().trim()
        
        // 查找格式：¥ X,XXX.XX¥ YYY.YY（账单金额 + 最低还款额）
        const match = text.match(/^¥\s*([\d,]+\.?\d*)¥\s*([\d,]+\.?\d*)$/)
        if (match) {
          const amount1 = parseFloat(match[1].replace(/,/g, ''))
          const amount2 = parseFloat(match[2].replace(/,/g, ''))
          
          // 检查是否是合理的账单金额（amount1 > amount2）
          if (amount1 > amount2 && amount1 < 10000 && amount2 < 1000) {
            foundAmount = amount1
          }
        }
      })
      
      if (foundAmount) {
        return foundAmount
      }
    } catch (error) {
      // Ignore cheerio errors
    }
    
    // 回退到文本模式匹配
    const patterns = [
      /本期应还金额[：:]\s*￥?([\d,]+\.?\d*)/,
      /应还总额[：:]\s*￥?([\d,]+\.?\d*)/,
      /本期账单金额[：:]\s*￥?([\d,]+\.?\d*)/,
      /消费总计[：:]\s*￥?([\d,]+\.?\d*)/,
    ]

    for (const pattern of patterns) {
      const match = content.match(pattern)
      if (match) {
        return parseFloat(match[1].replace(/,/g, ''))
      }
    }

    return 0
  }

  private extractDueDate(content: string): Date | undefined {
    const patterns = [
      /还款日[：:]\s*(\d{4})年(\d{1,2})月(\d{1,2})日/,
      /到期还款日[：:]\s*(\d{4})-(\d{2})-(\d{2})/,
      /最后还款日[：:]\s*(\d{4})\.(\d{2})\.(\d{2})/,
    ]

    for (const pattern of patterns) {
      const match = content.match(pattern)
      if (match) {
        return new Date(
          parseInt(match[1]),
          parseInt(match[2]) - 1,
          parseInt(match[3])
        )
      }
    }

    return undefined
  }

  private extractMinPayment(content: string): number | undefined {
    const patterns = [
      /最低还款额[：:]\s*￥?([\d,]+\.?\d*)/,
      /最低应还[：:]\s*￥?([\d,]+\.?\d*)/,
    ]

    for (const pattern of patterns) {
      const match = content.match(pattern)
      if (match) {
        return parseFloat(match[1].replace(/,/g, ''))
      }
    }

    return undefined
  }

  private extractItemsFromHTML(content: string, emailDate: Date): ParsedBillItem[] {
    try {
      const $ = cheerio.load(content)
      
      const items: ParsedBillItem[] = []
      const year = emailDate.getFullYear()
      
      // 查找所有表格单元格
      const cells: string[] = []
      $('td').each((i, el) => {
        const text = $(el).text().trim()
        if (text) cells.push(text)
      })
      
      console.log(`Found ${cells.length} cells in HTML`)
      
      // 查找交易记录模式
      // 格式：交易日期(4位) + 记账日期(4位) + 商户名 + 金额(¥符号) + 卡号后四位 + CN + 金额(无符号)
      for (let i = 0; i < cells.length - 6; i++) {
        const cell0 = cells[i]
        const cell1 = cells[i + 1]
        const cell2 = cells[i + 2]
        const cell3 = cells[i + 3]
        const cell4 = cells[i + 4]
        const cell5 = cells[i + 5]
        const cell6 = cells[i + 6]
        
        // 检查是否符合交易记录格式
        // cell0: 交易日期 (MMDD格式，如0306)
        // cell1: 记账日期 (MMDD格式，如0307)
        // cell2: 商户名称
        // cell3: 金额 (¥ 14.94)
        // cell4: 卡号后四位 (1218)
        // cell5: 国家代码 (CN)
        // cell6: 金额 (14.94)
        
        if (this.isValidDate(cell0) && 
            this.isValidDate(cell1) && 
            this.isAmount(cell3) && 
            this.isCardLast4(cell4) &&
            cell5 === 'CN' &&
            this.isAmount(cell6)) {
          
          const transactionMonth = parseInt(cell0.substring(0, 2))
          const transactionDay = parseInt(cell0.substring(2, 4))
          const transactionYear = transactionMonth > (emailDate.getMonth() + 1) ? year - 1 : year
          
          const amountStr = cell3.replace(/[¥,]/g, '').trim()
          const amount = parseFloat(amountStr)
          
          if (!isNaN(amount) && cell2 && cell2.length > 0 && cell2.length < 100) {
            items.push({
              transactionDate: new Date(transactionYear, transactionMonth - 1, transactionDay),
              description: cell2,
              amount: Math.abs(amount),
              transactionType: amount < 0 ? 'REFUND' : this.detectTransactionType(cell2),
              merchantName: this.extractMerchantName(cell2),
            })
          }
        }
      }
      
      console.log(`Extracted ${items.length} items from HTML`)
      return items
    } catch (error) {
      console.error('Failed to parse HTML:', error)
      return []
    }
  }
  
  private isValidDate(str: string): boolean {
    // 检查是否是MMDD格式的日期（如0306, 0312）
    if (str.length !== 4) return false
    const month = parseInt(str.substring(0, 2))
    const day = parseInt(str.substring(2, 4))
    return month >= 1 && month <= 12 && day >= 1 && day <= 31
  }
  
  private isAmount(str: string): boolean {
    // 检查是否是金额格式（如 "¥ 14.94" 或 "14.94"）
    const cleanStr = str.replace(/[¥,]/g, '').trim()
    const num = parseFloat(cleanStr)
    return !isNaN(num) && num !== 0
  }
  
  private isCardLast4(str: string): boolean {
    // 检查是否是卡号后四位（如1218）
    return /^\d{4}$/.test(str)
  }

  private extractItems(content: string): ParsedBillItem[] {
    const items: ParsedBillItem[] = []
    const lines = content.split('\n')

    for (const line of lines) {
      const item = this.parseLine(line)
      if (item) {
        items.push(item)
      }
    }

    if (items.length === 0) {
      items.push(...this.parseAlternativeFormat(content))
    }

    return items
  }

  private parseLine(line: string): ParsedBillItem | null {
    const patterns = [
      /^(\d{2})\/(\d{2})\s+(.+?)\s+([\d,]+\.?\d*)\s*$/,
      /^(\d{4})-(\d{2})-(\d{2})\s+(.+?)\s+([\d,]+\.?\d*)\s*$/,
      /^(\d{1,2})月(\d{1,2})日\s+(.+?)\s+￥?([\d,]+\.?\d*)\s*$/,
    ]

    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (match) {
        let transactionDate: Date
        let description: string
        let amount: number

        if (match.length === 5) {
          const month = parseInt(match[1])
          const day = parseInt(match[2])
          const year = new Date().getFullYear()
          transactionDate = new Date(year, month - 1, day)
          description = match[3].trim()
          amount = parseFloat(match[4].replace(/,/g, ''))
        } else {
          const year = parseInt(match[1])
          const month = parseInt(match[2])
          const day = parseInt(match[3])
          transactionDate = new Date(year, month - 1, day)
          description = match[4].trim()
          amount = parseFloat(match[5].replace(/,/g, ''))
        }

        if (amount > 0 && description) {
          return {
            transactionDate,
            description,
            amount,
            transactionType: this.detectTransactionType(description),
            merchantName: this.extractMerchantName(description),
          }
        }
      }
    }

    return null
  }

  private parseAlternativeFormat(content: string): ParsedBillItem[] {
    const items: ParsedBillItem[] = []
    
    const transactionBlock = content.match(/交易明细[：:]([\s\S]+?)(?=合计|总计|$)/)
    if (!transactionBlock) return items

    const block = transactionBlock[1]
    const lines = block.split('\n')

    for (const line of lines) {
      const item = this.parseLine(line.trim())
      if (item) {
        items.push(item)
      }
    }

    return items
  }

  private detectTransactionType(description: string): 'PURCHASE' | 'REFUND' | 'CASH' | 'OTHER' {
    const desc = description.toLowerCase()
    
    if (desc.includes('退款') || desc.includes('退货')) {
      return 'REFUND'
    }
    
    if (desc.includes('取现') || desc.includes('预借现金')) {
      return 'CASH'
    }
    
    if (desc.includes('消费') || desc.includes('支付') || desc.includes('购物')) {
      return 'PURCHASE'
    }

    return 'PURCHASE'
  }

  private extractMerchantName(description: string): string | undefined {
    const merchantPatterns = [
      /^支付宝[-\s]*(.+)$/,
      /^微信支付[-\s]*(.+)$/,
      /^财付通[-\s]*(.+)$/,
      /^美团支付[-\s]*(.+)$/,
      /^抖音支付[-\s]*(.+)$/,
      /^银联[-\s]*(.+)$/,
      /^云闪付[-\s]*(.+)$/,
      /^(.+?)-/,
      /^(.+?)\s/,
    ]

    for (const pattern of merchantPatterns) {
      const match = description.match(pattern)
      if (match && match[1]) {
        return match[1].trim()
      }
    }

    return undefined
  }
}

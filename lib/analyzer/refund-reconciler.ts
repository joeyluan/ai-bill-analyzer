export interface Transaction {
  id: string
  description: string
  amount: number
  transactionDate: string | Date
  transactionType: 'PURCHASE' | 'REFUND' | 'CASH' | 'OTHER'
  merchantName?: string | null
  categoryId?: string | null
  category?: {
    id: string
    name: string
    icon?: string | null
    color?: string | null
  } | null
}

export interface ReconcileResult {
  validTransactions: Transaction[]
  reconciledPairs: Array<{
    purchase: Transaction
    refund: Transaction
    reason: string
  }>
  unmatchedRefunds: Transaction[]
}

export class RefundReconciler {
  
  reconcile(items: Transaction[]): ReconcileResult {
    const purchases: Transaction[] = []
    const refunds: Transaction[] = []
    
    // 分离消费和退款
    for (const item of items) {
      if (item.transactionType === 'REFUND') {
        refunds.push(item)
      } else {
        purchases.push(item)
      }
    }
    
    const reconciledPairs: Array<{
      purchase: Transaction
      refund: Transaction
      reason: string
    }> = []
    
    const matchedPurchaseIds = new Set<string>()
    const matchedRefundIds = new Set<string>()
    
    // 按日期排序（退款按日期倒序，优先匹配最近的退款）
    const sortedRefunds = [...refunds].sort((a, b) => 
      new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime()
    )
    
    // 匹配退款
    for (const refund of sortedRefunds) {
      // 查找匹配的消费记录
      const matchedPurchase = this.findMatchingPurchase(refund, purchases, matchedPurchaseIds)
      
      if (matchedPurchase) {
        reconciledPairs.push({
          purchase: matchedPurchase,
          refund: refund,
          reason: this.getMatchReason(matchedPurchase, refund)
        })
        
        matchedPurchaseIds.add(matchedPurchase.id)
        matchedRefundIds.add(refund.id)
      }
    }
    
    // 未匹配的退款
    const unmatchedRefunds = refunds.filter(r => !matchedRefundIds.has(r.id))
    
    // 有效的交易（排除已对冲的）
    const validTransactions = items.filter(item => 
      !matchedPurchaseIds.has(item.id) && !matchedRefundIds.has(item.id)
    )
    
    return {
      validTransactions,
      reconciledPairs,
      unmatchedRefunds
    }
  }
  
  private findMatchingPurchase(
    refund: Transaction,
    purchases: Transaction[],
    matchedPurchaseIds: Set<string>
  ): Transaction | null {
    const refundDate = new Date(refund.transactionDate)
    const refundAmount = refund.amount
    const refundMerchant = this.extractMerchant(refund.description, refund.merchantName)
    
    // 候选匹配：相同金额，未匹配，日期在退款之前
    const candidates = purchases.filter(p => {
      if (matchedPurchaseIds.has(p.id)) return false
      
      const purchaseDate = new Date(p.transactionDate)
      if (purchaseDate >= refundDate) return false
      
      // 金额必须相同
      if (p.amount !== refundAmount) return false
      
      return true
    })
    
    if (candidates.length === 0) return null
    
    // 按匹配度排序
    const scored = candidates.map(p => ({
      purchase: p,
      score: this.calculateMatchScore(p, refund)
    }))
    
    scored.sort((a, b) => b.score - a.score)
    
    // 如果最高分大于0.5，认为匹配成功
    if (scored[0].score > 0.5) {
      return scored[0].purchase
    }
    
    return null
  }
  
  private calculateMatchScore(purchase: Transaction, refund: Transaction): number {
    let score = 0
    
    const purchaseMerchant = this.extractMerchant(purchase.description, purchase.merchantName)
    const refundMerchant = this.extractMerchant(refund.description, refund.merchantName)
    
    // 商户名匹配（权重最高）
    if (purchaseMerchant && refundMerchant) {
      if (purchaseMerchant === refundMerchant) {
        score += 0.8
      } else if (
        purchaseMerchant.includes(refundMerchant) || 
        refundMerchant.includes(purchaseMerchant)
      ) {
        score += 0.6
      }
    }
    
    // 描述相似度
    const purchaseDesc = purchase.description.toLowerCase()
    const refundDesc = refund.description.toLowerCase()
    
    if (purchaseDesc === refundDesc) {
      score += 0.5
    } else {
      // 计算关键词重叠
      const purchaseKeywords = purchaseDesc.split(/[-\s]+/)
      const refundKeywords = refundDesc.split(/[-\s]+/)
      
      const overlap = purchaseKeywords.filter(k => 
        k.length > 2 && refundKeywords.includes(k)
      ).length
      
      const maxKeywords = Math.max(purchaseKeywords.length, refundKeywords.length)
      if (maxKeywords > 0) {
        score += (overlap / maxKeywords) * 0.3
      }
    }
    
    // 日期接近度（越接近分数越高）
    const purchaseDate = new Date(purchase.transactionDate).getTime()
    const refundDate = new Date(refund.transactionDate).getTime()
    const daysDiff = Math.abs(refundDate - purchaseDate) / (1000 * 60 * 60 * 24)
    
    if (daysDiff <= 7) {
      score += 0.3
    } else if (daysDiff <= 30) {
      score += 0.1
    }
    
    return score
  }
  
  private extractMerchant(description: string, merchantName?: string | null): string | null {
    // 优先使用merchantName
    if (merchantName) {
      return merchantName.toLowerCase().trim()
    }
    
    // 从描述中提取商户名
    // 格式通常是：支付方式-商户名
    const match = description.match(/^(支付宝|微信支付|财付通|美团支付|抖音支付)-(.+)$/)
    if (match) {
      return match[2].toLowerCase().trim()
    }
    
    // 如果没有支付方式前缀，直接返回描述
    return description.toLowerCase().trim()
  }
  
  private getMatchReason(purchase: Transaction, refund: Transaction): string {
    const purchaseMerchant = this.extractMerchant(purchase.description, purchase.merchantName)
    const refundMerchant = this.extractMerchant(refund.description, refund.merchantName)
    
    const purchaseDate = new Date(purchase.transactionDate).toLocaleDateString('zh-CN')
    const refundDate = new Date(refund.transactionDate).toLocaleDateString('zh-CN')
    
    if (purchaseMerchant && refundMerchant && purchaseMerchant === refundMerchant) {
      return `${purchaseMerchant} 消费与退款对冲（${purchaseDate} → ${refundDate}）`
    }
    
    return `${purchase.description} 与 ${refund.description} 对冲（¥${purchase.amount}）`
  }
}

export interface Category {
  id: string
  name: string
  icon?: string | null
  color?: string | null
  keywords?: string[]
  priority: number
  userId: string
  createdAt: string
  updatedAt: string
}

export interface BillItemForClassify {
  amount: number
  description: string
  transactionDate: string | Date
  transactionType: string
  merchantName?: string | null
}

export interface ClassificationResult {
  categoryId: string | null
  confidence: number
  reason: string
}

export class CategoryClassifier {
  private categories: Category[]

  constructor(categories: Category[]) {
    this.categories = categories.sort((a, b) => b.priority - a.priority)
  }

  async classify(item: BillItemForClassify): Promise<ClassificationResult> {
    // 1. 先尝试精确匹配（商户名）
    if (item.merchantName) {
      const merchantMatch = this.matchMerchant(item.merchantName)
      if (merchantMatch.confidence > 0.85) {
        return merchantMatch
      }
    }

    // 2. 关键词匹配
    const keywordMatch = this.matchKeywords(item.description)
    if (keywordMatch.confidence > 0.8) {
      return keywordMatch
    }

    // 3. 组合规则匹配
    const combinedMatch = this.matchCombined(item.description, item.merchantName)
    if (combinedMatch.confidence > 0.7) {
      return combinedMatch
    }

    // 4. 智能推断（基于描述特征）
    const smartMatch = this.smartInference(item)
    if (smartMatch.confidence > 0.6) {
      return smartMatch
    }

    // 5. 归入其他
    const otherCategory = this.categories.find(c => c.name === '其他支出' || c.name === '其他')
    if (otherCategory) {
      return {
        categoryId: otherCategory.id,
        confidence: 0.5,
        reason: '未匹配到明确分类，归入其他'
      }
    }

    return {
      categoryId: null,
      confidence: 0,
      reason: '无匹配分类'
    }
  }

  private matchKeywords(description: string): ClassificationResult {
    const desc = description.toLowerCase()
    
    // 提取商户名（去除支付方式前缀）
    const merchantName = this.extractMerchantName(description)
    
    // 优先匹配商户名
    if (merchantName) {
      for (const category of this.categories) {
        if (!category.keywords || category.keywords.length === 0) continue
        
        for (const keyword of category.keywords) {
          if (merchantName.includes(keyword.toLowerCase())) {
            return {
              categoryId: category.id,
              confidence: 0.95,
              reason: `商户名关键词匹配: ${keyword}`
            }
          }
        }
      }
    }

    // 再匹配完整描述
    for (const category of this.categories) {
      if (!category.keywords || category.keywords.length === 0) continue

      for (const keyword of category.keywords) {
        if (desc.includes(keyword.toLowerCase())) {
          return {
            categoryId: category.id,
            confidence: 0.85,
            reason: `关键词匹配: ${keyword}`
          }
        }
      }
    }

    return { categoryId: null, confidence: 0, reason: '无关键词匹配' }
  }
  
  private extractMerchantName(description: string): string | null {
    // 支付方式前缀
    const paymentPrefixes = [
      '财付通-',
      '支付宝-',
      '微信支付-',
      '美团支付-',
      '抖音支付-',
      '银联-',
      '云闪付-'
    ]
    
    for (const prefix of paymentPrefixes) {
      if (description.startsWith(prefix)) {
        return description.substring(prefix.length).toLowerCase().trim()
      }
    }
    
    return null
  }

  private matchMerchant(merchantName: string): ClassificationResult {
    const merchant = merchantName.toLowerCase()

    // 扩展商户分类映射
    const merchantCategoryMap: Record<string, string[]> = {
      '餐饮美食': ['美团', '饿了么', '肯德基', '麦当劳', '星巴克', '必胜客', '海底捞', '喜茶', '奈雪', '瑞幸', '蜜雪冰城', '一点点', 'coco', '书亦烧仙草', '益禾堂'],
      '购物消费': ['淘宝', '天猫', '京东', '拼多多', '唯品会', '苏宁', '盒马', '美团买菜', '叮咚买菜', '每日优鲜', '永辉', '沃尔玛', '大润发', '华润万家', '屈臣氏', '名创优品', '优衣库', 'hm', 'zara', '无印良品'],
      '交通出行': ['滴滴', '高德', '神州', '曹操', '哈啰', '嘀嗒', '花小猪', '美团打车', '首汽约车', '中石化', '中石油', '壳牌', 'bp'],
      '娱乐休闲': ['爱奇艺', '腾讯视频', '优酷', '网易云音乐', 'qq音乐', 'spotify', 'steam', 'xbox', 'playstation', 'switch', 'apple music', 'netflix', 'youtube'],
      '生活服务': ['中国移动', '中国联通', '中国电信', '国家电网', '自来水', '燃气', '物业'],
      '医疗健康': ['医院', '药店', '体检', '诊所', '康美', '大参林', '益丰', '老百姓'],
    }

    for (const [categoryName, merchants] of Object.entries(merchantCategoryMap)) {
      for (const m of merchants) {
        if (merchant.includes(m.toLowerCase())) {
          const category = this.categories.find(c => c.name.includes(categoryName))
          if (category) {
            return {
              categoryId: category.id,
              confidence: 0.9,
              reason: `商户匹配: ${m}`
            }
          }
        }
      }
    }

    return { categoryId: null, confidence: 0, reason: '无商户匹配' }
  }

  private matchCombined(description: string, merchantName?: string | null): ClassificationResult {
    const text = `${description} ${merchantName || ''}`.toLowerCase()

    const combinedRules: Array<{ pattern: RegExp; categoryName: string; confidence: number }> = [
      // 电商购物
      { pattern: /支付宝.*淘宝|淘宝.*支付宝|天猫|京东|拼多多|唯品会/, categoryName: '购物消费', confidence: 0.85 },
      { pattern: /美团.*外卖|饿了么|外卖/, categoryName: '餐饮美食', confidence: 0.85 },
      { pattern: /盒马|美团买菜|叮咚买菜|每日优鲜/, categoryName: '购物消费', confidence: 0.85 },
      
      // 交通出行
      { pattern: /高德.*打车|滴滴|打车|曹操|神州/, categoryName: '交通出行', confidence: 0.85 },
      { pattern: /加油|中石化|中石油|壳牌/, categoryName: '交通出行', confidence: 0.85 },
      { pattern: /地铁|公交|高铁|火车|机票/, categoryName: '交通出行', confidence: 0.85 },
      
      // 娱乐休闲
      { pattern: /apple.*music|spotify|netflix|youtube/, categoryName: '娱乐休闲', confidence: 0.8 },
      { pattern: /电影|游戏|ktv|健身|演唱会/, categoryName: '娱乐休闲', confidence: 0.8 },
      
      // 医疗健康
      { pattern: /医院|药店|体检|诊所/, categoryName: '医疗健康', confidence: 0.85 },
      
      // 生活服务
      { pattern: /中国移动|中国联通|中国电信|话费|流量/, categoryName: '生活服务', confidence: 0.85 },
      { pattern: /电费|水费|燃气费|物业费/, categoryName: '生活服务', confidence: 0.85 },
      
      // 金融理财
      { pattern: /还款|贷款|利息|手续费|年费/, categoryName: '金融理财', confidence: 0.8 },
    ]

    for (const rule of combinedRules) {
      if (rule.pattern.test(text)) {
        const category = this.categories.find(c => c.name.includes(rule.categoryName))
        if (category) {
          return {
            categoryId: category.id,
            confidence: rule.confidence,
            reason: `组合规则匹配`
          }
        }
      }
    }

    return { categoryId: null, confidence: 0, reason: '无组合匹配' }
  }

  private smartInference(item: BillItemForClassify): ClassificationResult {
    const desc = item.description.toLowerCase()
    const merchant = (item.merchantName || '').toLowerCase()
    
    // 基于金额和描述特征的智能推断
    const amount = Math.abs(item.amount)
    
    // 小额支付（< 50元）可能是餐饮或交通
    if (amount < 50) {
      if (desc.includes('餐') || desc.includes('饭') || desc.includes('面') || desc.includes('饮')) {
        const category = this.categories.find(c => c.name.includes('餐饮'))
        if (category) {
          return { categoryId: category.id, confidence: 0.65, reason: '智能推断: 小额餐饮消费' }
        }
      }
      
      if (desc.includes('车') || desc.includes('行') || merchant.includes('高德') || merchant.includes('滴滴')) {
        const category = this.categories.find(c => c.name.includes('交通'))
        if (category) {
          return { categoryId: category.id, confidence: 0.65, reason: '智能推断: 小额交通消费' }
        }
      }
    }
    
    // 中等金额（50-500元）可能是购物或餐饮
    if (amount >= 50 && amount < 500) {
      if (desc.includes('超市') || desc.includes('市场') || desc.includes('商店') || merchant.includes('美团') || merchant.includes('盒马')) {
        const category = this.categories.find(c => c.name.includes('购物'))
        if (category) {
          return { categoryId: category.id, confidence: 0.6, reason: '智能推断: 中等金额购物' }
        }
      }
    }
    
    // 大额支付（> 500元）可能是购物或医疗
    if (amount >= 500) {
      if (desc.includes('医院') || desc.includes('药') || desc.includes('体检')) {
        const category = this.categories.find(c => c.name.includes('医疗'))
        if (category) {
          return { categoryId: category.id, confidence: 0.7, reason: '智能推断: 大额医疗支出' }
        }
      }
      
      // 默认大额支出归入购物
      const category = this.categories.find(c => c.name.includes('购物'))
      if (category) {
        return { categoryId: category.id, confidence: 0.55, reason: '智能推断: 大额消费' }
      }
    }
    
    return { categoryId: null, confidence: 0, reason: '无法智能推断' }
  }

  async batchClassify(items: BillItemForClassify[]): Promise<ClassificationResult[]> {
    return Promise.all(items.map(item => this.classify(item)))
  }
}

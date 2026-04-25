# 账单分析系统 - 架构设计文档

## 1. 系统概述

基于Web的招商银行信用卡账单分析系统，支持从QQ邮箱自动拉取电子账单邮件，进行智能分类和分析。

## 2. 技术栈选择

### 前端
- **框架**: Next.js 14 (App Router)
- **UI库**: shadcn/ui + Tailwind CSS
- **图表**: Recharts / ECharts
- **状态管理**: Zustand
- **表单**: React Hook Form + Zod
- **动画**: Framer Motion

### 后端
- **运行时**: Node.js 20+
- **框架**: Next.js API Routes
- **数据库**: PostgreSQL + Prisma ORM
- **缓存**: Redis (可选)
- **邮件**: IMAPlib (Node.js imap库)

### 安全
- **加密**: bcrypt (密码哈希)
- **凭证存储**: AES-256加密
- **认证**: NextAuth.js (可选)

## 3. 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                     Frontend Layer                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │ Dashboard│  │  Import  │  │ Analysis │  │ Settings│ │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│                      API Layer                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │  /email  │  │  /bills  │  │ /analyze │  │  /user  │ │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│                   Service Layer                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │  Email   │  │  Parser  │  │Classifier│  │ Analyzer│ │
│  │ Service  │  │ Service  │  │ Service  │  │ Service │ │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│                    Data Layer                            │
│  ┌──────────────────┐      ┌──────────────────┐        │
│  │   PostgreSQL     │      │   Redis Cache    │        │
│  │   (Prisma ORM)   │      │   (Optional)     │        │
│  └──────────────────┘      └──────────────────┘        │
└─────────────────────────────────────────────────────────┘
```

## 4. 数据模型设计

### Prisma Schema

```prisma
// 用户配置
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  emailConfig   EmailConfig?
  bills         Bill[]
  categories    Category[]
}

// 邮箱配置（加密存储）
model EmailConfig {
  id              String   @id @default(cuid())
  userId          String   @unique
  user            User     @relation(fields: [userId], references: [id])
  
  // 加密存储的凭证
  emailAccount    String   // QQ邮箱账号
  encryptedPassword String // AES加密的密码
  imapServer      String   @default("imap.qq.com")
  imapPort        Int      @default(993)
  folderName      String   @default("招商银行") // 邮箱文件夹名
  
  lastSyncAt      DateTime?
  syncEnabled     Boolean  @default(true)
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

// 账单主表
model Bill {
  id              String   @id @default(cuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])
  
  // 邮件信息
  emailMessageId  String   @unique // 邮件唯一标识
  emailSubject    String
  emailDate       DateTime // 邮件接收日期
  
  // 账单信息
  billDate        DateTime // 账单日期
  billPeriod      String   // 账单周期，如 "2024-01"
  cardNumber      String   // 卡号后四位
  cardType        String   // 卡类型
  
  // 金额信息
  totalAmount     Decimal  @db.Decimal(10, 2) // 消费总额
  paymentDueDate  DateTime? // 还款日
  minPayment      Decimal?  @db.Decimal(10, 2) // 最低还款额
  
  // 解析状态
  parseStatus     ParseStatus @default(PENDING)
  parseError      String?
  
  items           BillItem[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  @@index([userId, billDate])
  @@index([billPeriod])
}

enum ParseStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}

// 账单明细
model BillItem {
  id              String   @id @default(cuid())
  billId          String
  bill            Bill     @relation(fields: [billId], references: [id])
  
  // 交易信息
  transactionDate DateTime // 交易日期
  description     String   // 交易描述
  amount          Decimal  @db.Decimal(10, 2) // 交易金额
  transactionType String   // 交易类型：消费/退款/取现
  
  // 分类信息
  categoryId      String?
  category        Category? @relation(fields: [categoryId], references: [id])
  
  // 附加信息
  merchantName    String?  // 商户名称
  merchantType    String?  // 商户类型
  location        String?  // 交易地点
  
  // 分类置信度
  confidence      Decimal? @db.Decimal(3, 2) // AI分类置信度
  
  createdAt       DateTime @default(now())
  
  @@index([billId, transactionDate])
  @@index([categoryId])
}

// 分类定义
model Category {
  id              String   @id @default(cuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])
  
  name            String   // 分类名称
  icon            String?  // 图标
  color           String?  // 颜色
  keywords        String[] // 关键词列表
  priority        Int      @default(0) // 优先级
  
  items           BillItem[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  @@unique([userId, name])
}

// 分析报告
model AnalysisReport {
  id              String   @id @default(cuid())
  userId          String
  
  reportDate      DateTime // 报告日期
  periodStart     DateTime // 分析周期开始
  periodEnd       DateTime // 分析周期结束
  
  // 汇总数据（JSON存储）
  categorySummary Json     // 分类汇总
  trendData       Json     // 趋势数据
  suggestions     Json     // 建议列表
  
  createdAt       DateTime @default(now())
  
  @@index([userId, reportDate])
}
```

## 5. API接口设计

### 5.1 邮箱配置 API

```typescript
// POST /api/email/config
// 配置邮箱账户
{
  emailAccount: string
  password: string
  imapServer?: string
  imapPort?: number
  folderName?: string
}

// GET /api/email/config
// 获取邮箱配置

// POST /api/email/sync
// 同步邮件
{
  startDate?: string
  endDate?: string
  force?: boolean
}

// GET /api/email/folders
// 获取邮箱文件夹列表

// GET /api/email/messages
// 获取邮件列表
{
  folder: string
  startDate?: string
  endDate?: string
  limit?: number
}
```

### 5.2 账单 API

```typescript
// GET /api/bills
// 获取账单列表
{
  period?: string
  startDate?: string
  endDate?: string
  status?: ParseStatus
  page?: number
  limit?: number
}

// GET /api/bills/:id
// 获取账单详情

// POST /api/bills/import
// 手动导入账单
{
  emailMessageIds: string[]
}

// GET /api/bills/:id/items
// 获取账单明细
{
  categoryId?: string
  sortBy?: 'date' | 'amount'
  order?: 'asc' | 'desc'
}

// PUT /api/bills/items/:id
// 更新账单明细（修改分类）
{
  categoryId: string
}
```

### 5.3 分类 API

```typescript
// GET /api/categories
// 获取分类列表

// POST /api/categories
// 创建分类
{
  name: string
  icon?: string
  color?: string
  keywords?: string[]
}

// PUT /api/categories/:id
// 更新分类

// DELETE /api/categories/:id
// 删除分类
```

### 5.4 分析 API

```typescript
// POST /api/analyze
// 生成分析报告
{
  periodStart: string
  periodEnd: string
  includeSuggestions?: boolean
}

// GET /api/analyze/reports
// 获取历史报告列表

// GET /api/analyze/reports/:id
// 获取报告详情

// GET /api/analyze/summary
// 获取分类汇总
{
  period?: string
  groupBy?: 'category' | 'month' | 'week'
}
```

## 6. 前端组件结构

```
src/
├── app/
│   ├── layout.tsx                 # 根布局
│   ├── page.tsx                   # 首页（Dashboard）
│   ├── import/
│   │   └── page.tsx               # 导入页面
│   ├── bills/
│   │   ├── page.tsx               # 账单列表
│   │   └── [id]/
│   │       └── page.tsx           # 账单详情
│   ├── analyze/
│   │   └── page.tsx               # 分析报告
│   ├── settings/
│   │   └── page.tsx               # 设置页面
│   └── api/
│       ├── email/
│       │   ├── config/route.ts
│       │   ├── sync/route.ts
│       │   └── messages/route.ts
│       ├── bills/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── categories/route.ts
│       └── analyze/route.ts
│
├── components/
│   ├── ui/                        # shadcn/ui 组件
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── table.tsx
│   │   └── ...
│   ├── layout/
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   └── Footer.tsx
│   ├── dashboard/
│   │   ├── SummaryCards.tsx       # 汇总卡片
│   │   ├── SpendingChart.tsx      # 支出图表
│   │   ├── CategoryPieChart.tsx   # 分类饼图
│   │   └── RecentBills.tsx        # 最近账单
│   ├── import/
│   │   ├── EmailConfigForm.tsx    # 邮箱配置表单
│   │   ├── EmailList.tsx          # 邮件列表
│   │   ├── DateRangePicker.tsx    # 日期范围选择
│   │   └── ImportProgress.tsx     # 导入进度
│   ├── bills/
│   │   ├── BillCard.tsx           # 账单卡片
│   │   ├── BillTable.tsx          # 账单表格
│   │   ├── BillItemRow.tsx        # 账单明细行
│   │   └── CategorySelector.tsx   # 分类选择器
│   ├── analyze/
│   │   ├── ReportHeader.tsx       # 报告头部
│   │   ├── CategoryBreakdown.tsx  # 分类明细
│   │   ├── TrendChart.tsx         # 趋势图表
│   │   ├── Suggestions.tsx        # 建议列表
│   │   └── ExportButton.tsx       # 导出按钮
│   └── settings/
│       ├── ProfileForm.tsx
│       ├── EmailSettings.tsx
│       └── CategoryManager.tsx
│
├── lib/
│   ├── email/
│   │   ├── imap-client.ts         # IMAP客户端
│   │   ├── email-parser.ts        # 邮件解析器
│   │   └── bill-extractor.ts      # 账单提取器
│   ├── parser/
│   │   ├── cmb-parser.ts          # 招商银行账单解析
│   │   └── pdf-parser.ts          # PDF解析
│   ├── classifier/
│   │   ├── category-classifier.ts # 分类器
│   │   ├── keyword-matcher.ts     # 关键词匹配
│   │   └── ml-classifier.ts       # 机器学习分类（可选）
│   ├── analyzer/
│   │   ├── report-generator.ts    # 报告生成器
│   │   ├── trend-analyzer.ts      # 趋势分析
│   │   └── suggestion-engine.ts   # 建议引擎
│   ├── crypto/
│   │   └── encryption.ts          # 加密工具
│   └── db/
│       └── prisma.ts              # Prisma客户端
│
├── hooks/
│   ├── useEmailSync.ts
│   ├── useBills.ts
│   ├── useCategories.ts
│   └── useAnalysis.ts
│
├── store/
│   └── useStore.ts                # Zustand store
│
└── types/
    ├── email.ts
    ├── bill.ts
    ├── category.ts
    └── analysis.ts
```

## 7. 关键技术实现方案

### 7.1 邮件拉取 (IMAP)

```typescript
// lib/email/imap-client.ts
import Imap from 'node-imap'
import { simpleParser } from 'mailparser'

export class EmailClient {
  private config: EmailConfig
  
  async connect() {
    const imap = new Imap({
      user: this.config.emailAccount,
      password: decrypt(this.config.encryptedPassword),
      host: this.config.imapServer,
      port: this.config.imapPort,
      tls: true,
      tlsOptions: { rejectUnauthorized: false }
    })
    
    return new Promise((resolve, reject) => {
      imap.once('ready', () => resolve(imap))
      imap.once('error', reject)
      imap.connect()
    })
  }
  
  async fetchMessages(folder: string, criteria: SearchCriteria) {
    const imap = await this.connect()
    
    return new Promise((resolve, reject) => {
      imap.openBox(folder, false, (err, box) => {
        if (err) reject(err)
        
        imap.search([
          ['SINCE', criteria.startDate],
          ['BEFORE', criteria.endDate],
          ['FROM', '招商银行']
        ], (err, uids) => {
          if (err) reject(err)
          
          const fetch = imap.fetch(uids, {
            bodies: ['HEADER', 'TEXT', ''],
            struct: true
          })
          
          const messages: EmailMessage[] = []
          
          fetch.on('message', (msg, seqno) => {
            msg.on('body', async (stream, info) => {
              const parsed = await simpleParser(stream)
              messages.push(parsed)
            })
          })
          
          fetch.once('end', () => {
            imap.end()
            resolve(messages)
          })
        })
      })
    })
  }
}
```

### 7.2 账单解析 (招商银行)

```typescript
// lib/parser/cmb-parser.ts
export class CMBBillParser {
  
  parse(emailContent: string): ParsedBill {
    // 招商银行账单邮件格式解析
    const bill: ParsedBill = {
      cardNumber: this.extractCardNumber(emailContent),
      billPeriod: this.extractBillPeriod(emailContent),
      totalAmount: this.extractTotalAmount(emailContent),
      paymentDueDate: this.extractDueDate(emailContent),
      items: this.extractItems(emailContent)
    }
    
    return bill
  }
  
  private extractItems(content: string): BillItem[] {
    const items: BillItem[] = []
    
    // 匹配交易记录行
    // 格式示例：01/15  支付宝-淘宝购物  128.00
    const itemRegex = /(\d{2}\/\d{2})\s+(.+?)\s+([\d,]+\.?\d*)/g
    let match
    
    while ((match = itemRegex.exec(content)) !== null) {
      items.push({
        transactionDate: this.parseDate(match[1]),
        description: match[2].trim(),
        amount: parseFloat(match[3].replace(',', '')),
        transactionType: this.detectType(match[2])
      })
    }
    
    return items
  }
  
  private detectType(description: string): string {
    if (description.includes('退款')) return 'REFUND'
    if (description.includes('取现')) return 'CASH'
    return 'PURCHASE'
  }
}
```

### 7.3 智能分类

```typescript
// lib/classifier/category-classifier.ts
export class CategoryClassifier {
  private categories: Category[]
  
  async classify(item: BillItem): Promise<ClassificationResult> {
    // 1. 关键词匹配
    const keywordMatch = this.matchKeywords(item.description)
    if (keywordMatch.confidence > 0.8) {
      return keywordMatch
    }
    
    // 2. 商户类型识别
    const merchantMatch = this.matchMerchant(item.merchantName)
    if (merchantMatch.confidence > 0.7) {
      return merchantMatch
    }
    
    // 3. 规则匹配
    const ruleMatch = this.matchRules(item)
    if (ruleMatch.confidence > 0.6) {
      return ruleMatch
    }
    
    // 4. 默认分类
    return {
      categoryId: 'other',
      confidence: 0.5,
      reason: '未匹配到明确分类'
    }
  }
  
  private matchKeywords(description: string): ClassificationResult {
    const desc = description.toLowerCase()
    
    for (const category of this.categories) {
      for (const keyword of category.keywords) {
        if (desc.includes(keyword.toLowerCase())) {
          return {
            categoryId: category.id,
            confidence: 0.9,
            reason: `关键词匹配: ${keyword}`
          }
        }
      }
    }
    
    return { categoryId: null, confidence: 0, reason: '无关键词匹配' }
  }
}
```

### 7.4 分析报告生成

```typescript
// lib/analyzer/report-generator.ts
export class ReportGenerator {
  
  async generate(params: AnalyzeParams): Promise<AnalysisReport> {
    // 1. 获取账单数据
    const bills = await this.fetchBills(params)
    
    // 2. 分类汇总
    const categorySummary = this.summarizeByCategory(bills)
    
    // 3. 趋势分析
    const trendData = this.analyzeTrend(bills)
    
    // 4. 生成建议
    const suggestions = this.generateSuggestions(categorySummary, trendData)
    
    return {
      reportDate: new Date(),
      periodStart: params.startDate,
      periodEnd: params.endDate,
      categorySummary,
      trendData,
      suggestions
    }
  }
  
  private generateSuggestions(summary, trend): Suggestion[] {
    const suggestions: Suggestion[] = []
    
    // 检查异常支出
    const avgSpending = trend.averageMonthly
    const currentSpending = summary.totalAmount
    
    if (currentSpending > avgSpending * 1.3) {
      suggestions.push({
        type: 'warning',
        title: '支出异常',
        content: `本月支出${currentSpending}元，较月均${avgSpending}元高出${((currentSpending / avgSpending - 1) * 100).toFixed(1)}%`,
        priority: 'high'
      })
    }
    
    // 分类建议
    const topCategory = summary.categories[0]
    if (topCategory.percentage > 40) {
      suggestions.push({
        type: 'info',
        title: '消费集中',
        content: `${topCategory.name}支出占比${topCategory.percentage.toFixed(1)}%，建议适当分散消费`,
        priority: 'medium'
      })
    }
    
    return suggestions
  }
}
```

### 7.5 凭证加密

```typescript
// lib/crypto/encryption.ts
import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const KEY = process.env.ENCRYPTION_KEY // 32字节密钥

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv)
  
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const authTag = cipher.getAuthTag()
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

export function decrypt(encrypted: string): string {
  const [ivHex, authTagHex, data] = encrypted.split(':')
  
  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv)
  decipher.setAuthTag(authTag)
  
  let decrypted = decipher.update(data, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  
  return decrypted
}
```

## 8. 默认分类配置

```typescript
// lib/constants/default-categories.ts
export const DEFAULT_CATEGORIES = [
  {
    name: '餐饮美食',
    icon: '🍽️',
    color: '#FF6B6B',
    keywords: ['餐厅', '外卖', '美团', '饿了么', '肯德基', '麦当劳', '星巴克', '奶茶', '火锅']
  },
  {
    name: '交通出行',
    icon: '🚗',
    color: '#4ECDC4',
    keywords: ['滴滴', '打车', '加油', '停车', '高速', '地铁', '公交', '火车', '机票']
  },
  {
    name: '购物消费',
    icon: '🛍️',
    color: '#45B7D1',
    keywords: ['淘宝', '天猫', '京东', '拼多多', '超市', '商场', '便利店']
  },
  {
    name: '娱乐休闲',
    icon: '🎮',
    color: '#FFA07A',
    keywords: ['电影', '游戏', 'KTV', '健身', '旅游', '门票', '演唱会']
  },
  {
    name: '生活服务',
    icon: '🏠',
    color: '#98D8C8',
    keywords: ['水电', '燃气', '物业', '通讯', '宽带', '维修', '家政']
  },
  {
    name: '医疗健康',
    icon: '🏥',
    color: '#F7DC6F',
    keywords: ['医院', '药店', '体检', '保险', '挂号']
  },
  {
    name: '教育学习',
    icon: '📚',
    color: '#BB8FCE',
    keywords: ['培训', '课程', '书籍', '考试', '学费']
  },
  {
    name: '其他支出',
    icon: '📦',
    color: '#95A5A6',
    keywords: []
  }
]
```

## 9. 安全考虑

### 9.1 凭证存储
- 邮箱密码使用 AES-256-GCM 加密
- 加密密钥从环境变量读取，不提交到代码库
- 数据库字段级别加密

### 9.2 API安全
- 所有API需要认证（可选）
- 敏感操作需要二次验证
- 速率限制防止暴力破解

### 9.3 数据安全
- 定期备份账单数据
- 支持数据导出和删除
- 遵循数据最小化原则

## 10. 部署架构

```
┌─────────────────────────────────────┐
│         Vercel / Railway             │
│  ┌──────────────┐  ┌──────────────┐ │
│  │  Next.js App │  │  PostgreSQL  │ │
│  │  (Frontend + │  │  (Supabase)  │ │
│  │   Backend)   │  │              │ │
│  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────┘
```

**推荐部署方案：**
- **前端+后端**: Vercel (免费额度充足)
- **数据库**: Supabase (PostgreSQL + 自动备份)
- **缓存**: Vercel KV (可选)

## 11. 开发路线图

### Phase 1: 基础架构 (Week 1-2)
- [ ] 项目初始化和依赖安装
- [ ] 数据库设计和Prisma配置
- [ ] 基础UI组件和布局
- [ ] 环境变量和加密配置

### Phase 2: 邮件集成 (Week 3)
- [ ] IMAP客户端实现
- [ ] 邮件拉取和解析
- [ ] 招商银行账单解析器
- [ ] 邮箱配置页面

### Phase 3: 账单管理 (Week 4)
- [ ] 账单导入流程
- [ ] 账单列表和详情页
- [ ] 分类系统实现
- [ ] 手动分类调整

### Phase 4: 分析报告 (Week 5)
- [ ] 数据统计和汇总
- [ ] 图表可视化
- [ ] 趋势分析
- [ ] 建议生成引擎

### Phase 5: 优化和部署 (Week 6)
- [ ] 性能优化
- [ ] 错误处理完善
- [ ] 用户文档
- [ ] 部署上线

## 12. 环境变量配置

```env
# 数据库
DATABASE_URL="postgresql://..."

# 加密密钥（32字节）
ENCRYPTION_KEY="your-32-byte-encryption-key-here"

# NextAuth（可选）
NEXTAUTH_SECRET="your-nextauth-secret"
NEXTAUTH_URL="http://localhost:3000"

# 应用配置
NEXT_PUBLIC_APP_NAME="账单分析系统"
```

---

**设计完成！** 这是一个完整的、生产级的账单分析系统架构设计。

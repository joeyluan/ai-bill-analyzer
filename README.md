# 账单分析系统

基于Next.js的招商银行信用卡账单分析系统，支持从QQ邮箱自动拉取电子账单邮件，进行智能分类和分析。

## 功能特性

- ✅ 专业美观的UI界面
- ✅ QQ邮箱IMAP集成，自动拉取招商银行账单
- ✅ 智能账单解析和分类
- ✅ 时间周期筛选
- ✅ 数据可视化图表
- ✅ 消费分析和建议
- ✅ 邮箱凭证加密存储

## 技术栈

- **前端**: Next.js 14, React, TypeScript, Tailwind CSS
- **后端**: Next.js API Routes
- **数据库**: PostgreSQL + Prisma ORM
- **邮件**: IMAP协议
- **图表**: Recharts
- **加密**: AES-256-GCM

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制环境变量模板：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# 数据库连接
DATABASE_URL="postgresql://user:password@localhost:5432/bill_analysis"

# 加密密钥（必须是32个字符）
ENCRYPTION_KEY="your-32-character-encryption-key"
```

### 3. 初始化数据库

```bash
# 生成Prisma客户端
npx prisma generate

# 运行数据库迁移
npx prisma migrate dev --name init
```

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 使用指南

### 1. 配置邮箱

1. 进入"设置"页面
2. 输入QQ邮箱账号
3. 输入邮箱授权码（不是QQ密码）
   - 如何获取：QQ邮箱 → 设置 → 账户 → 开启IMAP服务 → 生成授权码
4. 配置IMAP服务器（默认：imap.qq.com:993）
5. 设置账单文件夹名称（默认：招商银行）
6. 点击"测试连接"验证配置
7. 点击"保存配置"

### 2. 导入账单

1. 进入"导入"页面
2. 选择时间周期（可选，默认最近3个月）
3. 点击"开始同步"
4. 等待系统拉取和解析账单

### 3. 查看分析

1. 进入"分析"页面
2. 查看消费趋势图表
3. 查看分类占比
4. 阅读消费建议

## 项目结构

```
bill/
├── app/                    # Next.js App Router
│   ├── api/               # API路由
│   ├── import/            # 导入页面
│   ├── bills/             # 账单页面
│   ├── analyze/           # 分析页面
│   └── settings/          # 设置页面
├── lib/                   # 核心库
│   ├── email/            # 邮件处理
│   ├── parser/           # 账单解析
│   ├── classifier/       # 智能分类
│   ├── analyzer/         # 数据分析
│   └── crypto/           # 加密工具
├── prisma/               # 数据库模型
└── docs/                 # 文档
```

## 核心功能

### 邮件拉取

使用IMAP协议连接QQ邮箱，从指定文件夹拉取招商银行账单邮件。

### 账单解析

解析招商银行信用卡电子账单，提取：
- 卡号后四位
- 账单周期
- 消费总额
- 还款日
- 交易明细（日期、描述、金额）

### 智能分类

基于关键词和商户信息自动分类：
- 餐饮美食
- 交通出行
- 购物消费
- 娱乐休闲
- 生活服务
- 医疗健康
- 教育学习
- 金融理财
- 其他支出

### 数据分析

生成分析报告：
- 分类汇总统计
- 消费趋势分析
- 异常支出检测
- 个性化建议

## 安全说明

- 邮箱密码使用AES-256-GCM加密存储
- 加密密钥从环境变量读取，不提交到代码库
- 所有API接口需要认证（可选）
- 敏感操作有二次验证

## 开发

### 数据库操作

```bash
# 查看数据库
npx prisma studio

# 创建迁移
npx prisma migrate dev --name migration_name

# 重置数据库
npx prisma migrate reset
```

### 代码规范

```bash
# 代码检查
npm run lint

# 代码格式化
npm run format
```

## 部署

### Vercel（推荐）

1. 推送代码到GitHub
2. 在Vercel导入项目
3. 配置环境变量
4. 部署

### 数据库

推荐使用Supabase（免费PostgreSQL）：
1. 创建Supabase项目
2. 获取DATABASE_URL
3. 配置到环境变量

## 许可证

MIT

## 支持

如有问题，请提交Issue或联系开发者。

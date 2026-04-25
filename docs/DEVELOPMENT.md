# 开发指南

## 项目状态

✅ **已完成**
- 系统架构设计
- 数据模型设计
- 核心功能实现（邮件拉取、账单解析、智能分类、分析报告）
- 基础UI界面（主页、设置页、导入页）
- API路由实现（邮箱配置、测试、同步、账单列表、分析报告）

🚧 **待完成**
- 数据库初始化
- UI页面完善（账单列表页、分析报告页）
- 测试和调试

## 快速开始

### 1. 环境准备

确保已安装：
- Node.js 20+
- PostgreSQL 数据库

### 2. 安装依赖

```bash
cd /Users/joey/opencode/everything-claude-code/bill
npm install
```

### 3. 配置环境变量

创建 `.env` 文件：

```env
# 数据库连接
DATABASE_URL="postgresql://user:password@localhost:5432/bill_analysis"

# 加密密钥（必须是32个字符）
ENCRYPTION_KEY="your-32-character-encryption-key"

# 应用配置
NEXT_PUBLIC_APP_NAME="账单分析系统"
```

**生成加密密钥：**

```javascript
// 在Node.js中运行
const crypto = require('crypto')
console.log(crypto.randomBytes(16).toString('hex'))
```

### 4. 初始化数据库

```bash
# 生成Prisma客户端
npx prisma generate

# 创建数据库迁移
npx prisma migrate dev --name init

# 查看数据库（可选）
npx prisma studio
```

### 5. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 数据库设置

### 方案1: 本地PostgreSQL

1. 安装PostgreSQL
2. 创建数据库：
   ```sql
   CREATE DATABASE bill_analysis;
   ```
3. 配置连接字符串：
   ```
   DATABASE_URL="postgresql://postgres:password@localhost:5432/bill_analysis"
   ```

### 方案2: Supabase（推荐）

1. 访问 https://supabase.com
2. 创建新项目
3. 获取数据库连接字符串
4. 配置到 `.env`

## 开发流程

### 添加新功能

1. **设计数据模型**（如需要）
   - 编辑 `prisma/schema.prisma`
   - 运行 `npx prisma migrate dev --name feature_name`

2. **实现后端逻辑**
   - 在 `lib/` 下创建模块
   - 在 `app/api/` 下创建API路由

3. **实现前端界面**
   - 在 `app/` 下创建页面
   - 在 `components/` 下创建组件

### 代码规范

- 使用TypeScript
- 遵循ESLint规则
- 组件使用函数式组件
- 使用Zod进行数据验证
- 错误处理要完善

## 测试

### 手动测试

1. 启动开发服务器
2. 访问设置页面，配置邮箱
3. 测试连接
4. 导入账单
5. 查看分析报告

### API测试

使用curl或Postman测试API：

```bash
# 测试邮箱配置
curl -X POST http://localhost:3000/api/email/config \
  -H "Content-Type: application/json" \
  -d '{"emailAccount":"test@qq.com","password":"authcode"}'

# 测试连接
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{"emailAccount":"test@qq.com","password":"authcode"}'

# 同步邮件
curl -X POST http://localhost:3000/api/email/sync

# 获取账单
curl http://localhost:3000/api/bills

# 生成分析
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"startDate":"2024-01-01","endDate":"2024-12-31"}'
```

## 调试

### 查看日志

开发模式下，Prisma会输出SQL查询日志。

### Prisma Studio

```bash
npx prisma studio
```

可视化查看和编辑数据库数据。

### 常见问题

**1. 数据库连接失败**
- 检查DATABASE_URL配置
- 确认PostgreSQL服务运行中
- 检查网络连接

**2. 加密密钥错误**
- 确保ENCRYPTION_KEY是32个字符
- 重新生成密钥

**3. 邮箱连接失败**
- 检查邮箱账号和授权码
- 确认IMAP服务已开启
- 检查IMAP服务器和端口

**4. 账单解析失败**
- 检查邮件格式
- 查看parseError字段
- 可能需要调整解析器

## 部署

### Vercel部署

1. 推送代码到GitHub
2. 在Vercel导入项目
3. 配置环境变量：
   - DATABASE_URL
   - ENCRYPTION_KEY
4. 部署

### 环境变量配置

在Vercel项目设置中添加：
- `DATABASE_URL`: Supabase数据库连接字符串
- `ENCRYPTION_KEY`: 32字符加密密钥

## 性能优化

### 数据库优化

- 添加索引（已在schema中定义）
- 使用分页查询
- 避免N+1查询

### API优化

- 使用缓存（可选Redis）
- 批量操作
- 异步处理

### 前端优化

- 代码分割（Next.js自动）
- 图片优化
- 懒加载组件

## 安全考虑

### 已实现
- ✅ 邮箱密码加密存储
- ✅ 环境变量管理敏感信息
- ✅ SQL注入防护（Prisma）
- ✅ 输入验证（Zod）

### 待实现
- ⬜ 用户认证
- ⬜ API速率限制
- ⬜ CSRF保护
- ⬜ HTTPS强制

## 扩展功能

### 短期扩展
- PDF附件解析
- 多银行卡支持
- 数据导出
- 预算管理

### 长期扩展
- 机器学习分类
- 消费预测
- 多用户支持
- 移动端适配

## 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交代码
4. 创建Pull Request

## 许可证

MIT

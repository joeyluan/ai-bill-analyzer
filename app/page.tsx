import Link from 'next/link'
import { 
  Mail, 
  FileText, 
  BarChart3, 
  Settings,
  TrendingDown,
  TrendingUp,
  Wallet,
  Calendar
} from 'lucide-react'

export default function HomePage() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">欢迎回来</h2>
        <p className="text-slate-600 mt-1">查看您的账单分析概览</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Wallet className="h-6 w-6 text-blue-600" />
            </div>
            <TrendingDown className="h-5 w-5 text-red-500" />
          </div>
          <p className="text-sm text-slate-600">本月支出</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">¥0.00</p>
          <p className="text-xs text-slate-500 mt-2">暂无数据</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-green-100 rounded-lg">
              <FileText className="h-6 w-6 text-green-600" />
            </div>
            <TrendingUp className="h-5 w-5 text-green-500" />
          </div>
          <p className="text-sm text-slate-600">账单数量</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">0</p>
          <p className="text-xs text-slate-500 mt-2">已导入账单</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-purple-100 rounded-lg">
              <BarChart3 className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <p className="text-sm text-slate-600">消费笔数</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">0</p>
          <p className="text-xs text-slate-500 mt-2">本月交易</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Calendar className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <p className="text-sm text-slate-600">最近同步</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">-</p>
          <p className="text-xs text-slate-500 mt-2">邮箱同步状态</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">快速开始</h3>
          <div className="space-y-3">
            <Link 
              href="/settings"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <div className="p-2 bg-blue-100 rounded-lg">
                <Settings className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-slate-900">配置邮箱</p>
                <p className="text-sm text-slate-600">设置QQ邮箱账户信息</p>
              </div>
            </Link>
            
            <Link 
              href="/import"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <div className="p-2 bg-green-100 rounded-lg">
                <Mail className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-slate-900">导入账单</p>
                <p className="text-sm text-slate-600">从邮箱拉取招商银行账单</p>
              </div>
            </Link>
            
            <Link 
              href="/analyze"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart3 className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="font-medium text-slate-900">查看分析</p>
                <p className="text-sm text-slate-600">查看账单分析报告</p>
              </div>
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">系统功能</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <p className="font-medium text-slate-900">自动拉取邮件</p>
                <p className="text-sm text-slate-600">支持QQ邮箱IMAP协议，自动拉取招商银行电子账单</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3">
              <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
              <div>
                <p className="font-medium text-slate-900">智能分类</p>
                <p className="text-sm text-slate-600">基于关键词和商户信息自动分类账单明细</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3">
              <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
              <div>
                <p className="font-medium text-slate-900">数据可视化</p>
                <p className="text-sm text-slate-600">图表展示消费趋势和分类占比</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3">
              <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
              <div>
                <p className="font-medium text-slate-900">消费建议</p>
                <p className="text-sm text-slate-600">基于分析结果给出个性化消费建议</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Calendar, TrendingDown, Trash2, ArrowLeft, CreditCard } from 'lucide-react'

export default function BillDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { id } = use(params)
  const [bill, setBill] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const loadBill = async () => {
      try {
        const response = await fetch(`/api/bills/${id}`)
        if (response.ok) {
          const data = await response.json()
          if (data.success) {
            setBill(data.data)
          }
        }
      } catch (error) {
        console.error('加载账单失败:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadBill()
  }, [id])

  const handleDelete = async () => {
    if (!confirm('确定要删除这个账单吗？此操作不可撤销。')) {
      return
    }
    
    setDeleting(true)
    
    try {
      const response = await fetch(`/api/bills/${id}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        alert('账单已删除')
        router.push('/bills')
      } else {
        alert('删除失败')
      }
    } catch (error) {
      alert('删除失败')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-slate-600">加载中...</div>
      </div>
    )
  }

  if (!bill) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-12 text-center">
          <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">账单不存在</h3>
          <button
            onClick={() => router.push('/bills')}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            返回列表
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => router.push('/bills')}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          返回账单列表
        </button>
      </div>

      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {bill.cardType?.replace('信用卡', '') || '账单'} {bill.billPeriod} 账单详情
            </h2>
            <p className="text-slate-600 mt-1">
              {bill.cardType} | 尾号: {bill.cardNumber}
            </p>
          </div>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? '删除中...' : '删除账单'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <p className="text-sm text-slate-600">账单金额</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            ¥{bill.totalAmount?.toFixed(2) || '0.00'}
          </p>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <p className="text-sm text-slate-600">交易笔数</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {bill.items?.length || 0}
          </p>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <p className="text-sm text-slate-600">账单日期</p>
          <p className="text-lg font-bold text-slate-900 mt-1">
            {new Date(bill.billDate).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">账单信息</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-slate-600">邮件主题</p>
            <p className="text-slate-900 mt-1">{bill.emailSubject}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">邮件日期</p>
            <p className="text-slate-900 mt-1">
              {new Date(bill.emailDate).toLocaleString()}
            </p>
          </div>
          {bill.paymentDueDate && (
            <div>
              <p className="text-sm text-slate-600">还款日</p>
              <p className="text-slate-900 mt-1">
                {new Date(bill.paymentDueDate).toLocaleDateString()}
              </p>
            </div>
          )}
          {bill.minPayment && (
            <div>
              <p className="text-sm text-slate-600">最低还款额</p>
              <p className="text-slate-900 mt-1">
                ¥{bill.minPayment.toFixed(2)}
              </p>
            </div>
          )}
        </div>
      </div>

      {bill.items && bill.items.length > 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            消费明细 ({bill.items.length} 笔)
          </h3>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">日期</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">描述</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">金额</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">类型</th>
                </tr>
              </thead>
              <tbody>
                {bill.items.map((item: any, index: number) => (
                  <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {new Date(item.transactionDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {item.description}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-slate-900">
                      ¥{item.amount.toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs ${
                        item.transactionType === 'PURCHASE' ? 'bg-blue-100 text-blue-800' :
                        item.transactionType === 'REFUND' ? 'bg-green-100 text-green-800' :
                        item.transactionType === 'CASH' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-100 text-slate-800'
                      }`}>
                        {item.transactionType === 'PURCHASE' ? '消费' :
                         item.transactionType === 'REFUND' ? '退款' :
                         item.transactionType === 'CASH' ? '取现' : '其他'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-12 text-center">
          <CreditCard className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">暂无消费明细</h3>
          <p className="text-slate-600">
            该账单未解析出消费明细，可能是因为邮件格式不支持
          </p>
        </div>
      )}
    </main>
  )
}

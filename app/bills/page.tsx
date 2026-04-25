'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Calendar, Eye, Trash2, CreditCard } from 'lucide-react'

export default function BillsPage() {
  const router = useRouter()
  const [bills, setBills] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    loadBills()
  }, [])

  const loadBills = async () => {
    try {
      const response = await fetch('/api/bills')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setBills(data.data || [])
        }
      }
    } catch (error) {
      console.error('加载账单失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    
    if (!confirm('确定要删除这个账单吗？')) {
      return
    }
    
    setDeleting(id)
    
    try {
      const response = await fetch(`/api/bills/${id}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        setBills(bills.filter(b => b.id !== id))
      } else {
        alert('删除失败')
      }
    } catch (error) {
      alert('删除失败')
    } finally {
      setDeleting(null)
    }
  }

  const handleView = (id: string) => {
    router.push(`/bills/${id}`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-slate-600">加载中...</div>
      </div>
    )
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">账单列表</h2>
        <p className="text-slate-600 mt-1">查看已导入的所有账单</p>
      </div>

      {bills.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-12 text-center">
          <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">暂无账单</h3>
          <p className="text-slate-600 mb-4">还没有导入任何账单，请先配置邮箱并导入账单</p>
          <a
            href="/import"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            去导入
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          {bills.map((bill: any) => (
            <div 
              key={bill.id} 
              className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleView(bill.id)}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {bill.cardType?.replace('信用卡', '') || '账单'} {bill.billPeriod} 账单
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    尾号: {bill.cardNumber}
                  </p>
                </div>
                <div className="text-right mr-4">
                  <p className="text-2xl font-bold text-slate-900">
                    ¥{bill.totalAmount?.toFixed(2) || '0.00'}
                  </p>
                  <p className="text-sm text-slate-600 mt-1">
                    {bill.items?.length || 0} 笔交易
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleView(bill.id)}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                    title="查看详情"
                  >
                    <Eye className="h-4 w-4" />
                    查看
                  </button>
                  <button
                    onClick={(e) => handleDelete(bill.id, e)}
                    disabled={deleting === bill.id}
                    className="px-3 py-1.5 border border-red-300 rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-50 flex items-center gap-1"
                    title="删除账单"
                  >
                    <Trash2 className="h-4 w-4" />
                    {deleting === bill.id ? '删除中' : '删除'}
                  </button>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-slate-600">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>账单日期: {new Date(bill.billDate).toLocaleDateString()}</span>
                </div>
                {bill.paymentDueDate && (
                  <div className="flex items-center gap-1">
                    <CreditCard className="h-4 w-4" />
                    <span>还款日: {new Date(bill.paymentDueDate).toLocaleDateString()}</span>
                  </div>
                )}
              </div>

              {bill.items && bill.items.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="text-sm text-slate-600 mb-2">最近交易:</p>
                  <div className="space-y-1">
                    {bill.items.slice(0, 3).map((item: any, index: number) => (
                      <div key={index} className="flex justify-between text-sm">
                        <span className="text-slate-900">{item.description}</span>
                        <span className="font-medium text-slate-900">
                          ¥{item.amount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                    {bill.items.length > 3 && (
                      <p className="text-sm text-blue-600">
                        还有 {bill.items.length - 3} 笔交易...
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

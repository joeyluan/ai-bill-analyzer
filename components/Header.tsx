'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Wallet, LayoutDashboard, Mail, FileText, BarChart3, Settings } from 'lucide-react'

export default function Header() {
  const pathname = usePathname()
  
  const navItems = [
    { href: '/', label: '仪表盘', icon: LayoutDashboard },
    { href: '/import', label: '导入', icon: Mail },
    { href: '/bills', label: '账单', icon: FileText },
    { href: '/analyze', label: '分析', icon: BarChart3 },
    { href: '/settings', label: '设置', icon: Settings },
  ]
  
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2">
            <Wallet className="h-8 w-8 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">账单分析系统</h1>
          </div>
          <nav className="flex items-center gap-6">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              
              return (
                <Link 
                  key={item.href}
                  href={item.href} 
                  className={`flex items-center gap-1 ${
                    isActive 
                      ? 'text-blue-600 font-medium' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </div>
    </header>
  )
}

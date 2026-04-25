'use client'

import { useState, useEffect } from 'react'
import { Mail, Lock, Server, FolderOpen, CheckCircle, AlertCircle, Eye, EyeOff, Filter, RefreshCw } from 'lucide-react'

export default function SettingsPage() {
  const [config, setConfig] = useState({
    emailAccount: '',
    password: '',
    imapServer: 'imap.qq.com',
    imapPort: '993',
    folderName: '招商银行',
    subjectFilter: ''
  })
  
  const [showPassword, setShowPassword] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [hasExistingConfig, setHasExistingConfig] = useState(false)
  const [folders, setFolders] = useState<string[]>([])
  const [loadingFolders, setLoadingFolders] = useState(false)

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await fetch('/api/email/config')
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.data) {
            setHasExistingConfig(true)
            setConfig({
              emailAccount: data.data.emailAccount || '',
              password: '',
              imapServer: data.data.imapServer || 'imap.qq.com',
              imapPort: data.data.imapPort?.toString() || '993',
              folderName: data.data.folderName || '招商银行',
              subjectFilter: data.data.subjectFilter || ''
            })
          }
        }
      } catch (error) {
        console.error('加载配置失败:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadConfig()
  }, [])

  const loadFolders = async () => {
    setLoadingFolders(true)
    
    try {
      const response = await fetch('/api/email/folders')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setFolders(data.data || [])
        }
      }
    } catch (error) {
      console.error('加载文件夹失败:', error)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    
    try {
      const response = await fetch('/api/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      })
      
      if (response.ok) {
        setTestResult('success')
      } else {
        setTestResult('error')
      }
    } catch (error) {
      setTestResult('error')
    } finally {
      setTesting(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    
    try {
      const response = await fetch('/api/email/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      })
      
      if (response.ok) {
        alert('配置保存成功')
      } else {
        alert('配置保存失败')
      }
    } catch (error) {
      alert('配置保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-slate-600">加载中...</div>
      </div>
    )
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">邮箱配置</h2>
        <p className="text-slate-600 mt-1">配置QQ邮箱账户信息以拉取招商银行账单</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                邮箱账号
              </div>
            </label>
            <input
              type="email"
              value={config.emailAccount}
              onChange={(e) => setConfig({ ...config, emailAccount: e.target.value })}
              placeholder="your@qq.com"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-slate-500 mt-1">请输入完整的QQ邮箱地址</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                授权码/密码
              </div>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={config.password}
                onChange={(e) => setConfig({ ...config, password: e.target.value })}
                placeholder="请输入邮箱授权码"
                className="w-full px-4 py-2 pr-10 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 focus:outline-none"
                title={showPassword ? '隐藏密码' : '显示密码'}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
            <div className="flex items-start gap-2 mt-1">
              <p className="text-xs text-slate-500 flex-1">
                QQ邮箱需要使用授权码，请在QQ邮箱设置中生成
              </p>
              {hasExistingConfig && (
                <p className="text-xs text-amber-600 font-medium">
                  ⚠️ 已保存配置，请重新输入授权码
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4" />
                  IMAP服务器
                </div>
              </label>
              <input
                type="text"
                value={config.imapServer}
                onChange={(e) => setConfig({ ...config, imapServer: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                IMAP端口
              </label>
              <input
                type="text"
                value={config.imapPort}
                onChange={(e) => setConfig({ ...config, imapPort: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4" />
                账单文件夹
              </div>
            </label>
            <div className="flex gap-2">
              <div className="flex-1">
                {folders.length > 0 ? (
                  <select
                    value={config.folderName}
                    onChange={(e) => setConfig({ ...config, folderName: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">请选择文件夹</option>
                    {folders.map((folder) => (
                      <option key={folder} value={folder}>
                        {folder}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={config.folderName}
                    onChange={(e) => setConfig({ ...config, folderName: e.target.value })}
                    placeholder="招商银行"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                )}
              </div>
              <button
                type="button"
                onClick={loadFolders}
                disabled={loadingFolders || !config.emailAccount || !config.password}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                title="获取文件夹列表"
              >
                {loadingFolders ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              点击右侧按钮获取文件夹列表，或手动输入文件夹名称
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                邮件主题筛选
              </div>
            </label>
            <input
              type="text"
              value={config.subjectFilter}
              onChange={(e) => setConfig({ ...config, subjectFilter: e.target.value })}
              placeholder="招商银行信用卡账单"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-slate-500 mt-1">
              只导入邮件主题包含此内容的邮件，留空则导入文件夹内所有邮件
            </p>
          </div>

          {testResult && (
            <div className={`p-4 rounded-lg flex items-center gap-2 ${
              testResult === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            }`}>
              {testResult === 'success' ? (
                <>
                  <CheckCircle className="h-5 w-5" />
                  <span>连接测试成功！</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-5 w-5" />
                  <span>连接测试失败，请检查配置信息</span>
                </>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleTest}
              disabled={testing || !config.emailAccount || !config.password}
              className="px-6 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {testing ? '测试中...' : '测试连接'}
            </button>
            
            <button
              onClick={handleSave}
              disabled={saving || !config.emailAccount || !config.password}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? '保存中...' : '保存配置'}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 bg-blue-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-3">如何获取QQ邮箱授权码？</h3>
        <ol className="list-decimal list-inside space-y-2 text-blue-800">
          <li>登录QQ邮箱网页版</li>
          <li>进入"设置" → "账户"</li>
          <li>找到"POP3/IMAP/SMTP/Exchange/CardDAV/CalDAV服务"</li>
          <li>开启"IMAP/SMTP服务"</li>
          <li>生成授权码（不是QQ密码）</li>
          <li>将授权码填入上方的"授权码/密码"输入框</li>
        </ol>
      </div>
    </main>
  )
}

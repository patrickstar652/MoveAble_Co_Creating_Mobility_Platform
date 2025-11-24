import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const roleId = 3 // 1: 乘客, 2: 司機, 3: 管理者

  // 根據 role_id 定義導航項目
  const navItems = {
    1: [
      { label: '預約車輛', path: '/' },
      { label: '叫車紀錄', path: '/history' },
    ],
    2: [
      { label: '行程表', path: '/driver/schedule' },
      { label: '我的狀態', path: '/driver/status' },
      { label: '訂單', path: '/driver/orders' },
    ],
    3: [
      { label: '所有司機', path: '/manager/drivers' },
      { label: '司機服務行程', path: '/manager/schedule' },
      { label: '訂單', path: '/manager/orders' },
    ],
  }

  // 判斷當前項目是否活躍
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path)

  const items = navItems[roleId] || []

  return (
    <nav className="sticky top-0 z-50 border-b bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-6 py-4">
        <div className="flex items-center justify-between">
          {/* 左側：標題 */}
          <div className="text-2xl font-bold text-slate-900">無障礙行動服務共創平台</div>

          {/* 右側：導航項目 */}
          <div className="flex items-center gap-2">
            {items.map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive(item.path)
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}

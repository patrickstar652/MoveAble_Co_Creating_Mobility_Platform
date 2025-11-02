import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()

  // 判斷是乘客還是司機頁面
  const isDriverPage = location.pathname.startsWith('/driver')

  const handlePassengerClick = () => {
    navigate('/')
  }

  const handleDriverClick = () => {
    navigate('/driver/orders')
  }

  return (
    <nav className="sticky top-0 z-50 border-b bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* 左側：標題 */}
        <div className="text-lg font-medium text-slate-900">無障礙地圖 Demo</div>

        {/* 右側：按鈕 */}
        <div className="flex items-center gap-3">
          <button
            onClick={handlePassengerClick}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              !isDriverPage
                ? 'text-slate-900'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            登入
          </button>
          <button
            onClick={handleDriverClick}
            className={`rounded-md px-4 py-2 text-sm font-medium text-white transition ${
              isDriverPage
                ? 'bg-slate-900 hover:bg-slate-800'
                : 'bg-slate-900 hover:bg-slate-800'
            }`}
          >
            我要叫車
          </button>
        </div>
      </div>
    </nav>
  )
}

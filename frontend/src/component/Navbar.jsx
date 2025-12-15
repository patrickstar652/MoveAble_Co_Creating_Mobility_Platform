import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  
  // 假定目前身分 (測試時請確保這裡是 2)
  const roleId = 4 // 1: 乘客, 2: 司機, 3: 管理者 4:組長
  
  // 🔥 關鍵修改：改成設定 Driver ID (對應 DriverProfile 的 id)
  // 實務上這裡應該是從登入資訊拿到 (例如 localStorage.getItem('driver_id'))
  const currentDriverId = 1 

  // 導航項目配置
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
    4: [
      { label: '行程表', path: '/driver/schedule' },
      { label: '我的狀態', path: '/driver/status' },
      { label: '訂單', path: '/driver/orders' },
      { label: '訂單分配', path: '/leader/dispatch' },
      { label: '小組行程', path: '/leader/team-schedule' },
    ],
  }

  // --- 通知相關 State ---
  const [notifications, setNotifications] = useState([])
  const [showNotifDropdown, setShowNotifDropdown] = useState(false)
  const notifRef = useRef(null) // 用來偵測點擊外部關閉選單

  // 取得導航項目
  const items = navItems[roleId] || []
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path)

  // 計算未讀數量
  const unreadCount = notifications.filter(n => !n.is_read).length

  // 1. 抓取通知函式
  const fetchNotifications = async () => {
    if (roleId !== 2) return // 只有司機才抓

    try {
      // 🔥🔥🔥 關鍵修改：改傳 driver_id 給後端 🔥🔥🔥
      const res = await axios.get(`http://127.0.0.1:8000/api/notifications/?driver_id=${currentDriverId}`)
      setNotifications(res.data)
    } catch (err) {
      console.error("無法載入通知", err)
    }
  }

  // 2. 初始載入 & 輪詢 (Polling)
  useEffect(() => {
    if (roleId === 2) {
      fetchNotifications()
      // 每 30 秒自動更新一次通知
      const interval = setInterval(fetchNotifications, 30000)
      return () => clearInterval(interval)
    }
  }, [roleId])

  // 3. 點擊外部關閉下拉選單
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [notifRef])

  // 4. 處理點擊通知 (標示已讀 + 跳轉)
  const handleNotificationClick = async (notif) => {
    try {
      // 標示為已讀
      if (!notif.is_read) {
        await axios.patch('http://127.0.0.1:8000/api/notifications/', { id: notif.id })
        // 前端立刻更新狀態 (讓紅點消失)
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n))
      }

      // 關閉選單
      setShowNotifDropdown(false)

      // 跳轉邏輯：根據通知內容跳轉
      // 這裡示範跳去行程表，你可以根據 notif.reservation_id 跳去特定詳細頁
      navigate('/driver/schedule')
      
    } catch (err) {
      console.error("標示已讀失敗", err)
    }
  }

  return (
    <nav className="sticky top-0 z-50 border-b bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-6 py-4">
        <div className="flex items-center justify-between">
          {/* 左側：標題 */}
          <div 
            className="text-2xl font-bold text-slate-900 cursor-pointer"
            onClick={() => navigate('/')}
          >
            無障礙行動服務共創平台
          </div>

          {/* 右側區塊 */}
          <div className="flex items-center gap-4">
            
            {/* 導航按鈕 */}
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

            {/* 🔥🔥🔥 新增：通知鈴鐺 (只給司機 roleId=2) 🔥🔥🔥 */}
            {roleId === 2 && (
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100 transition-colors focus:outline-none"
                >
                  {/* 鈴鐺 Icon (SVG) */}
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                  </svg>

                  {/* 未讀紅點 */}
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* 下拉選單 */}
                {showNotifDropdown && (
                  <div className="absolute right-0 mt-2 w-80 origin-top-right rounded-xl border border-slate-100 bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="text-sm font-semibold text-slate-900">通知中心</h3>
                      <span className="text-xs text-slate-500">{unreadCount} 則未讀</span>
                    </div>
                    
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-500">
                          目前沒有新通知 🎉
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-50">
                          {notifications.map((notif) => (
                            <div
                              key={notif.id}
                              onClick={() => handleNotificationClick(notif)}
                              className={`cursor-pointer px-4 py-3 hover:bg-slate-50 transition-colors ${
                                !notif.is_read ? 'bg-blue-50/50' : ''
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                {/* 狀態燈號 */}
                                <div className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${!notif.is_read ? 'bg-blue-500' : 'bg-slate-300'}`} />
                                
                                <div>
                                  <p className={`text-sm ${!notif.is_read ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
                                    {notif.title}
                                  </p>
                                  <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                                    {notif.message}
                                  </p>
                                  <p className="mt-1 text-[10px] text-slate-400">
                                    {new Date(notif.created_at).toLocaleString('zh-TW', { hour12: false })}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>
    </nav>
  )
}
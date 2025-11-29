import React, { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

// 狀態顏色對應
const STATUS_BADGE_COLORS = {
  'completed': 'bg-green-100 text-green-700',
  'confirmed': 'bg-blue-100 text-blue-700',
  'pending': 'bg-amber-100 text-amber-700',
  'cancelled': 'bg-red-100 text-red-700',
}

// 狀態中文翻譯
const STATUS_TEXT = {
  'completed': '已完成',
  'confirmed': '進行中',
  'pending': '待接',
  'cancelled': '已取消',
}

// 服務類型配置
const SERVICE_TYPES = {
  rehabilitation: {
    name: "復康",
    color: "bg-emerald-100 text-emerald-700",
  },
  longterm: {
    name: "長照",
    color: "bg-blue-100 text-blue-700",
  },
  selfpay: {
    name: "自費",
    color: "bg-amber-100 text-amber-700",
  },
};

const getServiceTypeConfig = (type) => {
  const lowerType = String(type).toLowerCase();
  return SERVICE_TYPES[lowerType] || { name: type || "一般", color: "bg-slate-100 text-slate-700" };
};

export default function Order() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  
  // 資料與載入狀態
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 1. 從後端抓取資料
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true)
        
        // 先從 driver-orders 獲取日曆數據
        const ordersRes = await axios.get('http://127.0.0.1:8000/api/driver-orders/?driver_id=1')
        
        // 再從 reservation 獲取完整預約數據（包含 reserve_type）
        const reservationRes = await axios.get('http://127.0.0.1:8000/api/reservation/?driver_id=1')
        
        // 建立預約 ID 對應的完整數據字典
        const reservationMap = {}
        reservationRes.data.forEach((res) => {
          reservationMap[res.id] = res
        })
        
        // 資料轉換
        const formattedData = ordersRes.data.map(item => {
          const dateObj = new Date(item.start)
          const dateStr = dateObj.toLocaleDateString('zh-TW', { timeZone: 'Asia/Taipei' })
          const timeStr = dateObj.toLocaleTimeString('zh-TW', { 
            hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Taipei' 
          })

          const passengerName = item.title ? item.title.split(' - ')[0] : '未知乘客'
          
          // 從預約數據中獲取服務類型
          const reservationData = reservationMap[item.id]
          const serviceType = reservationData?.reserve_type || 'rehabilitation'

          return {
            id: `ORD-${item.id}`,
            originalId: item.id,
            date: dateStr,
            requestedTime: timeStr,
            confirmedTime: timeStr,
            passengerName: passengerName,
            phone: '09XX-XXX-XXX',
            pickup: item.pickup,
            dropoff: item.dropoff,
            serviceType: serviceType,
            status: item.status,
            statusText: STATUS_TEXT[item.status] || item.status,
            statusColor: STATUS_BADGE_COLORS[item.status] || 'bg-slate-100 text-slate-700',
            notes: ''
          }
        })

        setBookings(formattedData)
      } catch (err) {
        console.error("Fetch error:", err)
        setError("無法載入訂單，請確認伺服器狀態")
      } finally {
        setLoading(false)
      }
    }

    fetchOrders()
  }, [])

  // 2. 搜尋和篩選邏輯
  const filteredBookings = useMemo(() => {
    let result = bookings

    // 按狀態篩選
    if (filterStatus !== 'all') {
      // 注意：這裡比對的是後端的英文 status
      result = result.filter(b => b.status === filterStatus)
    }

    // 按搜尋詞篩選
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(b =>
        b.id.toLowerCase().includes(query) ||
        b.passengerName.toLowerCase().includes(query) ||
        b.pickup.toLowerCase().includes(query) ||
        b.dropoff.toLowerCase().includes(query)
      )
    }

    return result
  }, [searchQuery, filterStatus, bookings])

  // 3. 計算統計數據
  const stats = useMemo(() => {
    return {
      total: bookings.length,
      completed: bookings.filter(b => b.status === 'completed').length,
      inProgress: bookings.filter(b => b.status === 'confirmed').length,
      upcoming: bookings.filter(b => b.status === 'pending').length,
    }
  }, [bookings])

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">我的接單紀錄</h1>
          <p className="mt-2 text-slate-600">檢視和管理所有分派給您的訂單。</p>
        </div>

        {/* 統計卡片 */}
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-600 mb-1">總訂單</div>
            <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
          </div>
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="text-xs text-green-700 mb-1">已完成</div>
            <div className="text-2xl font-bold text-green-700">{stats.completed}</div>
          </div>
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="text-xs text-blue-700 mb-1">進行中</div>
            <div className="text-2xl font-bold text-blue-700">{stats.inProgress}</div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="text-xs text-amber-700 mb-1">待接</div>
            <div className="text-2xl font-bold text-amber-700">{stats.upcoming}</div>
          </div>
        </div>

        {/* 搜尋和篩選 */}
        <div className="mb-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {/* 搜尋欄 */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
            </svg>
            <input
              type="text"
              placeholder="搜尋訂單編號、乘客姓名、地點..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-md border-0 bg-slate-50 py-2 pl-10 pr-4 text-slate-900 placeholder-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 狀態篩選按鈕 */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: '全部', color: 'bg-slate-600' },
              { id: 'pending', label: '待接', color: 'bg-amber-600' },
              { id: 'confirmed', label: '進行中', color: 'bg-blue-600' },
              { id: 'completed', label: '已完成', color: 'bg-green-600' }
            ].map(btn => (
              <button
                key={btn.id}
                onClick={() => setFilterStatus(btn.id)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  filterStatus === btn.id
                    ? `${btn.color} text-white`
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* 錯誤或載入提示 */}
        {loading && <div className="text-center py-10 text-slate-500">載入中...</div>}
        {error && <div className="rounded-md bg-red-50 p-4 text-center text-red-700 mb-4">{error}</div>}

        {/* 訂單清單 */}
        {!loading && !error && (
          <div className="space-y-4">
            {filteredBookings.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-slate-500">未找到符合條件的訂單</p>
              </div>
            ) : (
              filteredBookings.map(b => (
                <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition">
                  {/* 上方：編號和狀態 */}
                  <div className="mb-4 flex items-center justify-between border-b pb-3">
                    <div>
                      <div className="text-sm text-slate-600">訂單編號</div>
                      <div className="font-mono text-lg font-semibold text-slate-900">{b.id}</div>
                    </div>
                    <span className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs font-semibold ${b.statusColor}`}>
                      {b.statusText}
                    </span>
                  </div>

                  {/* 中間：乘客信息 */}
                  <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">乘客姓名</span>
                        <span className="font-semibold text-slate-900">{b.passengerName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">服務類型</span>
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 font-medium text-xs ${getServiceTypeConfig(b.serviceType).color}`}>
                          {getServiceTypeConfig(b.serviceType).name}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">訂單日期</span>
                        <span className="font-semibold text-slate-900">{b.date}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">預約時間</span>
                        <span className="font-semibold text-slate-900">{b.requestedTime}</span>
                      </div>
                    </div>
                  </div>

                  {/* 行程地點 */}
                  <div className="mb-4 rounded-lg bg-slate-50 p-3">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-slate-600">上車地點</span>
                        <span className="text-right font-medium text-slate-900 max-w-xs">{b.pickup}</span>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-slate-600">下車地點</span>
                        <span className="text-right font-medium text-slate-900 max-w-xs">{b.dropoff}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 操作按鈕 */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => navigate('/driver/schedule')}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            查看行事曆
          </button>
          <button
            onClick={() => navigate('/driver/status')}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            設置司機狀態
          </button>
        </div>
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">© {new Date().getFullYear()} CarGo. All rights reserved.</footer>
    </div>
  )
}
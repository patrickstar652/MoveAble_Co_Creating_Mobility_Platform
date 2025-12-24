import React, { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

// 1. 定義狀態對應的顯示文字與顏色
// 修改重點：簡化流程為兩段 (前往中 -> 行程中 -> 完成)
const STATUS_CONFIG = {
  'confirmed': {
    text: '進行中',
    color: 'bg-blue-100 text-blue-700',
    nextAction: '開始前往',
    nextStatus: 'heading'
  },
  'heading': {
    text: '前往中',
    color: 'bg-indigo-100 text-indigo-700',
    // 🔥 修改處：點擊「我已抵達」後，直接進入「onboard (行程中)」，跳過 arrived 狀態
    nextAction: '我已抵達',
    nextStatus: 'onboard'
  },
  'arrived': {
    text: '已抵達',
    color: 'bg-amber-100 text-amber-700',
    // 🔥 修改處：保留此設定以防舊資料是 arrived，讓它也能直接結單
    nextAction: '抵達目的地 (完成訂單)',
    nextStatus: 'completed'
  },
  'onboard': {
    text: '行程中',
    color: 'bg-purple-100 text-purple-700',
    nextAction: '抵達目的地 (完成訂單)',
    nextStatus: 'completed'
  },
  'completed': { text: '已完成', color: 'bg-green-100 text-green-700', nextAction: null, nextStatus: null },
  'pending': { text: '待接', color: 'bg-gray-100 text-gray-700', nextAction: null, nextStatus: null },
  'cancelled': { text: '已取消', color: 'bg-red-100 text-red-700', nextAction: null, nextStatus: null },
}

export default function Order() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 🔥 動態決定司機 ID (從 localStorage 讀取角色)
  const savedRole = localStorage.getItem('currentRoleId');
  const currentDriverId = savedRole === '4' ? 5 : 4; // 組長=5, 司機=4

  // 抓取訂單資料
  const fetchOrders = async () => {
    try {
      setLoading(true)
      const res = await axios.get(`http://127.0.0.1:8000/api/driver-orders/?driver_id=${currentDriverId}`)

      const formattedData = res.data.map(item => {
        // 後端回傳的時間已經是台北時區的本地時間（無時區標記）
        // 直接從字串中提取日期和時間，不做時區轉換
        let dateStr = ''
        let timeStr = ''

        if (item.start) {
          // item.start 格式範例: "2025-12-22T14:59:00"
          const [datePart, timePart] = item.start.split('T')
          dateStr = datePart // "2025-12-22"
          timeStr = timePart ? timePart.slice(0, 5) : '' // "14:59"
        }

        const passengerName = item.title ? item.title.split(' - ')[0] : '未知乘客'
        const statusKey = STATUS_CONFIG[item.status] ? item.status : 'confirmed'

        return {
          id: `ORD-${item.id}`,
          originalId: item.id,
          date: dateStr,
          time: timeStr,
          passengerName: passengerName,
          phone: '09XX-XXX-XXX',
          pickup: item.pickup,
          dropoff: item.dropoff,
          serviceType: '一般',

          status: statusKey,
          statusText: STATUS_CONFIG[statusKey].text,
          statusColor: STATUS_CONFIG[statusKey].color,
          nextAction: STATUS_CONFIG[statusKey].nextAction,
          nextStatus: STATUS_CONFIG[statusKey].nextStatus,
        }
      })

      setBookings(formattedData)
    } catch (err) {
      console.error("Fetch error:", err)
      setError("無法載入訂單")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // 處理狀態更新按鈕
  const handleUpdateStatus = async (bookingId, newStatus) => {
    // 取得當前操作的顯示文字
    const actionText = STATUS_CONFIG[newStatus]?.text || '新狀態'
    // 這裡稍微修改提示文字，讓確認框更自然
    const confirmMessage = newStatus === 'completed'
      ? '確定已抵達目的地並完成訂單嗎？'
      : `確定更新狀態為「${actionText}」嗎？`

    if (!window.confirm(confirmMessage)) return;

    try {
      await axios.patch(`http://127.0.0.1:8000/api/reservation/${bookingId}/`, {
        status: newStatus
      })
      alert("✅ 狀態更新成功")
      fetchOrders()
    } catch (err) {
      console.error("Update failed", err)
      alert("❌ 更新失敗，請稍後再試")
    }
  }

  // 篩選邏輯
  const filteredBookings = useMemo(() => {
    let result = bookings
    if (filterStatus !== 'all') {
      if (filterStatus === 'active') {
        result = result.filter(b => ['confirmed', 'heading', 'arrived', 'onboard'].includes(b.status))
      } else {
        result = result.filter(b => b.status === filterStatus)
      }
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(b =>
        b.id.toLowerCase().includes(query) ||
        b.passengerName.toLowerCase().includes(query) ||
        b.pickup.toLowerCase().includes(query)
      )
    }
    return result
  }, [searchQuery, filterStatus, bookings])

  // 統計數據
  const stats = useMemo(() => {
    return {
      total: bookings.length,
      completed: bookings.filter(b => b.status === 'completed').length,
      active: bookings.filter(b => ['confirmed', 'heading', 'arrived', 'onboard'].includes(b.status)).length,
      upcoming: bookings.filter(b => b.status === 'pending').length,
    }
  }, [bookings])

  return (
    <div className="min-h-dvh bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">我的接單紀錄</h1>

        {/* 統計卡片 */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="text-xs text-slate-500">總訂單</div>
            <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
          </div>
          <div className="bg-green-50 p-4 rounded-xl border border-green-200">
            <div className="text-xs text-green-700">已完成</div>
            <div className="text-2xl font-bold text-green-700">{stats.completed}</div>
          </div>
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
            <div className="text-xs text-blue-700">進行中</div>
            <div className="text-2xl font-bold text-blue-700">{stats.active}</div>
          </div>
          <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
            <div className="text-xs text-amber-700">待接/其他</div>
            <div className="text-2xl font-bold text-amber-700">{stats.upcoming}</div>
          </div>
        </div>

        {/* 搜尋與篩選 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <input
            type="text"
            placeholder="搜尋訂單編號、乘客姓名、地點..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full sm:w-96 rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <div className="flex gap-2">
            {[
              { id: 'all', label: '全部' },
              { id: 'active', label: '進行中' },
              { id: 'completed', label: '已完成' }
            ].map(btn => (
              <button
                key={btn.id}
                onClick={() => setFilterStatus(btn.id)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${filterStatus === btn.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* 訂單列表 */}
        <div className="space-y-4">
          {filteredBookings.map(b => (
            <div key={b.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">

              {/* Header */}
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                <div className="flex flex-col">
                  <span className="text-xs text-slate-500 uppercase tracking-wider">訂單編號</span>
                  <span className="font-mono font-bold text-slate-900">{b.id}</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${b.statusColor}`}>
                  {b.statusText}
                </span>
              </div>

              {/* Content */}
              <div className="grid sm:grid-cols-2 gap-6 mb-6">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">乘客姓名</span>
                    <span className="text-sm font-medium text-slate-900">{b.passengerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">服務類型</span>
                    <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded font-medium">自費</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">訂單日期</span>
                    <span className="text-sm font-medium text-slate-900">{b.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">預約時間</span>
                    <span className="text-sm font-medium text-slate-900">{b.time}</span>
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="bg-slate-50 rounded-lg p-4 space-y-3 mb-6">
                <div className="flex items-start gap-3">
                  <div className="mt-1 w-2 h-2 rounded-full bg-blue-500" />
                  <div className="flex-1">
                    <div className="text-xs text-slate-500 mb-0.5">上車地點</div>
                    <div className="text-sm font-medium text-slate-900">{b.pickup}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 w-2 h-2 rounded-full bg-orange-500" />
                  <div className="flex-1">
                    <div className="text-xs text-slate-500 mb-0.5">下車地點</div>
                    <div className="text-sm font-medium text-slate-900">{b.dropoff}</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              {b.nextAction && (
                <button
                  onClick={() => handleUpdateStatus(b.originalId, b.nextStatus)}
                  className="w-full py-3 rounded-lg bg-blue-600 text-white font-bold shadow-sm hover:bg-blue-700 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  <span>{b.nextAction}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
              )}

            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
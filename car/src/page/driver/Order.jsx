import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

// 模擬司機收到的所有訂單
const DRIVER_BOOKINGS = [
  {
    id: 'ORD-001234',
    passengerName: '李太太',
    phone: '0912-345-678',
    serviceType: '復康',
    date: '2025-11-05',
    requestedTime: '14:00',
    confirmedTime: '14:00',
    pickup: '台北車站東三門',
    dropoff: '內湖科技園區',
    vehicle: '福斯 Caddy 無障礙',
    notes: '需要協助上下車',
    status: '已完成',
    statusColor: 'bg-green-100 text-green-700',
  },
  {
    id: 'ORD-001235',
    passengerName: '王阿公',
    phone: '0912-999-888',
    serviceType: '長照',
    date: '2025-11-08',
    requestedTime: '10:30',
    confirmedTime: '10:45',
    pickup: '榮總醫院',
    dropoff: '內湖住家',
    vehicle: '福斯 Caddy 無障礙',
    notes: '需要輪椅空間',
    status: '進行中',
    statusColor: 'bg-blue-100 text-blue-700',
  },
  {
    id: 'ORD-001236',
    passengerName: '陳小姐',
    phone: '0912-567-890',
    serviceType: '自費',
    date: '2025-11-10',
    requestedTime: '16:00',
    confirmedTime: '16:20',
    pickup: '信義計畫區',
    dropoff: '南京東路',
    vehicle: '福斯 Caddy 無障礙',
    notes: '下班後接送',
    status: '已預約',
    statusColor: 'bg-amber-100 text-amber-700',
  },
  {
    id: 'ORD-001237',
    passengerName: '黃先生',
    phone: '0912-111-222',
    serviceType: '復康',
    date: '2025-10-28',
    requestedTime: '09:00',
    confirmedTime: '09:00',
    pickup: '台北榮總',
    dropoff: '松山居家',
    vehicle: '福斯 Caddy 無障礙',
    notes: '早上接送',
    status: '已完成',
    statusColor: 'bg-green-100 text-green-700',
  },
  {
    id: 'ORD-001238',
    passengerName: '孫女士',
    phone: '0912-333-444',
    serviceType: '長照',
    date: '2025-11-15',
    requestedTime: '13:00',
    confirmedTime: '13:00',
    pickup: '內湖綜合醫院',
    dropoff: '東湖站',
    vehicle: '福斯 Caddy 無障礙',
    notes: '醫院複診',
    status: '已預約',
    statusColor: 'bg-amber-100 text-amber-700',
  },
  {
    id: 'ORD-001239',
    passengerName: '吳先生',
    phone: '0912-555-666',
    serviceType: '自費',
    date: '2025-10-20',
    requestedTime: '18:00',
    confirmedTime: '18:00',
    pickup: '南京復興站',
    dropoff: '信義路',
    vehicle: '福斯 Caddy 無障礙',
    notes: '晚間接送',
    status: '已取消',
    statusColor: 'bg-red-100 text-red-700',
  },
  {
    id: 'ORD-001240',
    passengerName: '何阿嬤',
    phone: '0912-777-888',
    serviceType: '復康',
    date: '2025-11-12',
    requestedTime: '11:00',
    confirmedTime: '11:00',
    pickup: '聖母醫院',
    dropoff: '南京東路住家',
    vehicle: '福斯 Caddy 無障礙',
    notes: '需要攙扶',
    status: '進行中',
    statusColor: 'bg-blue-100 text-blue-700',
  },
]

const STATUS_BADGE_COLORS = {
  '已完成': 'bg-green-100 text-green-700',
  '進行中': 'bg-blue-100 text-blue-700',
  '已預約': 'bg-amber-100 text-amber-700',
  '已取消': 'bg-red-100 text-red-700',
}

export default function Order() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  // 搜尋和篩選
  const filteredBookings = useMemo(() => {
    let result = DRIVER_BOOKINGS

    // 按狀態篩選
    if (filterStatus !== 'all') {
      result = result.filter(b => b.status === filterStatus)
    }

    // 按搜尋詞篩選
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(b =>
        b.id.toLowerCase().includes(query) ||
        b.passengerName.toLowerCase().includes(query) ||
        b.phone.includes(query) ||
        b.pickup.toLowerCase().includes(query) ||
        b.dropoff.toLowerCase().includes(query) ||
        b.serviceType.toLowerCase().includes(query)
      )
    }

    return result
  }, [searchQuery, filterStatus])

  // 計算統計數據
  const stats = useMemo(() => {
    return {
      total: DRIVER_BOOKINGS.length,
      completed: DRIVER_BOOKINGS.filter(b => b.status === '已完成').length,
      inProgress: DRIVER_BOOKINGS.filter(b => b.status === '進行中').length,
      upcoming: DRIVER_BOOKINGS.filter(b => b.status === '已預約').length,
    }
  }, [])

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
            <svg className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
            </svg>
            <input
              type="text"
              placeholder="搜尋訂單編號、乘客姓名、電話、地點或服務類型..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-md border-0 bg-slate-50 py-2 pl-10 pr-4 text-slate-900 placeholder-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 狀態篩選 */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterStatus('all')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                filterStatus === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              全部
            </button>
            <button
              onClick={() => setFilterStatus('已預約')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                filterStatus === '已預約'
                  ? 'bg-amber-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              待接
            </button>
            <button
              onClick={() => setFilterStatus('進行中')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                filterStatus === '進行中'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              進行中
            </button>
            <button
              onClick={() => setFilterStatus('已完成')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                filterStatus === '已完成'
                  ? 'bg-green-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              已完成
            </button>
          </div>
        </div>

        {/* 訂單清單 */}
        <div className="space-y-4">
          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <svg className="mx-auto size-12 text-slate-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path d="M9 12h6m-6 4h6M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z" />
              </svg>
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
                  <span className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs font-semibold ${STATUS_BADGE_COLORS[b.status]}`}>
                    {b.status}
                  </span>
                </div>

                {/* 中間：乘客信息 */}
                <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* 乘客信息 */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">乘客姓名</span>
                      <span className="font-semibold text-slate-900">{b.passengerName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">聯絡電話</span>
                      <span className="font-semibold text-slate-900">{b.phone}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">服務類型</span>
                      <span className="inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700 text-xs">
                        {b.serviceType}
                      </span>
                    </div>
                  </div>

                  {/* 時間信息 */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">訂單日期</span>
                      <span className="font-semibold text-slate-900">{b.date}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">申請時間</span>
                      <span className="font-semibold text-slate-900">{b.requestedTime}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">確認出發時間</span>
                      <span className={`font-semibold ${b.confirmedTime !== b.requestedTime ? 'text-amber-600' : 'text-slate-900'}`}>
                        {b.confirmedTime}
                        {b.confirmedTime !== b.requestedTime && (
                          <span className="ml-1 text-xs text-amber-600">(+{parseInt(b.confirmedTime.split(':')[0]) * 60 + parseInt(b.confirmedTime.split(':')[1]) - parseInt(b.requestedTime.split(':')[0]) * 60 - parseInt(b.requestedTime.split(':')[1])}分)</span>
                        )}
                      </span>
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

                {/* 備註 */}
                {b.notes && (
                  <div className="rounded-lg border-l-4 border-blue-300 bg-blue-50 p-3 text-sm">
                    <div className="text-xs font-medium text-blue-700 mb-1">備註</div>
                    <p className="text-blue-900">{b.notes}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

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

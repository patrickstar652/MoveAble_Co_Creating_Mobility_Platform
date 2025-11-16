import React, { useMemo, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

const MOCK_BOOKINGS = [
  {
    id: 'RES-001234',
    serviceType: '復康',
    date: '2025-11-05',
    time: '14:00',
    pickup: '台北車站東三門',
    dropoff: '內湖科技園區',
    driver: '張先生',
    vehicle: '福斯 Caddy 無障礙',
    rating: 4.9,
    status: '已完成',
    statusColor: 'bg-green-100 text-green-700',
  },
  {
    id: 'RES-001235',
    serviceType: '長照',
    date: '2025-11-08',
    time: '10:30',
    pickup: '榮總醫院',
    dropoff: '內湖住家',
    driver: '李小姐',
    vehicle: 'Toyota Sienta',
    rating: 4.8,
    status: '進行中',
    statusColor: 'bg-blue-100 text-blue-700',
  },
  {
    id: 'RES-001236',
    serviceType: '自費',
    date: '2025-11-10',
    time: '16:00',
    pickup: '信義計畫區',
    dropoff: '南京東路',
    driver: '王先生',
    vehicle: 'Benz V-Class',
    rating: 5.0,
    status: '已預約',
    statusColor: 'bg-amber-100 text-amber-700',
  },
  {
    id: 'RES-001237',
    serviceType: '復康',
    date: '2025-10-28',
    time: '09:00',
    pickup: '台北榮總',
    dropoff: '松山居家',
    driver: '張先生',
    vehicle: '福斯 Caddy 無障礙',
    rating: 4.9,
    status: '已取消',
    statusColor: 'bg-red-100 text-red-700',
  },
]

const STATUS_BADGE_COLORS = {
  '已完成': 'bg-green-100 text-green-700',
  '進行中': 'bg-blue-100 text-blue-700',
  '已預約': 'bg-amber-100 text-amber-700',
  '已取消': 'bg-red-100 text-red-700',
}

export default function ReservationHistory() {
  const navigate = useNavigate()
  const location = useLocation()
  const { booking } = location.state || {}
  const [searchQuery, setSearchQuery] = useState('')

  // 搜尋過濾
  const filteredBookings = useMemo(() => {
    const allBookings = booking ? [{ ...booking, statusColor: 'bg-green-100 text-green-700' }, ...MOCK_BOOKINGS] : MOCK_BOOKINGS
    if (!searchQuery.trim()) return allBookings
    const query = searchQuery.toLowerCase()
    return allBookings.filter(b =>
      b.id.toLowerCase().includes(query) ||
      b.driver.toLowerCase().includes(query) ||
      b.pickup.toLowerCase().includes(query) ||
      b.dropoff.toLowerCase().includes(query) ||
      b.serviceType.toLowerCase().includes(query)
    )
  }, [searchQuery, booking])

  function handleNewBooking() {
    navigate('/')
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">我的行程紀錄</h1>
          <p className="mt-2 text-slate-600">檢視和管理您所有的用車行程。</p>
        </div>

        {/* 搜尋欄 */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
            </svg>
            <input
              type="text"
              placeholder="搜尋預約編號、司機姓名、地點或服務類型..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-md border-0 bg-slate-50 py-2 pl-10 pr-4 text-slate-900 placeholder-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* 預約清單 */}
        <div className="space-y-3">
          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <svg className="mx-auto size-12 text-slate-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path d="M9 12h6m-6 4h6M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z" />
              </svg>
              <p className="text-slate-500">未找到符合條件的預約</p>
            </div>
          ) : (
            filteredBookings.map(b => (
              <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition">
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* 左側：基本資訊 */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">預約編號</span>
                      <span className="font-mono font-semibold text-slate-900">{b.id}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">服務類型</span>
                      <span className="inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700 text-xs">
                        {b.serviceType}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">預約日期</span>
                      <span className="font-medium text-slate-900">{b.date}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">預約時間</span>
                      <span className="font-medium text-slate-900">{b.time}</span>
                    </div>
                  </div>

                  {/* 右側：行程和司機 */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">上車地點</span>
                      <span className="text-right font-medium text-slate-900">{b.pickup}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">下車地點</span>
                      <span className="text-right font-medium text-slate-900">{b.dropoff}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">司機</span>
                      <span className="text-right font-medium text-slate-900">{b.driver}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-600">狀態</span>
                      <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold ${STATUS_BADGE_COLORS[b.status]}`}>
                        {b.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 操作按鈕 */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleNewBooking}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            開始新預約
          </button>
        </div>
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">© {new Date().getFullYear()} CarGo. All rights reserved.</footer>
    </div>
  )
}

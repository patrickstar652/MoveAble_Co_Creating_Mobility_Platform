import React, { useMemo, useState } from 'react'

// Mock accepted bookings
const MOCK_DRIVER_BOOKINGS = [
  {
    id: 'ORD-2025-1101-001',
    date: '2025-11-01',
    time: '10:00',
    passenger: '王小姐',
    phone: '0912-345-678',
    pickup: '台北車站',
    dropoff: '內湖科技園區',
    serviceType: '復康',
    notes: '需協助上下車',
    status: '已接受',
  },
  {
    id: 'ORD-2025-1105-002',
    date: '2025-11-05',
    time: '14:00',
    passenger: '李先生',
    phone: '0923-456-789',
    pickup: '榮總醫院',
    dropoff: '中山住家',
    serviceType: '長照',
    notes: '陪同就醫',
    status: '已接受',
  },
  {
    id: 'ORD-2025-1108-003',
    date: '2025-11-08',
    time: '09:30',
    passenger: '陳女士',
    phone: '0934-567-890',
    pickup: '南京東路捷運站',
    dropoff: '信義計畫區',
    serviceType: '自費',
    notes: '',
    status: '已接受',
  },
  {
    id: 'ORD-2025-1110-004',
    date: '2025-11-10',
    time: '16:00',
    passenger: '劉先生',
    phone: '0945-678-901',
    pickup: '東門捷運站',
    dropoff: '新店住家',
    serviceType: '復康',
    notes: '輪椅友善車',
    status: '已接受',
  },
  {
    id: 'ORD-2025-1115-005',
    date: '2025-11-15',
    time: '11:00',
    passenger: '周小姐',
    phone: '0956-789-012',
    pickup: '台北火車站',
    dropoff: '內湖居家',
    serviceType: '長照',
    notes: '',
    status: '已接受',
  },
  {
    id: 'ORD-2025-1115-005',
    date: '2025-11-15',
    time: '11:00',
    passenger: '周小姐',
    phone: '0956-789-012',
    pickup: '台北火車站',
    dropoff: '內湖居家',
    serviceType: '長照',
    notes: '',
    status: '已接受',
  },
]

const SERVICE_TYPE_COLORS = {
  復康: 'bg-emerald-100 text-emerald-700',
  長照: 'bg-blue-100 text-blue-700',
  自費: 'bg-amber-100 text-amber-700',
}

export default function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 10, 1)) // November 2025
  const [bookings, setBookings] = useState(MOCK_DRIVER_BOOKINGS)
  const [selectedDate, setSelectedDate] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    passenger: '',
    phone: '',
    pickup: '',
    dropoff: '',
    serviceType: '復康',
    notes: '',
  })

  // 取得該月的天數及起始日期
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay()
  const monthName = currentDate.toLocaleDateString('zh-TW', { month: 'long', year: 'numeric' })

  // 生成日期陣列
  const calendarDays = useMemo(() => {
    const days = []
    // 填充前面的空白
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null)
    }
    // 填充日期
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i)
    }
    return days
  }, [daysInMonth, firstDayOfMonth])

  // 取得指定日期的預約
  const getBookingsForDate = (day) => {
    if (!day) return []
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return bookings.filter(b => b.date === dateStr)
  }

  // 上月
  const goToPrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
  }

  // 下月
  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
  }

  // 處理新增預約
  const handleAddBooking = (e) => {
    e.preventDefault()
    if (!formData.date || !formData.time || !formData.passenger || !formData.pickup) {
      alert('請填寫必填欄位')
      return
    }
    const newBooking = {
      id: `ORD-${Date.now()}`,
      ...formData,
      status: '已接受',
    }
    setBookings([...bookings, newBooking])
    setFormData({
      date: '',
      time: '',
      passenger: '',
      phone: '',
      pickup: '',
      dropoff: '',
      serviceType: '復康',
      notes: '',
    })
    setShowForm(false)
    alert('預約已新增')
  }

  const selectedDateBookings = selectedDate ? getBookingsForDate(selectedDate) : []

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">我的預約日程</h1>
          <p className="mt-2 text-slate-600">查看和管理您接受的訂單</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* 日曆 */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {/* 月份控制 */}
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">{monthName}</h2>
              <div className="flex gap-2">
                <button
                  onClick={goToPrevMonth}
                  className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
                  title="上一個月"
                >
                  <svg className="size-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
                <button
                  onClick={goToNextMonth}
                  className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
                  title="下一個月"
                >
                  <svg className="size-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>

            {/* 星期標題 */}
            <div className="mb-4 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-600">
              {['日', '一', '二', '三', '四', '五', '六'].map(day => (
                <div key={day} className="py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* 日期格子 */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, idx) => {
                const dayBookings = getBookingsForDate(day)
                const isSelected = selectedDate === day
                const hasBookings = dayBookings.length > 0

                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedDate(day)}
                    className={[
                      'rounded-md p-2 text-left text-xs transition min-h-24 overflow-hidden flex flex-col',
                      day === null ? 'bg-transparent' : '',
                      isSelected && day !== null ? 'ring-2 ring-blue-500 bg-blue-50' : '',
                      hasBookings && !isSelected ? 'bg-emerald-50 border border-emerald-200' : '',
                      !isSelected && !hasBookings && day !== null ? 'bg-white border border-slate-200 hover:bg-slate-50' : '',
                    ].join(' ')}
                    disabled={day === null}
                  >
                    {day && (
                      <>
                        <span className={`font-semibold mb-1 ${hasBookings ? 'text-emerald-700' : 'text-slate-900'}`}>{day}</span>
                        <div className="space-y-1 flex-1 overflow-y-auto">
                          {dayBookings.map(booking => (
                            <div
                              key={booking.id}
                              className={`rounded px-1 py-0.5 text-white font-medium truncate ${
                                booking.serviceType === '復康' ? 'bg-emerald-500' :
                                booking.serviceType === '長照' ? 'bg-blue-500' :
                                'bg-amber-500'
                              }`}
                              title={`${booking.passenger} - ${booking.time}`}
                            >
                              {booking.passenger}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* 側邊欄：選擇日期的預約或新增表單 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              {selectedDate ? `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate).padStart(2, '0')}` : '選擇日期'}
            </h3>

            {selectedDate ? (
              <div className="space-y-3">
                {selectedDateBookings.length === 0 ? (
                  <div className="rounded-md bg-slate-50 p-3 text-center text-sm text-slate-500">
                    此日無預約
                  </div>
                ) : (
                  selectedDateBookings.map(booking => (
                    <div key={booking.id} className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                      <div className="flex items-center gap-2 justify-between">
                        <span className="font-semibold text-slate-900">{booking.passenger}</span>
                        <span className={`rounded-md px-2 py-0.5 font-medium text-xs ${SERVICE_TYPE_COLORS[booking.serviceType]}`}>
                          {booking.serviceType}
                        </span>
                      </div>
                      <div className="text-slate-600">⏰ {booking.time}</div>
                      <div className="text-slate-600">📍 {booking.pickup} → {booking.dropoff}</div>
                      <div className="text-slate-600">📞 {booking.phone}</div>
                      {booking.notes && <div className="text-slate-600">📝 {booking.notes}</div>}
                    </div>
                  ))
                )}

                <button
                  onClick={() => setShowForm(!showForm)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {showForm ? '取消' : '+ 新增預約'}
                </button>
              </div>
            ) : (
              <div className="rounded-md bg-slate-50 p-4 text-center text-sm text-slate-500">
                請在日曆上選擇一個日期
              </div>
            )}

            {/* 新增預約表單 */}
            {showForm && selectedDate && (
              <form onSubmit={handleAddBooking} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                <input
                  type="time"
                  value={formData.time}
                  onChange={e => setFormData({ ...formData, time: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="時間"
                />
                <input
                  type="text"
                  value={formData.passenger}
                  onChange={e => setFormData({ ...formData, passenger: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="乘客姓名"
                />
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="電話"
                />
                <input
                  type="text"
                  value={formData.pickup}
                  onChange={e => setFormData({ ...formData, pickup: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="取車地點"
                />
                <input
                  type="text"
                  value={formData.dropoff}
                  onChange={e => setFormData({ ...formData, dropoff: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="還車地點"
                />
                <select
                  value={formData.serviceType}
                  onChange={e => setFormData({ ...formData, serviceType: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option>復康</option>
                  <option>長照</option>
                  <option>自費</option>
                </select>
                <textarea
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="備註"
                  rows={2}
                />
                <button
                  type="submit"
                  className="w-full rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  新增預約
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">© {new Date().getFullYear()} CarGo. All rights reserved.</footer>
    </div>
  )
}

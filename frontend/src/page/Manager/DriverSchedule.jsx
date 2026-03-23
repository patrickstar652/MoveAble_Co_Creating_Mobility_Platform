import React, { useState, useEffect } from 'react'

export default function DriverSchedule() {
  const [drivers, setDrivers] = useState([])
  const [selectedDriver, setSelectedDriver] = useState(null)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Mock 司機資料
  const mockDrivers = [
    { id: 1, name: '王小明', phone: '0912-111-111', vehicle: '豐田 Yaris', licensePlate: 'ABC-1234' },
    { id: 2, name: '李美華', phone: '0923-222-222', vehicle: '本田 Fit', licensePlate: 'DEF-5678' },
    { id: 3, name: '陳建宏', phone: '0934-333-333', vehicle: '日產 March', licensePlate: 'GHI-9012' },
    { id: 4, name: '黃佳蓉', phone: '0945-444-444', vehicle: '三菱 Colt Plus', licensePlate: 'JKL-3456' },
    { id: 5, name: '何俊傑', phone: '0956-555-555', vehicle: '馬自達 Mazda2', licensePlate: 'MNO-7890' },
  ]

  // Mock 行程資料
  const mockSchedules = {
    1: [
      { date: '2025-11-22', time: '14:30', passenger: '張三', from: '台北車站', to: '台北101', status: '已確認' },
      { date: '2025-11-23', time: '09:00', passenger: '李四', from: '內湖', to: '松山機場', status: '已確認' },
      { date: '2025-11-23', time: '15:30', passenger: '王五', from: '新光三越', to: '台大醫院', status: '已確認' },
      { date: '2025-11-24', time: '10:00', passenger: '陳六', from: '南京復興', to: '忠孝敦化', status: '已確認' },
    ],
    2: [
      { date: '2025-11-22', time: '15:00', passenger: '黃七', from: '火車站', to: '首都飯店', status: '已確認' },
      { date: '2025-11-23', time: '11:00', passenger: '林八', from: '東門站', to: '信義誠品', status: '已確認' },
    ],
    3: [
      { date: '2025-11-22', time: '16:30', passenger: '張九', from: '忠孝復興', to: '南京復興', status: '已確認' },
      { date: '2025-11-24', time: '14:00', passenger: '李十', from: '永康街', to: '市政府', status: '待確認' },
      { date: '2025-11-25', time: '09:30', passenger: '王十一', from: '中山', to: '濱江', status: '已確認' },
    ],
    4: [
      { date: '2025-11-23', time: '13:00', passenger: '陳十二', from: '西門町', to: '龍山寺', status: '已確認' },
    ],
    5: [
      { date: '2025-11-22', time: '17:00', passenger: '黃十三', from: '大安森林公園', to: '公館', status: '已確認' },
      { date: '2025-11-24', time: '11:30', passenger: '林十四', from: '信義路', to: '寧夏夜市', status: '已確認' },
      { date: '2025-11-24', time: '19:00', passenger: '張十五', from: '南京東路', to: '饒河街', status: '已確認' },
      { date: '2025-11-25', time: '14:30', passenger: '李十六', from: '光復南路', to: '人民公園', status: '待確認' },
    ],
  }

  useEffect(() => {
    fetchDrivers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchDrivers() {
    setLoading(true)
    setError(null)
    try {
      setTimeout(() => {
        setDrivers(mockDrivers)
        setSelectedDriver(mockDrivers[0])
        setLoading(false)
      }, 500)
    } catch (err) {
      console.error('Error fetching drivers:', err)
      setError('載入司機列表失敗，請稍後再試')
      setLoading(false)
    }
  }

  // 獲取月份的日期
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  // 獲取月份的第一天是星期幾
  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  // 上一個月
  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))
  }

  // 下一個月
  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))
  }

  // 獲取該日期的行程
  const getSchedulesForDate = (date) => {
    if (!selectedDriver) return []
    const schedules = mockSchedules[selectedDriver.id] || []
    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`
    return schedules.filter(s => s.date === dateStr)
  }

  // 生成日歷
  const generateCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth)
    const firstDay = getFirstDayOfMonth(currentMonth)
    const days = []

    // 前面空白天數
    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }

    // 月份的天數
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i)
    }

    return days
  }

  const calendarDays = generateCalendar()
  const monthName = currentMonth.toLocaleString('zh-TW', { year: 'numeric', month: 'long' })

  if (loading) {
    return (
      <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-blue-600"></div>
          <p className="mt-4 text-slate-600">載入中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        {/* 標題 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">司機行程管理</h1>
          <p className="mt-2 text-lg text-slate-600">查看各司機的行程日程表</p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-4">
          {/* 司機列表 */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">司機列表</h2>
            <div className="space-y-2">
              {drivers.map((driver) => (
                <button
                  key={driver.id}
                  onClick={() => setSelectedDriver(driver)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                    selectedDriver?.id === driver.id
                      ? 'bg-blue-100 text-blue-900 border border-blue-300'
                      : 'bg-slate-50 text-slate-900 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <p className="font-semibold">{driver.name}</p>
                  <p className="text-xs text-slate-600">{driver.licensePlate}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 日歷和行程 */}
          <div className="lg:col-span-3 space-y-6">
            {selectedDriver && (
              <>
                {/* 司機信息卡 */}
                <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-xl font-semibold text-slate-900 mb-4">{selectedDriver.name} 的行程</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-slate-600">電話</p>
                      <p className="font-medium text-slate-900">{selectedDriver.phone}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">車輛</p>
                      <p className="font-medium text-slate-900">{selectedDriver.vehicle}</p>
                    </div>
                  </div>
                </div>

                {/* 日歷 */}
                <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                  {/* 月份導航 */}
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-900">{monthName}</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={handlePrevMonth}
                        className="px-3 py-1 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        ← 上個月
                      </button>
                      <button
                        onClick={handleNextMonth}
                        className="px-3 py-1 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        下個月 →
                      </button>
                    </div>
                  </div>

                  {/* 星期標題 */}
                  <div className="mb-2 grid grid-cols-7 gap-2 text-center text-sm font-semibold text-slate-600">
                    <div>日</div>
                    <div>一</div>
                    <div>二</div>
                    <div>三</div>
                    <div>四</div>
                    <div>五</div>
                    <div>六</div>
                  </div>

                  {/* 日期網格 */}
                  <div className="grid grid-cols-7 gap-2">
                    {calendarDays.map((day, index) => {
                      if (day === null) {
                        return <div key={`empty-${index}`} className="aspect-square"></div>
                      }

                      const schedules = getSchedulesForDate(day)
                      const hasSchedule = schedules.length > 0

                      return (
                        <div
                          key={day}
                          className={`aspect-square rounded-lg border-2 p-2 text-center flex flex-col items-center justify-center cursor-pointer transition-colors ${
                            hasSchedule
                              ? 'border-blue-400 bg-blue-50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <p className="text-sm font-semibold text-slate-900">{day}</p>
                          {hasSchedule && (
                            <p className="text-xs text-blue-700 font-medium mt-1">
                              {schedules.length} 趟
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* 行程列表 */}
                <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="mb-4 text-lg font-semibold text-slate-900">本月行程</h3>
                  {mockSchedules[selectedDriver.id]?.length === 0 ? (
                    <p className="text-slate-600">暫無行程</p>
                  ) : (
                    <div className="space-y-3">
                      {mockSchedules[selectedDriver.id]?.map((schedule, idx) => (
                        <div
                          key={idx}
                          className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <p className="font-semibold text-slate-900">
                                {schedule.date} {schedule.time}
                              </p>
                              <p className="text-sm text-slate-600">乘客：{schedule.passenger}</p>
                            </div>
                            <span
                              className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                schedule.status === '已確認'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {schedule.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <span>📍 {schedule.from}</span>
                            <span className="text-slate-400">→</span>
                            <span>📍 {schedule.to}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} CarGo. All rights reserved.
      </footer>
    </div>
  )
}

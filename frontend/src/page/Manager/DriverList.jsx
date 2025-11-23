import React, { useState, useEffect } from 'react'

export default function DriverList() {
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterStatus, setFilterStatus] = useState('全部')
  const [searchQuery, setSearchQuery] = useState('')

  // Mock 資料
  const mockDrivers = [
    {
      id: 1,
      name: '王小明',
      phone: '0912-345-678',
      status: '空閒中',
      vehicle: '豐田 Yaris',
      licensePlate: 'ABC-1234',
      rating: 4.8,
      completedTrips: 245,
      totalEarnings: 15000,
      joinDate: '2023-03-15',
      lastActive: '2025-11-22 14:30',
    },
    {
      id: 2,
      name: '李美華',
      phone: '0923-456-789',
      status: '載客中',
      vehicle: '本田 Fit',
      licensePlate: 'DEF-5678',
      rating: 4.9,
      completedTrips: 328,
      totalEarnings: 21500,
      joinDate: '2022-08-20',
      lastActive: '2025-11-22 14:25',
    },
    {
      id: 3,
      name: '陳建宏',
      phone: '0934-567-890',
      status: '空閒中',
      vehicle: '日產 March',
      licensePlate: 'GHI-9012',
      rating: 4.5,
      completedTrips: 187,
      totalEarnings: 12300,
      joinDate: '2023-11-10',
      lastActive: '2025-11-22 13:45',
    },
    {
      id: 4,
      name: '黃佳蓉',
      phone: '0945-678-901',
      status: '離線',
      vehicle: '三菱 Colt Plus',
      licensePlate: 'JKL-3456',
      rating: 4.6,
      completedTrips: 156,
      totalEarnings: 10200,
      joinDate: '2024-02-05',
      lastActive: '2025-11-21 18:20',
    },
    {
      id: 5,
      name: '何俊傑',
      phone: '0956-789-012',
      status: '空閒中',
      vehicle: '馬自達 Mazda2',
      licensePlate: 'MNO-7890',
      rating: 4.7,
      completedTrips: 291,
      totalEarnings: 19000,
      joinDate: '2022-12-01',
      lastActive: '2025-11-22 15:10',
    },
    {
      id: 6,
      name: '謝宜璉',
      phone: '0967-890-123',
      status: '載客中',
      vehicle: '福特 Fiesta',
      licensePlate: 'PQR-1234',
      rating: 4.4,
      completedTrips: 103,
      totalEarnings: 6800,
      joinDate: '2024-06-12',
      lastActive: '2025-11-22 14:50',
    },
  ]

  useEffect(() => {
    fetchDrivers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchDrivers() {
    setLoading(true)
    setError(null)
    try {
      // 實際的 API 應該是這樣：
      // const response = await axios.get('http://127.0.0.1:8000/api/drivers/')
      // setDrivers(response.data)

      // 目前使用 mock 資料
      setTimeout(() => {
        setDrivers(mockDrivers)
        setLoading(false)
      }, 500)
    } catch (err) {
      console.error('Error fetching drivers:', err)
      setError('載入司機列表失敗，請稍後再試')
      setLoading(false)
    }
  }

  // 篩選資料
  const filteredDrivers = drivers.filter(driver => {
    const matchStatus = filterStatus === '全部' || driver.status === filterStatus
    const matchSearch = 
      driver.name.includes(searchQuery) ||
      driver.phone.includes(searchQuery) ||
      driver.licensePlate.includes(searchQuery)
    return matchStatus && matchSearch
  })

  // 狀態顏色
  const getStatusColor = (status) => {
    switch (status) {
      case '空閒中':
        return 'bg-emerald-100 text-emerald-700 border-emerald-300'
      case '載客中':
        return 'bg-blue-100 text-blue-700 border-blue-300'
      case '離線':
        return 'bg-slate-100 text-slate-700 border-slate-300'
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300'
    }
  }

  // 狀態圓點
  const getStatusDot = (status) => {
    switch (status) {
      case '空閒中':
        return 'bg-emerald-500'
      case '載客中':
        return 'bg-blue-500'
      case '離線':
        return 'bg-slate-400'
      default:
        return 'bg-slate-400'
    }
  }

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
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">司機管理</h1>
          <p className="mt-2 text-lg text-slate-600">實時查看所有司機的狀態和表現</p>
        </div>

        {/* 搜尋和篩選 */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <input
              type="text"
              placeholder="搜尋司機名稱、電話或車牌..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            >
              <option value="全部">全部狀態</option>
              <option value="空閒中">空閒中</option>
              <option value="載客中">載客中</option>
              <option value="離線">離線</option>
            </select>
          </div>
          <div className="flex items-center justify-end">
            <button
              onClick={fetchDrivers}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              🔄 重新整理
            </button>
          </div>
        </div>

        {/* 統計卡片 */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-600">總司機數</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{drivers.length}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-600">空閒中</p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">
              {drivers.filter(d => d.status === '空閒中').length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-600">載客中</p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {drivers.filter(d => d.status === '載客中').length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-600">離線</p>
            <p className="mt-2 text-3xl font-bold text-slate-600">
              {drivers.filter(d => d.status === '離線').length}
            </p>
          </div>
        </div>

        {/* 錯誤訊息 */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* 司機列表 */}
        {filteredDrivers.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-600">找不到符合條件的司機</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredDrivers.map((driver) => (
              <div
                key={driver.id}
                className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
                  {/* 基本信息 */}
                  <div className="flex items-start gap-3">
                    <div className={`mt-1 h-3 w-3 rounded-full shrink-0 ${getStatusDot(driver.status)}`}></div>
                    <div>
                      <p className="font-semibold text-slate-900">{driver.name}</p>
                      <p className="text-sm text-slate-600">{driver.phone}</p>
                      <p className="mt-1 text-xs text-slate-500">ID: {driver.id}</p>
                    </div>
                  </div>

                  {/* 車輛信息 */}
                  <div>
                    <p className="text-sm font-medium text-slate-600">車輛</p>
                    <p className="mt-1 font-medium text-slate-900">{driver.vehicle}</p>
                    <p className="text-sm text-slate-600">{driver.licensePlate}</p>
                  </div>

                  {/* 狀態 */}
                  <div>
                    <p className="text-sm font-medium text-slate-600">狀態</p>
                    <div className="mt-1">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold border ${getStatusColor(driver.status)}`}>
                        {driver.status}
                      </span>
                    </div>
                  </div>

                  {/* 完成行程 */}
                  <div>
                    <p className="text-sm font-medium text-slate-600">完成行程</p>
                    <p className="mt-1 text-lg font-bold text-slate-900">{driver.completedTrips}</p>
                  </div>

                  {/* 時間信息 */}
                  <div>
                    <p className="text-sm font-medium text-slate-600">加入日期</p>
                    <p className="mt-1 text-sm text-slate-900">{driver.joinDate}</p>
                    <p className="mt-2 text-xs text-slate-500">最後活動: {driver.lastActive}</p>
                  </div>
                </div>

                {/* 操作按鈕 */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
                  <button className="text-sm px-3 py-1 rounded-md border border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors">
                    查看詳情
                  </button>
                  <button className="text-sm px-3 py-1 rounded-md border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors">
                    聯繫司機
                  </button>
                  <button className="text-sm px-3 py-1 rounded-md border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors">
                    查看行程歷史
                  </button>
                  <button className="text-sm px-3 py-1 rounded-md border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors">
                    更多
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} CarGo. All rights reserved.
      </footer>
    </div>
  )
}

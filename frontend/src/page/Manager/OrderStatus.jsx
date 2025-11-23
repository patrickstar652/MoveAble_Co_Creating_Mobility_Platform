import React, { useState, useEffect } from 'react'

export default function OrderStatus() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterStatus, setFilterStatus] = useState('全部')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('全部')

  // Mock 資料
  const mockOrders = [
    {
      id: 'RES-001',
      passengerName: '張三',
      passengerPhone: '0912-345-678',
      driverName: '王小明',
      driverPhone: '0912-111-111',
      pickupLocation: '台北車站東三門',
      dropoffLocation: '台北101',
      dateTime: '2025-11-22 14:30',
      status: '預約成功',
      serviceType: '復康',
      specialRequests: '需要輪椅空間',
      createdAt: '2025-11-22 10:15',
      confirmedAt: '2025-11-22 10:20',
    },
    {
      id: 'RES-002',
      passengerName: '李四',
      passengerPhone: '0923-456-789',
      driverName: '李美華',
      driverPhone: '0923-222-222',
      pickupLocation: '內湖科技園區',
      dropoffLocation: '松山機場',
      dateTime: '2025-11-22 15:00',
      status: '預約中',
      serviceType: '長照',
      specialRequests: '插管',
      createdAt: '2025-11-22 14:45',
      confirmedAt: null,
    },
    {
      id: 'RES-003',
      passengerName: '王五',
      passengerPhone: '0934-567-890',
      driverName: '陳建宏',
      driverPhone: '0934-333-333',
      pickupLocation: '新光三越',
      dropoffLocation: '台大醫院',
      dateTime: '2025-11-22 16:30',
      status: '預約成功',
      serviceType: '自費',
      specialRequests: '',
      createdAt: '2025-11-22 11:30',
      confirmedAt: '2025-11-22 11:35',
    },
    {
      id: 'RES-004',
      passengerName: '陳六',
      passengerPhone: '0945-678-901',
      driverName: '-',
      driverPhone: '-',
      pickupLocation: '南京復興站',
      dropoffLocation: '忠孝敦化站',
      dateTime: '2025-11-22 17:00',
      status: '預約中',
      serviceType: '復康',
      specialRequests: '爬梯機',
      createdAt: '2025-11-22 15:20',
      confirmedAt: null,
    },
    {
      id: 'RES-005',
      passengerName: '黃七',
      passengerPhone: '0956-789-012',
      driverName: '何俊傑',
      driverPhone: '0956-444-444',
      pickupLocation: '火車站前',
      dropoffLocation: '首都飯店',
      dateTime: '2025-11-21 18:00',
      status: '預約成功',
      serviceType: '長照',
      specialRequests: '需要輪椅空間、插管',
      createdAt: '2025-11-21 16:45',
      confirmedAt: '2025-11-21 16:50',
    },
    {
      id: 'RES-006',
      passengerName: '林八',
      passengerPhone: '0967-890-123',
      driverName: '-',
      driverPhone: '-',
      pickupLocation: '東門站',
      dropoffLocation: '信義誠品',
      dateTime: '2025-11-23 09:00',
      status: '預約中',
      serviceType: '自費',
      specialRequests: '',
      createdAt: '2025-11-22 16:00',
      confirmedAt: null,
    },
  ]

  useEffect(() => {
    fetchOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchOrders() {
    setLoading(true)
    setError(null)
    try {
      // 實際的 API 應該是這樣：
      // const response = await axios.get('http://127.0.0.1:8000/api/reservation/')
      // setOrders(response.data)

      // 目前使用 mock 資料
      setTimeout(() => {
        setOrders(mockOrders)
        setLoading(false)
      }, 500)
    } catch (err) {
      console.error('Error fetching orders:', err)
      setError('載入訂單列表失敗，請稍後再試')
      setLoading(false)
    }
  }

  // 篩選資料
  const filteredOrders = orders.filter(order => {
    const matchStatus = filterStatus === '全部' || order.status === filterStatus
    const matchSearch =
      order.id.includes(searchQuery) ||
      order.passengerName.includes(searchQuery) ||
      order.passengerPhone.includes(searchQuery) ||
      order.driverName.includes(searchQuery) ||
      order.pickupLocation.includes(searchQuery) ||
      order.dropoffLocation.includes(searchQuery)

    let matchDate = true
    if (dateFilter === '今日') {
      const today = new Date().toISOString().split('T')[0]
      matchDate = order.dateTime.startsWith(today)
    } else if (dateFilter === '明日') {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const tomorrowStr = tomorrow.toISOString().split('T')[0]
      matchDate = order.dateTime.startsWith(tomorrowStr)
    }

    return matchStatus && matchSearch && matchDate
  })

  // 狀態顏色
  const getStatusColor = (status) => {
    switch (status) {
      case '預約成功':
        return 'bg-emerald-100 text-emerald-700 border-emerald-300'
      case '預約中':
        return 'bg-amber-100 text-amber-700 border-amber-300'
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300'
    }
  }

  // 服務類型顏色
  const getServiceTypeColor = (type) => {
    switch (type) {
      case '復康':
        return 'bg-emerald-50 text-emerald-700'
      case '長照':
        return 'bg-blue-50 text-blue-700'
      case '自費':
        return 'bg-amber-50 text-amber-700'
      default:
        return 'bg-slate-50 text-slate-700'
    }
  }

  // 統計數據
  const stats = {
    total: orders.length,
    confirmed: orders.filter(o => o.status === '預約成功').length,
    pending: orders.filter(o => o.status === '預約中').length,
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
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">訂單管理</h1>
          <p className="mt-2 text-lg text-slate-600">查看和管理所有預約訂單</p>
        </div>

        {/* 統計卡片 */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-600">總訂單數</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-600">預約成功</p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">{stats.confirmed}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-600">預約中</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">{stats.pending}</p>
          </div>
        </div>

        {/* 搜尋和篩選 */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <input
              type="text"
              placeholder="搜尋訂單 ID、乘客、司機..."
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
              <option value="預約成功">預約成功</option>
              <option value="預約中">預約中</option>
            </select>
          </div>
          <div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            >
              <option value="全部">所有日期</option>
              <option value="今日">今日</option>
              <option value="明日">明日</option>
            </select>
          </div>
          <div className="flex items-center justify-end">
            <button
              onClick={fetchOrders}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              🔄 重新整理
            </button>
          </div>
        </div>

        {/* 錯誤訊息 */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* 訂單列表 */}
        {filteredOrders.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-600">找不到符合條件的訂單</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-lg border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow overflow-hidden"
              >
                {/* 訂單頭部 */}
                <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{order.id}</p>
                      <p className="text-sm text-slate-600">建立時間：{order.createdAt}</p>
                    </div>
                    <span className={`inline-block rounded-full px-4 py-1 text-sm font-semibold border ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* 訂單內容 */}
                <div className="p-6">
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {/* 乘客信息 */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">乘客信息</p>
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-900">{order.passengerName}</p>
                        <p className="text-sm text-slate-600">{order.passengerPhone}</p>
                      </div>
                    </div>

                    {/* 司機信息 */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">指派司機</p>
                      <div className="space-y-1">
                        <p className={`font-semibold ${order.driverName === '-' ? 'text-slate-400' : 'text-slate-900'}`}>
                          {order.driverName}
                        </p>
                        <p className={`text-sm ${order.driverPhone === '-' ? 'text-slate-400' : 'text-slate-600'}`}>
                          {order.driverPhone}
                        </p>
                      </div>
                    </div>

                    {/* 行程時間 */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">行程時間</p>
                      <p className="font-semibold text-slate-900">{order.dateTime}</p>
                    </div>

                    {/* 上車地點 */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">上車地點</p>
                      <p className="text-slate-900">{order.pickupLocation}</p>
                    </div>

                    {/* 下車地點 */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">下車地點</p>
                      <p className="text-slate-900">{order.dropoffLocation}</p>
                    </div>

                    {/* 服務類型 */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">服務類型</p>
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getServiceTypeColor(order.serviceType)}`}>
                        {order.serviceType}
                      </span>
                    </div>
                  </div>

                  {/* 特殊需求 */}
                  {order.specialRequests && (
                    <div className="mt-4 border-t border-slate-200 pt-4">
                      <p className="text-sm font-medium text-slate-600 mb-2">特殊需求</p>
                      <p className="text-slate-900">{order.specialRequests}</p>
                    </div>
                  )}

                  {/* 確認時間 */}
                  {order.confirmedAt && (
                    <div className="mt-4 border-t border-slate-200 pt-4">
                      <p className="text-sm text-slate-600">
                        確認時間：<span className="font-semibold text-slate-900">{order.confirmedAt}</span>
                      </p>
                    </div>
                  )}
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

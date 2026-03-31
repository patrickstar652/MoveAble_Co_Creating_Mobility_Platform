import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Clock,
  User,
  Phone,
  MapPin,
  Car,
  CheckCircle,
  X,
  Search,
  UserCheck,
  RefreshCw,
  ChevronRight,
  Calendar,
  Filter,
  Users,
  ClipboardList,
  Settings
} from 'lucide-react';

const STATUS_MAP = {
  pending: "尋找司機中",
  scheduled: "預約成功",
  en_route: "司機前往中",
  arrived: "抵達上車地點",
  in_progress: "行程進行中",
  completed: "已完成",
  cancelled: "已取消",
  abandoned: "無車可派",
};

export default function OrderStatus() {
  // Tab State
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'assignment'

  // Overview State (原本的訂單總覽)
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('全部');

  // Assignment State (協調指派)
  const [drivers, setDrivers] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [assignmentSuccess, setAssignmentSuccess] = useState(false);
  const [driverSearch, setDriverSearch] = useState('');
  const [filterGroup, setFilterGroup] = useState('all');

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
      status: 'scheduled',
      serviceType: '復康',
      specialRequests: '需要輪椅空間',
      createdAt: '2025-11-22 10:15',
      confirmedAt: '2025-11-22 10:20',
      waitingMinutes: 0,
    },
    {
      id: 'RES-002',
      passengerName: '李四',
      passengerPhone: '0923-456-789',
      driverName: '-',
      driverPhone: '-',
      pickupLocation: '內湖科技園區',
      dropoffLocation: '松山機場',
      dateTime: '2025-11-22 15:00',
      status: 'pending',
      serviceType: '長照',
      specialRequests: '插管',
      createdAt: '2025-11-22 14:45',
      confirmedAt: null,
      waitingMinutes: 245, // 超過 4 小時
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
      status: 'scheduled',
      serviceType: '自費',
      specialRequests: '',
      createdAt: '2025-11-22 11:30',
      confirmedAt: '2025-11-22 11:35',
      waitingMinutes: 0,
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
      status: 'pending',
      serviceType: '復康',
      specialRequests: '爬梯機',
      createdAt: '2025-11-22 15:20',
      confirmedAt: null,
      waitingMinutes: 180, // 超過 3 小時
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
      status: 'scheduled',
      serviceType: '長照',
      specialRequests: '需要輪椅空間、插管',
      createdAt: '2025-11-21 16:45',
      confirmedAt: '2025-11-21 16:50',
      waitingMinutes: 0,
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
      status: 'pending',
      serviceType: '自費',
      specialRequests: '',
      createdAt: '2025-11-22 16:00',
      confirmedAt: null,
      waitingMinutes: 15,
    },
  ];

  const mockDrivers = [
    { id: 1, name: '王小明', phone: '0912-111-111', group: 'A組', status: '服務中', currentTrips: 2, vehicleType: '復康巴士' },
    { id: 2, name: '李美華', phone: '0923-222-222', group: 'A組', status: '空閒中', currentTrips: 0, vehicleType: '復康巴士' },
    { id: 3, name: '陳建宏', phone: '0934-333-333', group: 'B組', status: '空閒中', currentTrips: 0, vehicleType: '長照專車' },
    { id: 4, name: '何俊傑', phone: '0956-444-444', group: 'B組', status: '空閒中', currentTrips: 1, vehicleType: '復康巴士' },
    { id: 5, name: '林小玲', phone: '0967-555-555', group: 'C組', status: '休息中', currentTrips: 0, vehicleType: '自費接送' },
    { id: 6, name: '張大衛', phone: '0978-666-666', group: 'C組', status: '空閒中', currentTrips: 0, vehicleType: '復康巴士' },
  ];

  useEffect(() => {
    fetchOrders();
  }, []);

  async function fetchOrders() {
    setLoading(true);
    setError(null);
    try {
      setTimeout(() => {
        setOrders(mockOrders);
        setDrivers(mockDrivers);
        setLoading(false);
      }, 500);
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError('載入訂單列表失敗，請稍後再試');
      setLoading(false);
    }
  }

  // 篩選資料 (Overview)
  const filteredOrders = orders.filter(order => {
    const matchStatus = filterStatus === '全部' || order.status === filterStatus;
    const matchSearch =
      order.id.includes(searchQuery) ||
      order.passengerName.includes(searchQuery) ||
      order.passengerPhone.includes(searchQuery) ||
      order.driverName.includes(searchQuery) ||
      order.pickupLocation.includes(searchQuery) ||
      order.dropoffLocation.includes(searchQuery);

    let matchDate = true;
    if (dateFilter === '今日') {
      const today = new Date().toISOString().split('T')[0];
      matchDate = order.dateTime.startsWith(today);
    } else if (dateFilter === '明日') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      matchDate = order.dateTime.startsWith(tomorrowStr);
    }

    return matchStatus && matchSearch && matchDate;
  });

  // Helper Functions
  const isOrderOverdue = (order) => order.waitingMinutes >= 30 && order.status === 'pending';

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-emerald-100 text-emerald-700 border-emerald-300';
      case 'pending':
        return 'bg-amber-100 text-amber-700 border-amber-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const getServiceTypeColor = (type) => {
    switch (type) {
      case '復康':
        return 'bg-emerald-50 text-emerald-700';
      case '長照':
        return 'bg-blue-50 text-blue-700';
      case '自費':
        return 'bg-amber-50 text-amber-700';
      default:
        return 'bg-slate-50 text-slate-700';
    }
  };

  // Assignment Functions
  const handleOpenAssignModal = (order) => {
    setSelectedOrder(order);
    setSelectedDriver(null);
    setIsModalOpen(true);
    setAssignmentSuccess(false);
  };

  const handleConfirmAssign = () => {
    if (!selectedDriver || !selectedOrder) return;

    setAssignmentSuccess(true);

    setTimeout(() => {
      setOrders(prev => prev.map(order =>
        order.id === selectedOrder.id
          ? { ...order, status: 'scheduled', driverName: selectedDriver.name, driverPhone: selectedDriver.phone, waitingMinutes: 0 }
          : order
      ));
      setTimeout(() => {
        setIsModalOpen(false);
        setSelectedOrder(null);
        setSelectedDriver(null);
        setAssignmentSuccess(false);
      }, 1500);
    }, 500);
  };

  const filteredDrivers = drivers.filter(driver => {
    const matchSearch = driver.name.includes(driverSearch) || driver.phone.includes(driverSearch);
    const matchGroup = filterGroup === 'all' || driver.group === filterGroup;
    return matchSearch && matchGroup;
  });

  const groups = [...new Set(drivers.map(d => d.group))];

  // Stats
  const stats = {
    total: orders.length,
    confirmed: orders.filter(o => o.status === 'scheduled').length,
    pending: orders.filter(o => o.status === 'pending').length,
    overdue: orders.filter(isOrderOverdue).length,
    availableDrivers: drivers.filter(d => d.status === '空閒中').length,
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-blue-600"></div>
          <p className="mt-4 text-slate-600">載入中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white">
      <main className="mx-auto max-w-7xl px-6 py-10">
        {/* 標題區 */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">訂單管理</h1>
          <p className="mt-2 text-slate-600">查看所有訂單狀態，並處理需要協調指派的異常訂單</p>
        </div>

        {/* Tab 切換 */}
        <div className="mb-8">
          <div className="inline-flex bg-slate-100 p-1.5 rounded-xl gap-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'overview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              <ClipboardList size={18} />
              訂單總覽
            </button>
            <button
              onClick={() => setActiveTab('assignment')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'assignment'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
                } ${stats.overdue > 0 ? 'relative' : ''}`}
            >
              <Settings size={18} />
              協調指派
              {stats.overdue > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                  {stats.overdue}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ==================== 訂單總覽 Tab ==================== */}
        {activeTab === 'overview' && (
          <div className="animate-in fade-in slide-in-from-left-4 duration-300">
            {/* 統計卡片 */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-slate-600">總訂單數</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-slate-600">預約成功</p>
                <p className="mt-2 text-3xl font-bold text-emerald-600">{stats.confirmed}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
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
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="全部">全部狀態</option>
                  <option value="scheduled">{STATUS_MAP.scheduled}</option>
                  <option value="pending">{STATUS_MAP.pending}</option>
                </select>
              </div>
              <div>
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="全部">所有日期</option>
                  <option value="今日">今日</option>
                  <option value="明日">明日</option>
                </select>
              </div>
              <div className="flex items-center justify-end">
                <button
                  onClick={fetchOrders}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                >
                  <RefreshCw size={16} />
                  重新整理
                </button>
              </div>
            </div>

            {/* 錯誤訊息 */}
            {error && (
              <div className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
                {error}
              </div>
            )}

            {/* 訂單列表 */}
            {filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <p className="text-slate-600">找不到符合條件的訂單</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className={`rounded-xl border bg-white shadow-sm hover:shadow-md transition-shadow overflow-hidden ${isOrderOverdue(order) ? 'border-red-200 bg-red-50/30' : 'border-slate-200'
                      }`}
                  >
                    {/* 訂單頭部 */}
                    <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          <p className="font-bold text-slate-900">{order.id}</p>
                          {isOrderOverdue(order) && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold animate-pulse">
                              <AlertTriangle size={12} />
                              等待 {Math.floor(order.waitingMinutes / 60)}h {order.waitingMinutes % 60}m
                            </span>
                          )}
                          <p className="text-sm text-slate-600">建立時間：{order.createdAt}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`inline-block rounded-full px-4 py-1 text-sm font-semibold border ${getStatusColor(order.status)}`}>
                            {STATUS_MAP[order.status] || order.status}
                          </span>
                          {order.status === 'pending' && (
                            <button
                              onClick={() => {
                                setActiveTab('assignment');
                                setTimeout(() => handleOpenAssignModal(order), 100);
                              }}
                              className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors"
                            >
                              指派
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 訂單內容 */}
                    <div className="p-6">
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-sm font-medium text-slate-600 mb-2">乘客信息</p>
                          <div className="space-y-1">
                            <p className="font-semibold text-slate-900">{order.passengerName}</p>
                            <p className="text-sm text-slate-600">{order.passengerPhone}</p>
                          </div>
                        </div>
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
                        <div>
                          <p className="text-sm font-medium text-slate-600 mb-2">行程時間</p>
                          <p className="font-semibold text-slate-900">{order.dateTime}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-600 mb-2">上車地點</p>
                          <p className="text-slate-900">{order.pickupLocation}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-600 mb-2">下車地點</p>
                          <p className="text-slate-900">{order.dropoffLocation}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-600 mb-2">服務類型</p>
                          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getServiceTypeColor(order.serviceType)}`}>
                            {order.serviceType}
                          </span>
                        </div>
                      </div>

                      {order.specialRequests && (
                        <div className="mt-4 border-t border-slate-200 pt-4">
                          <p className="text-sm font-medium text-slate-600 mb-2">特殊需求</p>
                          <p className="text-slate-900">{order.specialRequests}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== 協調指派 Tab ==================== */}
        {activeTab === 'assignment' && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-300">
            {/* 警示統計區 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className={`rounded-2xl p-6 border ${stats.overdue > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stats.overdue > 0 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-400'}`}>
                    <AlertTriangle size={24} />
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${stats.overdue > 0 ? 'text-red-600' : 'text-slate-500'}`}>需立即處理</p>
                    <p className={`text-3xl font-bold ${stats.overdue > 0 ? 'text-red-700' : 'text-slate-400'}`}>{stats.overdue}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl p-6 bg-amber-50 border border-amber-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Clock size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-amber-600">預約中</p>
                    <p className="text-3xl font-bold text-amber-700">{stats.pending}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl p-6 bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <UserCheck size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-emerald-600">空閒司機</p>
                    <p className="text-3xl font-bold text-emerald-700">{stats.availableDrivers}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 待處理訂單列表 */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <Calendar size={18} />
                  待處理訂單
                </h2>
                <button onClick={fetchOrders} className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
                  <RefreshCw size={14} />
                  重新整理
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {orders.filter(o => o.status === 'pending').length === 0 ? (
                  <div className="p-12 text-center">
                    <CheckCircle size={48} className="mx-auto text-emerald-400 mb-4" />
                    <p className="text-slate-600 font-medium">目前沒有待處理的訂單</p>
                  </div>
                ) : (
                  orders.filter(o => o.status === 'pending').map(order => (
                    <div
                      key={order.id}
                      className={`p-6 hover:bg-slate-50 transition-colors ${isOrderOverdue(order) ? 'bg-red-50/50' : ''}`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <span className="font-mono font-bold text-slate-900">{order.id}</span>
                            {isOrderOverdue(order) ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold animate-pulse">
                                <AlertTriangle size={12} />
                                等待 {Math.floor(order.waitingMinutes / 60)}h {order.waitingMinutes % 60}m
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                                <Clock size={12} />
                                等待 {order.waitingMinutes}m
                              </span>
                            )}
                            <span className={`px-2 py-1 rounded text-xs font-semibold ${getServiceTypeColor(order.serviceType)}`}>
                              {order.serviceType}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div className="flex items-start gap-2">
                              <User size={16} className="text-slate-400 mt-0.5 shrink-0" />
                              <div>
                                <p className="font-semibold text-slate-900">{order.passengerName}</p>
                                <p className="text-slate-500">{order.passengerPhone}</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <MapPin size={16} className="text-slate-400 mt-0.5 shrink-0" />
                              <div>
                                <p className="text-slate-500">從</p>
                                <p className="font-medium text-slate-900">{order.pickupLocation}</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <MapPin size={16} className="text-blue-500 mt-0.5 shrink-0" />
                              <div>
                                <p className="text-slate-500">到</p>
                                <p className="font-medium text-slate-900">{order.dropoffLocation}</p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 text-sm text-slate-500">
                            <span className="font-medium">預約時間：</span>{order.dateTime}
                          </div>
                        </div>

                        <div className="lg:ml-auto">
                          <button
                            onClick={() => handleOpenAssignModal(order)}
                            className={`w-full lg:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-white shadow-lg transition-all active:scale-95 ${isOrderOverdue(order)
                              ? 'bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 shadow-red-200'
                              : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-blue-200'
                              }`}
                          >
                            <UserCheck size={18} />
                            協調指派
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==================== 司機選擇 Modal ==================== */}
      {isModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !assignmentSuccess && setIsModalOpen(false)}
          />

          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden animate-in zoom-in-95 fade-in duration-300">

            {assignmentSuccess && (
              <div className="absolute inset-0 bg-emerald-500 z-20 flex flex-col items-center justify-center text-white animate-in fade-in duration-300">
                <CheckCircle size={64} className="mb-4 animate-bounce" />
                <p className="text-2xl font-bold">指派成功！</p>
                <p className="text-emerald-100 mt-2">訂單狀態已更新為「{STATUS_MAP.scheduled}」</p>
              </div>
            )}

            <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">協調指派司機</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    訂單 <span className="font-mono font-semibold">{selectedOrder.id}</span> · {selectedOrder.passengerName}
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="px-6 py-4 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-amber-600" />
                  <span className="text-slate-700">{selectedOrder.pickupLocation}</span>
                </div>
                <span className="text-slate-300">→</span>
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-blue-600" />
                  <span className="text-slate-700">{selectedOrder.dropoffLocation}</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-b border-slate-100 bg-white">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="搜尋司機姓名或電話..."
                    value={driverSearch}
                    onChange={(e) => setDriverSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilterGroup('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filterGroup === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    全部
                  </button>
                  {groups.map(group => (
                    <button
                      key={group}
                      onClick={() => setFilterGroup(group)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filterGroup === group
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="max-h-[40vh] overflow-y-auto">
              <div className="divide-y divide-slate-100">
                {filteredDrivers.map(driver => (
                  <div
                    key={driver.id}
                    onClick={() => driver.status === '空閒中' && setSelectedDriver(driver)}
                    className={`p-4 flex items-center gap-4 cursor-pointer transition-all ${selectedDriver?.id === driver.id
                      ? 'bg-blue-50 border-l-4 border-blue-500'
                      : driver.status === '空閒中'
                        ? 'hover:bg-slate-50'
                        : 'opacity-50 cursor-not-allowed'
                      }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${selectedDriver?.id === driver.id
                      ? 'border-blue-500 bg-blue-500'
                      : 'border-slate-300'
                      }`}>
                      {selectedDriver?.id === driver.id && (
                        <CheckCircle size={14} className="text-white" />
                      )}
                    </div>

                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${driver.status === '空閒中' ? 'bg-emerald-500' :
                      driver.status === '服務中' ? 'bg-blue-500' :
                        'bg-slate-400'
                      }`}>
                      {driver.name.charAt(0)}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{driver.name}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-semibold">
                          {driver.group}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500">{driver.phone} · {driver.vehicleType}</p>
                    </div>

                    <div className="text-right">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${driver.status === '空閒中' ? 'bg-emerald-100 text-emerald-700' :
                        driver.status === '服務中' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                        {driver.status === '空閒中' && <CheckCircle size={12} />}
                        {driver.status}
                      </span>
                      {driver.currentTrips > 0 && (
                        <p className="text-xs text-slate-400 mt-1">目前 {driver.currentTrips} 趟行程</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                {selectedDriver ? (
                  <span>已選擇：<span className="font-semibold text-slate-900">{selectedDriver.name}</span> ({selectedDriver.group})</span>
                ) : (
                  '請選擇一位空閒司機'
                )}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleConfirmAssign}
                  disabled={!selectedDriver}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold shadow-lg shadow-blue-200 hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  確認指派
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-12 border-t py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} 無障礙行動服務共創平台. All rights reserved.
      </footer>
    </div>
  );
}

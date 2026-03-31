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
    Settings,
    Activity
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

export default function DispatchCenter() {
    // Tab State: 'drivers' | 'orders' | 'assignment'
    const [activeTab, setActiveTab] = useState('drivers');

    // ==================== 共用 State ====================
    const [loading, setLoading] = useState(true);
    const [orders, setOrders] = useState([]);
    const [drivers, setDrivers] = useState([]);

    // ==================== 司機狀態列表 State ====================
    const [filterStatus, setFilterStatus] = useState('全部');
    const [filterRegion, setFilterRegion] = useState('全部');
    const [driverSearch, setDriverSearch] = useState('');

    // ==================== 訂單協調 State ====================
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDriver, setSelectedDriver] = useState(null);
    const [assignmentSuccess, setAssignmentSuccess] = useState(false);
    const [assignDriverSearch, setAssignDriverSearch] = useState('');
    const [filterGroup, setFilterGroup] = useState('all');

    // ==================== Mock 資料 ====================
    const mockDrivers = [
        { id: 1, name: '王小明', phone: '0912-345-678', status: '空閒中', region: '台北市', group: 'A組', vehicleType: '復康巴士', currentTrips: 0 },
        { id: 2, name: '李美華', phone: '0923-456-789', status: '載客中', region: '台北市', group: 'A組', vehicleType: '復康巴士', currentTrips: 1 },
        { id: 3, name: '陳建宏', phone: '0934-567-890', status: '空閒中', region: '新北市', group: 'B組', vehicleType: '長照專車', currentTrips: 0 },
        { id: 4, name: '黃佳蓉', phone: '0945-678-901', status: '離線', region: '新北市', group: 'B組', vehicleType: '復康巴士', currentTrips: 0 },
        { id: 5, name: '何俊傑', phone: '0956-789-012', status: '空閒中', region: '桃園市', group: 'C組', vehicleType: '復康巴士', currentTrips: 0 },
        { id: 6, name: '謝宜璉', phone: '0967-890-123', status: '載客中', region: '桃園市', group: 'C組', vehicleType: '自費接送', currentTrips: 2 },
        { id: 7, name: '林小玲', phone: '0978-901-234', status: '空閒中', region: '台北市', group: 'A組', vehicleType: '長照專車', currentTrips: 0 },
        { id: 8, name: '張大衛', phone: '0989-012-345', status: '空閒中', region: '新北市', group: 'B組', vehicleType: '復康巴士', currentTrips: 0 },
    ];

    const mockOrders = [
        { id: 'RES-001', passengerName: '張三', passengerPhone: '0912-111-111', pickupLocation: '台北車站東三門', dropoffLocation: '台北101', dateTime: '2025-12-25 14:30', status: 'scheduled', serviceType: '復康', waitingMinutes: 0, driverName: '王小明' },
        { id: 'RES-002', passengerName: '李四', passengerPhone: '0923-222-222', pickupLocation: '內湖科技園區', dropoffLocation: '松山機場', dateTime: '2025-12-25 15:00', status: 'pending', serviceType: '長照', waitingMinutes: 245, driverName: '-' },
        { id: 'RES-003', passengerName: '王五', passengerPhone: '0934-333-333', pickupLocation: '新光三越', dropoffLocation: '台大醫院', dateTime: '2025-12-25 16:30', status: 'scheduled', serviceType: '自費', waitingMinutes: 0, driverName: '陳建宏' },
        { id: 'RES-004', passengerName: '陳六', passengerPhone: '0945-444-444', pickupLocation: '南京復興站', dropoffLocation: '忠孝敦化站', dateTime: '2025-12-25 17:00', status: 'pending', serviceType: '復康', waitingMinutes: 180, driverName: '-' },
        { id: 'RES-005', passengerName: '黃七', passengerPhone: '0956-555-555', pickupLocation: '火車站前', dropoffLocation: '首都飯店', dateTime: '2025-12-25 18:00', status: 'scheduled', serviceType: '長照', waitingMinutes: 0, driverName: '何俊傑' },
        { id: 'RES-006', passengerName: '林八', passengerPhone: '0967-666-666', pickupLocation: '東門站', dropoffLocation: '信義誠品', dateTime: '2025-12-26 09:00', status: 'pending', serviceType: '自費', waitingMinutes: 15, driverName: '-' },
    ];

    const regions = ['全部', '台北市', '新北市', '桃園市'];
    const groups = [...new Set(mockDrivers.map(d => d.group))];

    useEffect(() => {
        setLoading(true);
        setTimeout(() => {
            setDrivers(mockDrivers);
            setOrders(mockOrders);
            setLoading(false);
        }, 500);
    }, []);

    // ==================== Helper Functions ====================
    const isOrderOverdue = (order) => order.waitingMinutes >= 30 && order.status === 'pending';

    const getStatusColor = (status) => {
        switch (status) {
            case '空閒中': return 'bg-emerald-100 text-emerald-700';
            case '載客中': return 'bg-blue-100 text-blue-700';
            case '離線': return 'bg-slate-100 text-slate-500';
            case 'scheduled': return 'bg-emerald-100 text-emerald-700';
            case 'pending': return 'bg-amber-100 text-amber-700';
            default: return 'bg-slate-100 text-slate-700';
        }
    };

    const getServiceTypeColor = (type) => {
        switch (type) {
            case '復康': return 'bg-emerald-50 text-emerald-700';
            case '長照': return 'bg-blue-50 text-blue-700';
            case '自費': return 'bg-amber-50 text-amber-700';
            default: return 'bg-slate-50 text-slate-700';
        }
    };

    // ==================== Filter Logic ====================
    const filteredDrivers = drivers.filter(driver => {
        const matchStatus = filterStatus === '全部' || driver.status === filterStatus;
        const matchRegion = filterRegion === '全部' || driver.region === filterRegion;
        const matchSearch = driver.name.includes(driverSearch) || driver.phone.includes(driverSearch);
        return matchStatus && matchRegion && matchSearch;
    });

    const filteredAssignDrivers = drivers.filter(driver => {
        const matchSearch = driver.name.includes(assignDriverSearch) || driver.phone.includes(assignDriverSearch);
        const matchGroup = filterGroup === 'all' || driver.group === filterGroup;
        return matchSearch && matchGroup;
    });

    // ==================== Assignment Functions ====================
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
                    ? { ...order, status: 'scheduled', driverName: selectedDriver.name, waitingMinutes: 0 }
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

    // ==================== Stats ====================
    const stats = {
        totalDrivers: drivers.length,
        availableDrivers: drivers.filter(d => d.status === '空閒中').length,
        busyDrivers: drivers.filter(d => d.status === '載客中').length,
        offlineDrivers: drivers.filter(d => d.status === '離線').length,
        totalOrders: orders.length,
        pendingOrders: orders.filter(o => o.status === 'pending').length,
        overdueOrders: orders.filter(isOrderOverdue).length,
        confirmedOrders: orders.filter(o => o.status === 'scheduled').length,
    };

    // Region Stats
    const regionStats = regions.filter(r => r !== '全部').map(region => ({
        region,
        total: drivers.filter(d => d.region === region).length,
        available: drivers.filter(d => d.region === region && d.status === '空閒中').length,
    }));

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-blue-600"></div>
                    <p className="mt-4 text-slate-600">載入中...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
            <main className="max-w-7xl mx-auto px-6 py-10">
                {/* 頁面標題 */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">全域調度中心</h1>
                    <p className="mt-2 text-slate-600">即時監控司機狀態、管理訂單、處理異常調度</p>
                </div>

                {/* Tab 切換 */}
                <div className="mb-8">
                    <div className="inline-flex bg-slate-100 p-1.5 rounded-xl gap-1">
                        <button
                            onClick={() => setActiveTab('drivers')}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'drivers' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <Users size={18} />
                            司機狀態列表
                        </button>
                        <button
                            onClick={() => setActiveTab('orders')}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'orders' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <ClipboardList size={18} />
                            訂單總覽
                        </button>
                        <button
                            onClick={() => setActiveTab('assignment')}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all relative ${activeTab === 'assignment' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <Settings size={18} />
                            訂單協調
                            {stats.overdueOrders > 0 && (
                                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                                    {stats.overdueOrders}
                                </span>
                            )}
                        </button>
                    </div>
                </div>

                {/* ==================== 司機狀態列表 Tab ==================== */}
                {activeTab === 'drivers' && (
                    <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                        {/* 區域統計卡片 */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                <p className="text-sm font-medium text-slate-500">全平台司機</p>
                                <p className="mt-1 text-3xl font-bold text-slate-900">{stats.totalDrivers}</p>
                                <p className="mt-1 text-xs text-emerald-600 font-medium">{stats.availableDrivers} 位空閒中</p>
                            </div>
                            {regionStats.map(r => (
                                <div key={r.region} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <p className="text-sm font-medium text-slate-500">{r.region}</p>
                                    <p className="mt-1 text-3xl font-bold text-slate-900">{r.total}</p>
                                    <p className="mt-1 text-xs text-emerald-600 font-medium">{r.available} 位空閒中</p>
                                </div>
                            ))}
                        </div>

                        {/* 搜尋和篩選 */}
                        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="relative">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="搜尋司機名稱或電話..."
                                    value={driverSearch}
                                    onChange={(e) => setDriverSearch(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                            <select
                                value={filterRegion}
                                onChange={(e) => setFilterRegion(e.target.value)}
                                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                {regions.map(r => <option key={r} value={r}>{r === '全部' ? '所有地區' : r}</option>)}
                            </select>
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="全部">全部狀態</option>
                                <option value="空閒中">空閒中</option>
                                <option value="載客中">載客中</option>
                                <option value="離線">離線</option>
                            </select>
                            <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-white font-medium shadow hover:bg-blue-700 transition-colors">
                                <RefreshCw size={16} />
                                重新整理
                            </button>
                        </div>

                        {/* 司機列表 */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-slate-50 border-b border-slate-200">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">司機</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">所屬地區</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">目前狀態</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">車種</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">編組</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredDrivers.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-12 text-center text-slate-500">找不到符合條件的司機</td>
                                        </tr>
                                    ) : (
                                        filteredDrivers.map(driver => (
                                            <tr key={driver.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${driver.status === '空閒中' ? 'bg-emerald-500' : driver.status === '載客中' ? 'bg-blue-500' : 'bg-slate-400'}`}>
                                                            {driver.name.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <p className="font-semibold text-slate-900">{driver.name}</p>
                                                            <p className="text-sm text-slate-500">{driver.phone}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium">
                                                        <MapPin size={14} />
                                                        {driver.region}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(driver.status)}`}>
                                                        {driver.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-slate-700">{driver.vehicleType}</td>
                                                <td className="px-6 py-4">
                                                    <span className="px-2 py-1 rounded bg-slate-100 text-slate-600 text-xs font-semibold">{driver.group}</span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ==================== 訂單總覽 Tab ==================== */}
                {activeTab === 'orders' && (
                    <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                        {/* 統計卡片 */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                <p className="text-sm font-medium text-slate-500">總訂單數</p>
                                <p className="mt-1 text-3xl font-bold text-slate-900">{stats.totalOrders}</p>
                            </div>
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
                                <p className="text-sm font-medium text-emerald-600">預約成功</p>
                                <p className="mt-1 text-3xl font-bold text-emerald-700">{stats.confirmedOrders}</p>
                            </div>
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
                                <p className="text-sm font-medium text-amber-600">預約中</p>
                                <p className="mt-1 text-3xl font-bold text-amber-700">{stats.pendingOrders}</p>
                            </div>
                            <div className={`rounded-xl border p-5 shadow-sm ${stats.overdueOrders > 0 ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-white'}`}>
                                <p className={`text-sm font-medium ${stats.overdueOrders > 0 ? 'text-red-600' : 'text-slate-500'}`}>需立即處理</p>
                                <p className={`mt-1 text-3xl font-bold ${stats.overdueOrders > 0 ? 'text-red-700' : 'text-slate-400'}`}>{stats.overdueOrders}</p>
                            </div>
                        </div>

                        {/* 訂單列表 */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                                <h2 className="font-bold text-slate-900">所有訂單</h2>
                                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
                                    <RefreshCw size={14} />
                                    重新整理
                                </button>
                            </div>
                            <div className="divide-y divide-slate-100">
                                {orders.map(order => (
                                    <div key={order.id} className={`p-6 hover:bg-slate-50 transition-colors ${isOrderOverdue(order) ? 'bg-red-50/50' : ''}`}>
                                        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <span className="font-mono font-bold text-slate-900">{order.id}</span>
                                                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status)}`}>{STATUS_MAP[order.status] || order.status}</span>
                                                    <span className={`px-2 py-1 rounded text-xs font-semibold ${getServiceTypeColor(order.serviceType)}`}>{order.serviceType}</span>
                                                    {isOrderOverdue(order) && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold animate-pulse">
                                                            <AlertTriangle size={12} />
                                                            等待過久
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                                    <div>
                                                        <span className="text-slate-500">乘客：</span>
                                                        <span className="font-medium text-slate-900">{order.passengerName}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500">時間：</span>
                                                        <span className="font-medium text-slate-900">{order.dateTime}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500">司機：</span>
                                                        <span className={`font-medium ${order.driverName === '-' ? 'text-slate-400' : 'text-slate-900'}`}>{order.driverName}</span>
                                                    </div>
                                                </div>
                                                <p className="mt-2 text-sm text-slate-500">{order.pickupLocation} → {order.dropoffLocation}</p>
                                            </div>
                                            {order.status === 'pending' && (
                                                <button
                                                    onClick={() => { setActiveTab('assignment'); setTimeout(() => handleOpenAssignModal(order), 100); }}
                                                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors"
                                                >
                                                    指派司機
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* ==================== 訂單協調 Tab ==================== */}
                {activeTab === 'assignment' && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                        {/* 警示統計區 */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                            <div className={`rounded-2xl p-6 border ${stats.overdueOrders > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stats.overdueOrders > 0 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-400'}`}>
                                        <AlertTriangle size={24} />
                                    </div>
                                    <div>
                                        <p className={`text-sm font-medium ${stats.overdueOrders > 0 ? 'text-red-600' : 'text-slate-500'}`}>需立即處理</p>
                                        <p className={`text-3xl font-bold ${stats.overdueOrders > 0 ? 'text-red-700' : 'text-slate-400'}`}>{stats.overdueOrders}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="rounded-2xl p-6 bg-amber-50 border border-amber-200">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                                        <Clock size={24} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-amber-600">待指派</p>
                                        <p className="text-3xl font-bold text-amber-700">{stats.pendingOrders}</p>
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

                        {/* 待處理訂單 */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                                <h2 className="font-bold text-slate-900">待處理訂單</h2>
                            </div>
                            <div className="divide-y divide-slate-100">
                                {orders.filter(o => o.status === 'pending').length === 0 ? (
                                    <div className="p-12 text-center">
                                        <CheckCircle size={48} className="mx-auto text-emerald-400 mb-4" />
                                        <p className="text-slate-600 font-medium">目前沒有待處理的訂單</p>
                                    </div>
                                ) : (
                                    orders.filter(o => o.status === 'pending').map(order => (
                                        <div key={order.id} className={`p-6 hover:bg-slate-50 transition-colors ${isOrderOverdue(order) ? 'bg-red-50/50' : ''}`}>
                                            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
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
                                                    </div>
                                                    <p className="text-sm text-slate-700"><span className="font-medium">{order.passengerName}</span> · {order.dateTime}</p>
                                                    <p className="text-sm text-slate-500 mt-1">{order.pickupLocation} → {order.dropoffLocation}</p>
                                                </div>
                                                <button
                                                    onClick={() => handleOpenAssignModal(order)}
                                                    className={`px-6 py-3 rounded-xl font-bold text-white shadow-lg transition-all active:scale-95 ${isOrderOverdue(order) ? 'bg-gradient-to-r from-red-500 to-rose-600' : 'bg-gradient-to-r from-blue-500 to-indigo-600'}`}
                                                >
                                                    <UserCheck size={18} className="inline mr-2" />
                                                    協調指派
                                                </button>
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
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !assignmentSuccess && setIsModalOpen(false)} />
                    <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden animate-in zoom-in-95 fade-in duration-300">
                        {assignmentSuccess && (
                            <div className="absolute inset-0 bg-emerald-500 z-20 flex flex-col items-center justify-center text-white animate-in fade-in duration-300">
                                <CheckCircle size={64} className="mb-4 animate-bounce" />
                                <p className="text-2xl font-bold">指派成功！</p>
                                <p className="text-emerald-100 mt-2">訂單狀態已更新為「{STATUS_MAP.scheduled}」</p>
                            </div>
                        )}

                        <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">協調指派司機</h3>
                                <p className="text-sm text-slate-500 mt-1">訂單 <span className="font-mono font-semibold">{selectedOrder.id}</span> · {selectedOrder.passengerName}</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="px-6 py-4 bg-amber-50 border-b border-amber-100 text-sm">
                            <MapPin size={14} className="inline text-amber-600 mr-1" />
                            {selectedOrder.pickupLocation} → {selectedOrder.dropoffLocation}
                        </div>

                        <div className="px-6 py-4 border-b border-slate-100 flex gap-3 flex-wrap">
                            <div className="relative flex-1 min-w-[200px]">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input type="text" placeholder="搜尋司機..." value={assignDriverSearch} onChange={(e) => setAssignDriverSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none" />
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setFilterGroup('all')} className={`px-4 py-2 rounded-lg text-sm font-semibold ${filterGroup === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>全部</button>
                                {groups.map(g => <button key={g} onClick={() => setFilterGroup(g)} className={`px-4 py-2 rounded-lg text-sm font-semibold ${filterGroup === g ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{g}</button>)}
                            </div>
                        </div>

                        <div className="max-h-[40vh] overflow-y-auto divide-y divide-slate-100">
                            {filteredAssignDrivers.map(driver => (
                                <div key={driver.id} onClick={() => driver.status === '空閒中' && setSelectedDriver(driver)} className={`p-4 flex items-center gap-4 cursor-pointer transition-all ${selectedDriver?.id === driver.id ? 'bg-blue-50 border-l-4 border-blue-500' : driver.status === '空閒中' ? 'hover:bg-slate-50' : 'opacity-50 cursor-not-allowed'}`}>
                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedDriver?.id === driver.id ? 'border-blue-500 bg-blue-500' : 'border-slate-300'}`}>
                                        {selectedDriver?.id === driver.id && <CheckCircle size={14} className="text-white" />}
                                    </div>
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${driver.status === '空閒中' ? 'bg-emerald-500' : driver.status === '載客中' ? 'bg-blue-500' : 'bg-slate-400'}`}>{driver.name.charAt(0)}</div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-900">{driver.name}</span>
                                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-semibold">{driver.group}</span>
                                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-xs">{driver.region}</span>
                                        </div>
                                        <p className="text-sm text-slate-500">{driver.phone} · {driver.vehicleType}</p>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${driver.status === '空閒中' ? 'bg-emerald-100 text-emerald-700' : driver.status === '載客中' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>{driver.status}</span>
                                </div>
                            ))}
                        </div>

                        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                            <p className="text-sm text-slate-500">{selectedDriver ? <>已選擇：<span className="font-semibold text-slate-900">{selectedDriver.name}</span></> : '請選擇一位空閒司機'}</p>
                            <div className="flex gap-3">
                                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100">取消</button>
                                <button onClick={handleConfirmAssign} disabled={!selectedDriver} className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed">確認指派</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

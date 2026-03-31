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
    Users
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

export default function AdminOrderAssignment() {
    const [orders, setOrders] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDriver, setSelectedDriver] = useState(null);
    const [assignmentSuccess, setAssignmentSuccess] = useState(false);
    const [driverSearch, setDriverSearch] = useState('');
    const [filterGroup, setFilterGroup] = useState('all');

    // Mock 訂單資料
    const mockOrders = [
        {
            id: 'RES-001',
            passengerName: '張三',
            passengerPhone: '0912-345-678',
            pickup: '台北車站東三門',
            dropoff: '台北101',
            dateTime: '2024-12-25 14:30',
            status: 'pending',
            serviceType: '復康',
            createdAt: '2024-12-25 10:15',
            waitingMinutes: 245, // 超過4小時
            currentDriver: null,
        },
        {
            id: 'RES-002',
            passengerName: '李四',
            passengerPhone: '0923-456-789',
            pickup: '內湖科技園區',
            dropoff: '松山機場',
            dateTime: '2024-12-25 15:00',
            status: 'pending',
            serviceType: '長照',
            createdAt: '2024-12-25 14:45',
            waitingMinutes: 15,
            currentDriver: null,
        },
        {
            id: 'RES-003',
            passengerName: '王五',
            passengerPhone: '0934-567-890',
            pickup: '新光三越信義店',
            dropoff: '台大醫院',
            dateTime: '2024-12-25 16:30',
            status: 'pending',
            serviceType: '自費',
            createdAt: '2024-12-25 11:30',
            waitingMinutes: 180, // 超過3小時
            currentDriver: null,
        },
        {
            id: 'RES-004',
            passengerName: '陳六',
            passengerPhone: '0945-678-901',
            pickup: '南京復興站',
            dropoff: '忠孝敦化站',
            dateTime: '2024-12-25 17:00',
            status: 'scheduled',
            serviceType: '復康',
            createdAt: '2024-12-25 15:20',
            waitingMinutes: 0,
            currentDriver: { name: '王小明', group: 'A組' },
        },
    ];

    // Mock 司機資料
    const mockDrivers = [
        { id: 1, name: '王小明', phone: '0912-111-111', group: 'A組', status: '服務中', currentTrips: 2, vehicleType: '復康巴士' },
        { id: 2, name: '李美華', phone: '0923-222-222', group: 'A組', status: '空閒中', currentTrips: 0, vehicleType: '復康巴士' },
        { id: 3, name: '陳建宏', phone: '0934-333-333', group: 'B組', status: '空閒中', currentTrips: 0, vehicleType: '長照專車' },
        { id: 4, name: '何俊傑', phone: '0956-444-444', group: 'B組', status: '空閒中', currentTrips: 1, vehicleType: '復康巴士' },
        { id: 5, name: '林小玲', phone: '0967-555-555', group: 'C組', status: '休息中', currentTrips: 0, vehicleType: '自費接送' },
        { id: 6, name: '張大衛', phone: '0978-666-666', group: 'C組', status: '空閒中', currentTrips: 0, vehicleType: '復康巴士' },
    ];

    useEffect(() => {
        setTimeout(() => {
            setOrders(mockOrders);
            setDrivers(mockDrivers);
            setLoading(false);
        }, 500);
    }, []);

    // 判斷訂單是否等待過久 (超過30分鐘)
    const isOrderOverdue = (order) => order.waitingMinutes >= 30 && order.status === 'pending';

    // 開啟協調指派 Modal
    const handleOpenAssignModal = (order) => {
        setSelectedOrder(order);
        setSelectedDriver(null);
        setIsModalOpen(true);
        setAssignmentSuccess(false);
    };

    // 確認指派
    const handleConfirmAssign = () => {
        if (!selectedDriver || !selectedOrder) return;

        // 模擬 API 呼叫
        setAssignmentSuccess(true);

        // 更新本地狀態
        setTimeout(() => {
            setOrders(prev => prev.map(order =>
                order.id === selectedOrder.id
                    ? { ...order, status: 'scheduled', currentDriver: selectedDriver, waitingMinutes: 0 }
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

    // 篩選司機
    const filteredDrivers = drivers.filter(driver => {
        const matchSearch = driver.name.includes(driverSearch) || driver.phone.includes(driverSearch);
        const matchGroup = filterGroup === 'all' || driver.group === filterGroup;
        return matchSearch && matchGroup;
    });

    // 取得唯一的組別列表
    const groups = [...new Set(drivers.map(d => d.group))];

    // 統計
    const overdueCount = orders.filter(isOrderOverdue).length;
    const pendingCount = orders.filter(o => o.status === 'pending').length;

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-blue-600"></div>
                    <p className="mt-4 text-slate-600">載入中...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-blue-50">
            <main className="max-w-7xl mx-auto px-6 py-10">

                {/* 頁面標題 */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">訂單協調指派</h1>
                    <p className="mt-2 text-slate-600">手動指派或重新分配訂單給特定司機，處理異常訂單</p>
                </div>

                {/* 警示統計區 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    {/* 需要處理的訂單 */}
                    <div className={`rounded-2xl p-6 border ${overdueCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
                        <div className="flex items-center gap-3">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${overdueCount > 0 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-400'}`}>
                                <AlertTriangle size={24} />
                            </div>
                            <div>
                                <p className={`text-sm font-medium ${overdueCount > 0 ? 'text-red-600' : 'text-slate-500'}`}>需立即處理</p>
                                <p className={`text-3xl font-bold ${overdueCount > 0 ? 'text-red-700' : 'text-slate-400'}`}>{overdueCount}</p>
                            </div>
                        </div>
                    </div>

                    {/* 待指派訂單 */}
                    <div className="rounded-2xl p-6 bg-amber-50 border border-amber-200">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                                <Clock size={24} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-amber-600">預約中</p>
                                <p className="text-3xl font-bold text-amber-700">{pendingCount}</p>
                            </div>
                        </div>
                    </div>

                    {/* 可用司機 */}
                    <div className="rounded-2xl p-6 bg-emerald-50 border border-emerald-200">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                <UserCheck size={24} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-emerald-600">空閒司機</p>
                                <p className="text-3xl font-bold text-emerald-700">
                                    {drivers.filter(d => d.status === '空閒中').length}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 訂單列表 */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                        <h2 className="font-bold text-slate-900 flex items-center gap-2">
                            <Calendar size={18} />
                            待處理訂單
                        </h2>
                        <button className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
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
                                        {/* 訂單基本資訊 */}
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-3">
                                                <span className="font-mono font-bold text-slate-900">{order.id}</span>

                                                {/* 等待時間標籤 */}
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

                                                {/* 服務類型 */}
                                                <span className={`px-2 py-1 rounded text-xs font-semibold ${order.serviceType === '復康' ? 'bg-emerald-50 text-emerald-700' :
                                                    order.serviceType === '長照' ? 'bg-blue-50 text-blue-700' :
                                                        'bg-amber-50 text-amber-700'
                                                    }`}>
                                                    {order.serviceType}
                                                </span>
                                            </div>

                                            {/* 乘客與行程資訊 */}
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
                                                        <p className="font-medium text-slate-900">{order.pickup}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <MapPin size={16} className="text-blue-500 mt-0.5 shrink-0" />
                                                    <div>
                                                        <p className="text-slate-500">到</p>
                                                        <p className="font-medium text-slate-900">{order.dropoff}</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-3 text-sm text-slate-500">
                                                <span className="font-medium">預約時間：</span>{order.dateTime}
                                            </div>
                                        </div>

                                        {/* 協調指派按鈕 */}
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

                {/* 已指派訂單 (收合區) */}
                <div className="mt-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                        <h2 className="font-bold text-slate-900 flex items-center gap-2">
                            <CheckCircle size={18} className="text-emerald-500" />
                            已指派訂單
                        </h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {orders.filter(o => o.status === 'scheduled').map(order => (
                            <div key={order.id} className="p-6 opacity-60 hover:opacity-100 transition-opacity">
                                <div className="flex items-center gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className="font-mono font-bold text-slate-700">{order.id}</span>
                                            <span className="px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                                                已指派
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-600">
                                            <span className="font-medium">{order.passengerName}</span> → {order.dropoff}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-semibold text-slate-900">{order.currentDriver?.name}</p>
                                        <p className="text-xs text-slate-500">{order.currentDriver?.group}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>

            {/* 司機選擇 Modal */}
            {isModalOpen && selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => !assignmentSuccess && setIsModalOpen(false)}
                    />

                    {/* Modal Content */}
                    <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden animate-in zoom-in-95 fade-in duration-300">

                        {/* 成功動畫覆蓋層 */}
                        {assignmentSuccess && (
                            <div className="absolute inset-0 bg-emerald-500 z-20 flex flex-col items-center justify-center text-white animate-in fade-in duration-300">
                                <CheckCircle size={64} className="mb-4 animate-bounce" />
                                <p className="text-2xl font-bold">指派成功！</p>
                                <p className="text-emerald-100 mt-2">訂單狀態已更新為「{STATUS_MAP.scheduled}」</p>
                            </div>
                        )}

                        {/* Header */}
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

                        {/* 訂單摘要 */}
                        <div className="px-6 py-4 bg-amber-50 border-b border-amber-100">
                            <div className="flex items-center gap-4 text-sm">
                                <div className="flex items-center gap-2">
                                    <MapPin size={14} className="text-amber-600" />
                                    <span className="text-slate-700">{selectedOrder.pickup}</span>
                                </div>
                                <span className="text-slate-300">→</span>
                                <div className="flex items-center gap-2">
                                    <MapPin size={14} className="text-blue-600" />
                                    <span className="text-slate-700">{selectedOrder.dropoff}</span>
                                </div>
                            </div>
                        </div>

                        {/* 搜尋與篩選 */}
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

                        {/* 司機列表 */}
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
                                        {/* 選擇指示器 */}
                                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${selectedDriver?.id === driver.id
                                            ? 'border-blue-500 bg-blue-500'
                                            : 'border-slate-300'
                                            }`}>
                                            {selectedDriver?.id === driver.id && (
                                                <CheckCircle size={14} className="text-white" />
                                            )}
                                        </div>

                                        {/* 司機頭像 */}
                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${driver.status === '空閒中' ? 'bg-emerald-500' :
                                            driver.status === '服務中' ? 'bg-blue-500' :
                                                'bg-slate-400'
                                            }`}>
                                            {driver.name.charAt(0)}
                                        </div>

                                        {/* 司機資訊 */}
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-900">{driver.name}</span>
                                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-semibold">
                                                    {driver.group}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-500">{driver.phone} · {driver.vehicleType}</p>
                                        </div>

                                        {/* 狀態 */}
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

                        {/* Footer */}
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
        </div>
    );
}

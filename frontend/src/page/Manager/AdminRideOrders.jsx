import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../component/AdminLayout';
import {
  Search, Plus, X, Edit3, RefreshCw, UserCheck, Ban,
  MapPin, Clock, Filter, ChevronRight, CheckCircle,
  AlertTriangle, Phone, User, Eye, Truck, Calendar,
  ArrowRight, ArrowLeft
} from 'lucide-react';
import axios from 'axios';
import MapPicker from '../../component/MapPicker';
import { formatDateTime, toLocalISOString } from '../../utils/reservationUtils';

const API_BASE = 'http://127.0.0.1:8000/api';

const STATUS_MAP = {
  pending: { label: '尋找司機中', color: 'bg-amber-100 text-amber-700 border-amber-300' },
  scheduled: { label: '預約成功', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  confirmed: { label: '預約成功', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  en_route: { label: '進行中', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  arrived: { label: '進行中', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  in_progress: { label: '進行中', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  onboard: { label: '進行中', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  ongoing: { label: '進行中', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  completed: { label: '已完成', color: 'bg-slate-100 text-slate-600 border-slate-300' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-700 border-red-300' },
  abandoned: { label: '已取消', color: 'bg-red-100 text-red-700 border-red-300' },
};

const MOCK_RIDES = [
  { ride_id: 1001, passenger_name: '張三', passenger_phone: '0912-345-678', pickup_address: '台北車站東三門', dropoff_address: '台北101', ride_date: '2026-03-24T14:30:00', ride_purpose: 'medical', is_subsidized: true, driver_name: '王大明', driver_id: 1, status: 'scheduled', note: '', need_stair: false, created_at: '2026-03-23T10:15:00', ride_type: 'go' },
  { ride_id: 1002, passenger_name: '李四', passenger_phone: '0923-456-789', pickup_address: '內湖科技園區', dropoff_address: '松山機場', ride_date: '2026-03-24T15:00:00', ride_purpose: 'non_medical', is_subsidized: false, driver_name: null, driver_id: null, status: 'scheduled', note: '需要爬梯機', need_stair: true, created_at: '2026-03-23T14:45:00', ride_type: 'go' },
  { ride_id: 1003, passenger_name: '王五', passenger_phone: '0934-567-890', pickup_address: '新光三越信義店', dropoff_address: '台大醫院', ride_date: '2026-03-23T16:30:00', ride_purpose: 'medical', is_subsidized: true, driver_name: '張志豪', driver_id: 3, status: 'completed', note: '', need_stair: false, created_at: '2026-03-22T11:30:00', ride_type: 'return' },
  { ride_id: 1004, passenger_name: '陳六', passenger_phone: '0945-678-901', pickup_address: '南京復興站', dropoff_address: '忠孝敦化站', ride_date: '2026-03-25T17:00:00', ride_purpose: 'non_medical', is_subsidized: false, driver_name: null, driver_id: null, status: 'abandoned', note: '無車可派', need_stair: true, created_at: '2026-03-23T15:20:00', ride_type: 'go' },
  { ride_id: 1005, passenger_name: '黃七', passenger_phone: '0956-789-012', pickup_address: '火車站前', dropoff_address: '首都飯店', ride_date: '2026-03-24T18:00:00', ride_purpose: 'medical', is_subsidized: true, driver_name: '吳雅婷', driver_id: 6, status: 'confirmed', note: '', need_stair: false, created_at: '2026-03-22T16:45:00', ride_type: 'return' },
  { ride_id: 1006, passenger_name: '林八', passenger_phone: '0967-890-123', pickup_address: '東門站', dropoff_address: '信義誠品', ride_date: '2026-03-26T09:00:00', ride_purpose: 'non_medical', is_subsidized: false, driver_name: null, driver_id: null, status: 'cancelled', note: '乘客取消', need_stair: false, created_at: '2026-03-23T16:00:00', ride_type: 'go' },
];



const MOCK_AVAILABLE_DRIVERS = [
  { driver_id: 1, driver_name: '王大明', phone: '0912-111-111', plate_number: 'ABC-1234', team_code: 'A01', district_name: '信義區', has_stair_climber: true, is_online: true },
  { driver_id: 2, driver_name: '李小華', phone: '0923-222-222', plate_number: 'DEF-5678', team_code: 'A01', district_name: '信義區', has_stair_climber: false, is_online: true },
  { driver_id: 3, driver_name: '張志豪', phone: '0934-333-333', plate_number: 'GHI-9012', team_code: 'B01', district_name: '大安區', has_stair_climber: false, is_online: false },
  { driver_id: 6, driver_name: '吳雅婷', phone: '0967-666-666', plate_number: 'PQR-1234', team_code: 'C01', district_name: '松山區', has_stair_climber: false, is_online: true },
];

export default function AdminRideOrders() {
  const [activeTab, setActiveTab] = useState('go');
  const [rides, setRides] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('全部');
  const [filterSubsidy, setFilterSubsidy] = useState('全部');

  // Modals
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedRide, setSelectedRide] = useState(null);
  const [detailData, setDetailData] = useState(null);

  // Create form
  const [createForm, setCreateForm] = useState({
    passenger_id: '',
    ride_date: '',
    ride_purpose: 'non_medical',
    pickup_address: '',
    dropoff_address: '',
    need_stair: false,
    is_subsidized: false,
    note: '',
    companion_name: '',
    companion_phone: '',
    ride_type: 'go',
  });

  // Edit form
  const [editForm, setEditForm] = useState({
    ride_date: '', pickup_address: '', dropoff_address: '', need_stair: false, note: '',
  });

  // Assign
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [selectedDriverId, setSelectedDriverId] = useState(null);
  const [driverSearch, setDriverSearch] = useState('');

  // Cancel
  const [cancelReason, setCancelReason] = useState('');

  // Map Picker State
  const [mapConfig, setMapConfig] = useState({
    isOpen: false,
    targetField: '', // 'pickup' | 'dropoff'
    formType: '',    // 'create' | 'edit'
    title: ''
  });

  useEffect(() => { fetchRides(); fetchPassengers(); }, []);

  async function fetchRides() {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/admin/rides/`);
      setRides(res.data);
    } catch { setRides(MOCK_RIDES); }
    setLoading(false);
  }

  async function fetchPassengers(search = '') {
    try {
      const url = search
        ? `${API_BASE}/admin/passengers/?search=${encodeURIComponent(search)}`
        : `${API_BASE}/admin/passengers/`;
      const res = await axios.get(url);
      setPassengers(res.data);
    } catch { /* keep existing passengers */ }
  }

  // Filter
  const filtered = useMemo(() => {
    return rides.filter(r => {
      const matchDirection = !r.ride_type || r.ride_type === activeTab;
      const matchSearch = !searchQuery ||
        String(r.ride_id).includes(searchQuery) ||
        r.passenger_name?.includes(searchQuery) ||
        r.passenger_phone?.includes(searchQuery) ||
        r.driver_name?.includes(searchQuery) ||
        r.pickup_address?.includes(searchQuery) ||
        r.dropoff_address?.includes(searchQuery);
      const matchStatus = filterStatus === '全部' || 
        (filterStatus === 'pending' && r.status === 'pending') ||
        (filterStatus === 'scheduled' && ['scheduled', 'confirmed'].includes(r.status)) ||
        (filterStatus === 'in_progress' && ['en_route', 'arrived', 'in_progress', 'onboard', 'ongoing'].includes(r.status)) ||
        (filterStatus === 'completed' && r.status === 'completed') ||
        (filterStatus === 'cancelled' && ['cancelled', 'abandoned'].includes(r.status));
      const matchSubsidy = filterSubsidy === '全部' ||
        (filterSubsidy === '補助' && r.is_subsidized) ||
        (filterSubsidy === '自費' && !r.is_subsidized);
      return matchDirection && matchSearch && matchStatus && matchSubsidy;
    });
  }, [rides, searchQuery, filterStatus, filterSubsidy, activeTab]);

  // Stats
  const stats = {
    total: rides.length,
    pending: rides.filter(r => r.status === 'pending').length,
    scheduled: rides.filter(r => ['scheduled', 'confirmed'].includes(r.status)).length,
    inProgress: rides.filter(r => ['en_route', 'arrived', 'in_progress', 'onboard', 'ongoing'].includes(r.status)).length,
    completed: rides.filter(r => r.status === 'completed').length,
    cancelled: rides.filter(r => ['cancelled', 'abandoned'].includes(r.status)).length,
  };

  // Map Picker Logic
  const openMapPicker = (type, field) => {
    setMapConfig({
      isOpen: true,
      targetField: field,
      formType: type,
      title: field === 'pickup' ? '選擇上車地點' : '選擇下車地點'
    });
  };

  const handleMapSelect = (address) => {
    if (mapConfig.formType === 'create') {
      setCreateForm(prev => ({
        ...prev,
        [`${mapConfig.targetField}_address`]: address
      }));
    } else {
      setEditForm(prev => ({
        ...prev,
        [`${mapConfig.targetField}_address`]: address
      }));
    }
  };

  // Detail
  const openDetail = async (ride) => {
    setSelectedRide(ride);
    try {
      const res = await axios.get(`${API_BASE}/admin/rides/${ride.ride_id}/`);
      setDetailData(res.data);
    } catch { setDetailData(null); }
    setShowDetailModal(true);
  };

  // Create
  const openCreate = () => {
    setCreateForm({
      passenger_id: '', ride_date: '', ride_purpose: 'non_medical',
      pickup_address: '', dropoff_address: '', need_stair: false,
      is_subsidized: false, note: '', companion_name: '', companion_phone: '', ride_type: 'go',
    });
    setShowCreateModal(true);
  };

  const handleSaveCreate = async () => {
    if (!createForm.passenger_id) return alert('請選擇乘客');
    if (!createForm.ride_date) return alert('請填寫乘車時間');
    if (!createForm.pickup_address || !createForm.dropoff_address) return alert('請填寫上下車地點');

    try {
      await axios.post(`http://127.0.0.1:8000/api/rides/`, {
        ...createForm,
        status: 'pending',
      });
      fetchRides();
      setShowCreateModal(false);
    } catch (error) {
      alert('新增失敗');
      console.error(error);
    }
  };

  // Edit
  const openEdit = (ride) => {
    if (!['pending', 'scheduled'].includes(ride.status)) return alert(`狀態為 ${STATUS_MAP[ride.status]?.label || ride.status}，不可修改`);
    setSelectedRide(ride);
    setEditForm({
      ride_date: toLocalISOString(ride.ride_date),
      pickup_address: ride.pickup_address || '',
      dropoff_address: ride.dropoff_address || '',
      need_stair: ride.need_stair || false,
      note: ride.note || '',
    });
    setShowEditModal(true);
  };

  const handleEdit = async () => {
    try {
      await axios.patch(`${API_BASE}/admin/rides/${selectedRide.ride_id}/update/`, editForm);
    } catch { /* mock */ }
    setRides(prev => prev.map(r => r.ride_id === selectedRide.ride_id ? { ...r, ...editForm } : r));
    setShowEditModal(false);
  };

  // Cancel
  const openCancel = (ride) => {
    setSelectedRide(ride);
    setCancelReason('');
    setShowCancelModal(true);
  };

  const handleCancel = async () => {
    if (!cancelReason.trim()) return alert('請填寫取消原因');
    try {
      await axios.post(`${API_BASE}/admin/rides/${selectedRide.ride_id}/cancel/`, { cancel_reason: cancelReason });
    } catch { /* mock */ }
    setRides(prev => prev.map(r => r.ride_id === selectedRide.ride_id ? { ...r, status: 'cancelled' } : r));
    setShowCancelModal(false);
  };

  // Assign
  const openAssign = async (ride) => {
    if (!['pending', 'scheduled', 'abandoned'].includes(ride.status)) return alert('此狀態無法指派');
    setSelectedRide(ride);
    setSelectedDriverId(null);
    setDriverSearch('');
    try {
      const res = await axios.get(`${API_BASE}/admin/available-drivers/?need_stair=${ride.need_stair}`);
      setAvailableDrivers(res.data);
    } catch { setAvailableDrivers(MOCK_AVAILABLE_DRIVERS); }
    setShowAssignModal(true);
  };

  const handleAssign = async () => {
    if (!selectedDriverId) return alert('請選擇司機');
    try {
      await axios.post(`${API_BASE}/admin/rides/${selectedRide.ride_id}/assign/`, { driver_id: selectedDriverId });
    } catch { /* mock */ }
    const driver = availableDrivers.find(d => d.driver_id === selectedDriverId);
    setRides(prev => prev.map(r =>
      r.ride_id === selectedRide.ride_id
        ? { ...r, status: 'scheduled', driver_id: selectedDriverId, driver_name: driver?.driver_name || '已指派' }
        : r
    ));
    setShowAssignModal(false);
  };

  const filteredAssignDrivers = useMemo(() =>
    availableDrivers.filter(d =>
      !driverSearch || d.driver_name.includes(driverSearch) || d.phone?.includes(driverSearch)
    ), [availableDrivers, driverSearch]);

  // filteredPassengers removed — BookingFlow handles passenger selection internally

  const tabs = [
    { key: 'go', label: '去程', icon: ArrowRight },
    { key: 'return', label: '回程', icon: ArrowLeft },
  ];

  if (loading) {
    return (
      <AdminLayout title="乘車訂單管理">
        <div className="flex items-center justify-center py-24">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="乘車訂單管理">
      {/* Tabs + 新增訂單 Button */}
      <div className="mb-6 flex items-center justify-between">
        <div className="inline-flex bg-slate-100 p-1.5 rounded-xl gap-1">
          {tabs.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                <Icon size={18} />
                {t.label}
              </button>
            );
          })}
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-white text-sm font-bold shadow hover:bg-blue-700 transition-colors"
        >
          <Plus size={18} />
          新增訂單
        </button>
      </div>

      {/* Stats */}
      <div className="mb-6 grid gap-4 grid-cols-2 lg:grid-cols-6">
        {[
          { label: '總訂單', value: stats.total, color: 'text-slate-800' },
          { label: '尋找司機中', value: stats.pending, color: 'text-amber-600' },
          { label: '預約成功', value: stats.scheduled, color: 'text-emerald-600' },
          { label: '進行中', value: stats.inProgress, color: 'text-blue-600' },
          { label: '已完成', value: stats.completed, color: 'text-slate-600' },
          { label: '已取消', value: stats.cancelled, color: 'text-red-500' },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-white p-4 shadow-sm">
            <p className="text-xs font-bold uppercase text-gray-400">{s.label}</p>
            <p className={`mt-1 text-2xl font-black ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="搜尋訂單編號、乘客、司機、地點..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm outline-none focus:border-blue-500">
          <option value="全部">全部狀態</option>
          <option value="pending">尋找司機中</option>
          <option value="scheduled">預約成功</option>
          <option value="in_progress">進行中</option>
          <option value="completed">已完成</option>
          <option value="cancelled">已取消</option>
        </select>
        <select value={filterSubsidy} onChange={e => setFilterSubsidy(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm outline-none focus:border-blue-500">
          <option value="全部">補助/自費</option>
          <option value="補助">補助</option>
          <option value="自費">自費</option>
        </select>
        <button onClick={fetchRides} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 transition-colors">
          <RefreshCw size={16} />重新整理
        </button>
      </div>

      {/* ==================== Ride List Table ==================== */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">找不到符合條件的訂單</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                <tr>
                  <th className="px-6 py-3">訂單編號</th>
                  <th className="px-6 py-3">乘客資訊</th>
                  <th className="px-6 py-3">行程地點</th>
                  <th className="px-6 py-3">乘車時間</th>
                  <th className="px-6 py-3">指派司機</th>
                  <th className="px-6 py-3">狀態</th>
                  <th className="px-6 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(ride => {
                  const st = STATUS_MAP[ride.status] || { label: ride.status, color: 'bg-slate-100 text-slate-600 border-slate-300' };
                  return (
                    <tr key={ride.ride_id} className="hover:bg-slate-50 transition-colors">
                      {/* 訂單編號 & 標籤 */}
                      <td className="px-6 py-4 align-top">
                        <div className="flex flex-col gap-2 items-start">
                          <span className="font-mono font-bold text-slate-900 text-base">#{ride.ride_id}</span>
                          <div className="flex gap-1.5 flex-wrap max-w-[150px]">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${ride.is_subsidized ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                              {ride.is_subsidized ? '補助' : '自費'}
                            </span>
                            {ride.ride_purpose === 'medical' && <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700">就醫</span>}
                            {ride.need_stair && <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700">爬梯機</span>}
                          </div>
                        </div>
                      </td>

                      {/* 乘客資訊 */}
                      <td className="px-6 py-4 align-top">
                        <p className="font-bold text-slate-900">{ride.passenger_name}</p>
                        <p className="text-slate-500 text-xs mt-0.5">{ride.passenger_phone}</p>
                      </td>

                      {/* 行程地點 */}
                      <td className="px-6 py-4 align-top whitespace-normal min-w-[200px]">
                        <p className="font-medium text-slate-900 text-xs max-w-[240px]" title={ride.pickup_address}>{ride.pickup_address}</p>
                        <p className="text-blue-600 text-xs mt-1 max-w-[240px]" title={ride.dropoff_address}>→ {ride.dropoff_address}</p>
                      </td>

                      <td className="px-6 py-4 align-top">
                        <p className="font-medium text-slate-900 whitespace-normal min-w-[120px]">{formatDateTime(ride.ride_date)}</p>
                      </td>

                      {/* 指派司機 */}
                      <td className="px-6 py-4 align-top">
                        <p className={`font-medium ${ride.driver_name ? 'text-slate-900' : 'text-slate-400'}`}>
                          {ride.driver_name || '未指派'}
                        </p>
                      </td>

                      {/* 狀態 */}
                      <td className="px-6 py-4 align-top">
                        <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold border ${st.color}`}>
                          {st.label}
                        </span>
                      </td>

                      {/* 操作 */}
                      <td className="px-6 py-4 align-top text-right">
                        <div className="flex flex-wrap items-start justify-end gap-1.5 min-w-[200px]">
                          <button onClick={() => openDetail(ride)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 text-[11px] font-bold transition-colors shadow-sm">
                            <Eye size={14} />詳情
                          </button>
                          {['pending', 'scheduled'].includes(ride.status) && (
                            <button onClick={() => openEdit(ride)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold transition-colors shadow-sm">
                              <Edit3 size={14} />修改
                            </button>
                          )}
                          {['pending', 'scheduled', 'abandoned'].includes(ride.status) && (
                            <button onClick={() => openAssign(ride)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 text-[11px] font-bold transition-colors shadow-sm">
                              <UserCheck size={14} />指派
                            </button>
                          )}
                          {ride.status !== 'cancelled' && ride.status !== 'completed' && (
                            <button onClick={() => openCancel(ride)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 text-[11px] font-bold transition-colors shadow-sm">
                              <Ban size={14} />取消
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>


      {/* ==================== Detail Modal ==================== */}
      {showDetailModal && selectedRide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b p-6">
              <h2 className="text-xl font-bold text-slate-900">訂單詳情 #{selectedRide.ride_id}</h2>
              <button onClick={() => setShowDetailModal(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              {detailData ? (
                <>
                  {/* Passenger */}
                  {detailData.passenger && (
                    <div className="rounded-lg border border-slate-200 p-4">
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">乘客資訊</h3>
                      <div className="grid gap-3 sm:grid-cols-2 text-sm">
                        <div><span className="text-slate-500">姓名：</span><span className="font-medium">{detailData.passenger.passenger_name}</span></div>
                        <div><span className="text-slate-500">電話：</span><span className="font-medium">{detailData.passenger.phone}</span></div>
                        <div><span className="text-slate-500">長照資格：</span><span className="font-medium">{detailData.passenger.is_ltc_eligible ? '✅ 是' : '❌ 否'}</span></div>
                        <div><span className="text-slate-500">住址：</span><span className="font-medium">{detailData.passenger.home_address || '—'}</span></div>
                      </div>
                    </div>
                  )}
                  {/* Driver */}
                  {detailData.driver && (
                    <div className="rounded-lg border border-slate-200 p-4">
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">司機資訊</h3>
                      <div className="grid gap-3 sm:grid-cols-2 text-sm">
                        <div><span className="text-slate-500">姓名：</span><span className="font-medium">{detailData.driver.driver_name}</span></div>
                        <div><span className="text-slate-500">電話：</span><span className="font-medium">{detailData.driver.phone}</span></div>
                        <div><span className="text-slate-500">車牌：</span><span className="font-medium">{detailData.driver.plate_number}</span></div>
                        <div><span className="text-slate-500">組別：</span><span className="font-medium">{detailData.driver.team_code}</span></div>
                      </div>
                    </div>
                  )}
                  {/* Trip */}
                  <div className="rounded-lg border border-slate-200 p-4">
                    <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">行程資訊</h3>
                    <div className="grid gap-3 sm:grid-cols-2 text-sm">
                      <div><span className="text-slate-500">上車：</span><span className="font-medium">{detailData.trip.pickup_address}</span></div>
                      <div><span className="text-slate-500">下車：</span><span className="font-medium">{detailData.trip.dropoff_address}</span></div>
                      <div><span className="text-slate-500">用途：</span><span className="font-medium">{detailData.trip.ride_purpose === 'medical' ? '醫療' : '非醫療'}</span></div>
                      <div><span className="text-slate-500">爬梯機：</span><span className="font-medium">{detailData.trip.need_stair ? '需要' : '不需要'}</span></div>
                    </div>
                  </div>
                  {/* Status */}
                  <div className="rounded-lg border border-slate-200 p-4">
                    <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">狀態變更紀錄</h3>
                    <p className="text-sm mb-2"><span className="text-slate-500">目前狀態：</span><span className="font-bold">{STATUS_MAP[detailData.status.status]?.label || detailData.status.status}</span></p>
                    <p className="text-sm mb-2"><span className="text-slate-500">建立時間：</span>{formatDate(detailData.status.created_at)}</p>
                    {detailData.status.status_log?.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {detailData.status.status_log.map((log, i) => (
                          <div key={i} className="flex items-center gap-3 text-xs bg-slate-50 rounded-lg px-3 py-2">
                            <span className="font-semibold text-slate-700">{log.driver_name || '系統'}</span>
                            <span className="text-slate-400">→</span>
                            <span className="font-bold">{log.status}</span>
                            <span className="text-slate-400 ml-auto">{formatDate(log.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {/* Subsidy */}
                  {detailData.subsidy && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                      <h3 className="text-sm font-bold text-blue-600 uppercase tracking-wider mb-3">補助資訊</h3>
                      <div className="text-sm">
                        <span className="text-blue-500">長照資格：</span><span className="font-medium">{detailData.subsidy.is_ltc_eligible ? '✅ 是' : '❌ 否'}</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* Fallback — basic info from list data */
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div><span className="text-slate-500">乘客：</span><span className="font-medium">{selectedRide.passenger_name}</span></div>
                  <div><span className="text-slate-500">電話：</span><span className="font-medium">{selectedRide.passenger_phone}</span></div>
                  <div><span className="text-slate-500">上車：</span><span className="font-medium">{selectedRide.pickup_address}</span></div>
                  <div><span className="text-slate-500">下車：</span><span className="font-medium">{selectedRide.dropoff_address}</span></div>
                  <div><span className="text-slate-500">司機：</span><span className="font-medium">{selectedRide.driver_name || '未指派'}</span></div>
                  <div><span className="text-slate-500">狀態：</span><span className="font-medium">{STATUS_MAP[selectedRide.status]?.label || selectedRide.status}</span></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== Create Modal ==================== */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b p-6">
              <h2 className="text-xl font-bold text-slate-900">新增訂單</h2>
              <button onClick={() => setShowCreateModal(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-sm font-semibold text-slate-700">選擇乘客 *</label>
                  <select
                    value={createForm.passenger_id}
                    onChange={e => {
                      const pid = e.target.value;
                      const p = passengers.find(x => String(x.passenger_id) === String(pid));
                      const ltc = p ? p.is_ltc_eligible : false;
                      setCreateForm({
                        ...createForm,
                        passenger_id: pid,
                        ride_purpose: ltc ? 'medical' : 'non_medical',
                        is_subsidized: ltc
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">請選擇乘客</option>
                    {passengers.map(p => (
                      <option key={p.passenger_id} value={p.passenger_id}>{p.passenger_name} ({p.phone})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">乘車時間 *</label>
                  <input type="datetime-local" value={createForm.ride_date} onChange={e => setCreateForm({ ...createForm, ride_date: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">乘車用途</label>
                  <select
                    value={createForm.ride_purpose}
                    disabled={!passengers.find(x => String(x.passenger_id) === String(createForm.passenger_id))?.is_ltc_eligible}
                    onChange={e => {
                      const val = e.target.value;
                      setCreateForm({
                        ...createForm,
                        ride_purpose: val,
                        is_subsidized: val === 'medical'
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="non_medical">一般/非醫療</option>
                    <option value="medical">醫療</option>
                  </select>
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-sm font-semibold text-slate-700">上車地點 *</label>
                  <div className="relative">
                    <input type="text" value={createForm.pickup_address} onChange={e => setCreateForm({ ...createForm, pickup_address: e.target.value })} placeholder="請輸入上車完整地址" className="w-full rounded-lg border border-slate-300 pl-3 pr-10 py-2 text-sm outline-none focus:border-blue-500" />
                    <button
                      type="button"
                      onClick={() => openMapPicker('create', 'pickup')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                      title="開啟地圖選擇"
                    >
                      <MapPin size={18} />
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-sm font-semibold text-slate-700">下車地點 *</label>
                  <div className="relative">
                    <input type="text" value={createForm.dropoff_address} onChange={e => setCreateForm({ ...createForm, dropoff_address: e.target.value })} placeholder="請輸入下車完整地址" className="w-full rounded-lg border border-slate-300 pl-3 pr-10 py-2 text-sm outline-none focus:border-blue-500" />
                    <button
                      type="button"
                      onClick={() => openMapPicker('create', 'dropoff')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                      title="開啟地圖選擇"
                    >
                      <MapPin size={18} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">陪同者姓名</label>
                  <input type="text" value={createForm.companion_name} onChange={e => setCreateForm({ ...createForm, companion_name: e.target.value })} placeholder="無則免填" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">陪同者電話</label>
                  <input type="tel" value={createForm.companion_phone} onChange={e => setCreateForm({ ...createForm, companion_phone: e.target.value })} placeholder="無則免填" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
                </div>

                <div className="flex flex-wrap gap-6 md:col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={createForm.need_stair} onChange={e => setCreateForm({ ...createForm, need_stair: e.target.checked })} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium text-slate-700">需要爬梯機</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-not-allowed opacity-70">
                    <input
                      type="checkbox"
                      checked={createForm.is_subsidized}
                      readOnly
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-not-allowed"
                    />
                    <span className="text-sm font-medium text-slate-700">使用長照補助 (由用途自動判定)</span>
                  </label>
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-sm font-semibold text-slate-700">備註留言</label>
                  <textarea value={createForm.note} onChange={e => setCreateForm({ ...createForm, note: e.target.value })} rows={2} placeholder="若有其他需求請填寫..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 resize-none" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t p-6 bg-slate-50 rounded-b-2xl">
              <button onClick={() => setShowCreateModal(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">取消</button>
              <button onClick={handleSaveCreate} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm">建立訂單</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== Edit Modal ==================== */}
      {showEditModal && selectedRide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-6">
              <h2 className="text-xl font-bold text-slate-900">修改訂單 #{selectedRide.ride_id}</h2>
              <button onClick={() => setShowEditModal(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">乘車時間</label>
                <input type="datetime-local" value={editForm.ride_date} onChange={e => setEditForm({ ...editForm, ride_date: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">上車地點</label>
                <div className="relative">
                  <input type="text" value={editForm.pickup_address} onChange={e => setEditForm({ ...editForm, pickup_address: e.target.value })} className="w-full rounded-lg border border-slate-300 pl-3 pr-10 py-2 text-sm outline-none focus:border-blue-500" />
                  <button
                    type="button"
                    onClick={() => openMapPicker('edit', 'pickup')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                  >
                    <MapPin size={18} />
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">下車地點</label>
                <div className="relative">
                  <input type="text" value={editForm.dropoff_address} onChange={e => setEditForm({ ...editForm, dropoff_address: e.target.value })} className="w-full rounded-lg border border-slate-300 pl-3 pr-10 py-2 text-sm outline-none focus:border-blue-500" />
                  <button
                    type="button"
                    onClick={() => openMapPicker('edit', 'dropoff')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                  >
                    <MapPin size={18} />
                  </button>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editForm.need_stair} onChange={e => setEditForm({ ...editForm, need_stair: e.target.checked })} className="rounded border-slate-300" />
                <span className="text-sm font-medium text-slate-700">需要爬梯機</span>
              </label>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">備註</label>
                <textarea value={editForm.note} onChange={e => setEditForm({ ...editForm, note: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t p-6 bg-slate-50 rounded-b-2xl">
              <button onClick={() => setShowEditModal(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">取消</button>
              <button onClick={handleEdit} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm">儲存變更</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== Cancel Modal ==================== */}
      {showCancelModal && selectedRide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-6">
              <h2 className="text-xl font-bold text-red-600">取消訂單 #{selectedRide.ride_id}</h2>
              <button onClick={() => setShowCancelModal(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="rounded-lg bg-red-50 border border-red-200 p-4">
                <p className="text-sm text-red-700 font-medium">取消後將通知乘客與相關司機，此操作無法撤銷。</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">取消原因 *</label>
                <textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)} rows={3} placeholder="請說明取消原因..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-500 resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t p-6 bg-slate-50 rounded-b-2xl">
              <button onClick={() => setShowCancelModal(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">返回</button>
              <button onClick={handleCancel} className="rounded-lg bg-red-600 px-6 py-2 text-sm font-medium text-white hover:bg-red-700 shadow-sm">確認取消</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== Assign Modal ==================== */}
      {showAssignModal && selectedRide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAssignModal(false)} />
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-5 border-b bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">指派司機</h3>
                <p className="text-sm text-slate-500 mt-1">訂單 <span className="font-mono font-semibold">#{selectedRide.ride_id}</span> · {selectedRide.passenger_name}</p>
              </div>
              <button onClick={() => setShowAssignModal(false)} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500"><X size={20} /></button>
            </div>

            <div className="px-6 py-4 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2"><MapPin size={14} className="text-amber-600" /><span className="text-slate-700">{selectedRide.pickup_address}</span></div>
                <span className="text-slate-300">→</span>
                <div className="flex items-center gap-2"><MapPin size={14} className="text-blue-600" /><span className="text-slate-700">{selectedRide.dropoff_address}</span></div>
              </div>
            </div>

            <div className="px-6 py-4 border-b">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="搜尋司機姓名或電話..." value={driverSearch} onChange={e => setDriverSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none" />
              </div>
            </div>

            <div className="max-h-[40vh] overflow-y-auto">
              <div className="divide-y divide-slate-100">
                {filteredAssignDrivers.map(driver => (
                  <div
                    key={driver.driver_id}
                    onClick={() => setSelectedDriverId(driver.driver_id)}
                    className={`p-4 flex items-center gap-4 cursor-pointer transition-all ${selectedDriverId === driver.driver_id ? 'bg-blue-50 border-l-4 border-blue-500' : 'hover:bg-slate-50'
                      }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedDriverId === driver.driver_id ? 'border-blue-500 bg-blue-500' : 'border-slate-300'}`}>
                      {selectedDriverId === driver.driver_id && <CheckCircle size={14} className="text-white" />}
                    </div>
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${driver.is_online ? 'bg-emerald-500' : 'bg-slate-400'}`}>
                      {driver.driver_name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{driver.driver_name}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-semibold">{driver.team_code}</span>
                        {driver.has_stair_climber && <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-600 text-xs font-semibold">爬梯機</span>}
                      </div>
                      <p className="text-sm text-slate-500">{driver.phone} · {driver.plate_number} · {driver.district_name}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${driver.is_online ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {driver.is_online ? '在線' : '離線'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 border-t bg-slate-50 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                {selectedDriverId ? <>已選擇：<span className="font-semibold text-slate-900">{availableDrivers.find(d => d.driver_id === selectedDriverId)?.driver_name}</span></> : '請選擇一位司機'}
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowAssignModal(false)} className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100">取消</button>
                <button onClick={handleAssign} disabled={!selectedDriverId} className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold shadow-lg hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">確認指派</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Map Picker Modal */}
      <MapPicker
        isOpen={mapConfig.isOpen}
        onClose={() => setMapConfig(prev => ({ ...prev, isOpen: false }))}
        onSelect={handleMapSelect}
        title={mapConfig.title}
      />
    </AdminLayout>
  );
}

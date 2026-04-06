import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../component/AdminLayout';
import {
  Search, Plus, X, Edit3, UserCog, RefreshCw,
  Crown, Shield, ShieldOff, ArrowRightLeft, Check,
  ChevronDown, ChevronUp, Phone, Truck, Users
} from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000/api';

// Mock data for fallback
const MOCK_DRIVERS = [
  { driver_id: 1, driver_name: '王大明', phone: '0912-345-678', team_id: 101, team_code: 'A01', district_name: '信義區', is_team_leader: true, plate_number: 'ABC-1234', has_stair_climber: true, gender: '男', notes: '', kpi_completed: 10, kpi_pct: 76.9, account_active: true, created_at: '2024-03-15' },
  { driver_id: 2, driver_name: '李小華', phone: '0923-456-789', team_id: 101, team_code: 'A01', district_name: '信義區', is_team_leader: false, plate_number: 'DEF-5678', has_stair_climber: false, gender: '女', notes: '', kpi_completed: 8, kpi_pct: 61.5, account_active: true, created_at: '2024-05-20' },
  { driver_id: 3, driver_name: '張志豪', phone: '0934-567-890', team_id: 102, team_code: 'B01', district_name: '大安區', is_team_leader: true, plate_number: 'GHI-9012', has_stair_climber: false, gender: '男', notes: '夜間不可派', kpi_completed: 13, kpi_pct: 100.0, account_active: true, created_at: '2023-11-10' },
  { driver_id: 4, driver_name: '陳美秀', phone: '0945-678-901', team_id: 102, team_code: 'B01', district_name: '大安區', is_team_leader: false, plate_number: 'JKL-3456', has_stair_climber: true, gender: '女', notes: '', kpi_completed: 5, kpi_pct: 38.5, account_active: false, created_at: '2024-02-05' },
  { driver_id: 5, driver_name: '林建國', phone: '0956-789-012', team_id: null, team_code: null, district_name: null, is_team_leader: false, plate_number: 'MNO-7890', has_stair_climber: false, gender: '男', notes: '新進司機', kpi_completed: 0, kpi_pct: 0, account_active: true, created_at: '2025-01-08' },
  { driver_id: 6, driver_name: '吳雅婷', phone: '0967-890-123', team_id: 103, team_code: 'C01', district_name: '松山區', is_team_leader: true, plate_number: 'PQR-1234', has_stair_climber: false, gender: '女', notes: '', kpi_completed: 11, kpi_pct: 84.6, account_active: true, created_at: '2024-06-12' },
];

const MOCK_TEAMS = [
  { team_id: 101, team_code: 'A01', district_name: '信義區' },
  { team_id: 102, team_code: 'B01', district_name: '大安區' },
  { team_id: 103, team_code: 'C01', district_name: '松山區' },
];

export default function AdminDriverManagement() {
  const [activeTab, setActiveTab] = useState('list');
  const [drivers, setDrivers] = useState([]);
  const [teams, setTeams] = useState(MOCK_TEAMS);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLeader, setFilterLeader] = useState('全部');
  const [filterTeam, setFilterTeam] = useState('全部');

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState({ isOpen: false, driver: null });
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [formData, setFormData] = useState({
    driver_name: '', phone: '', team_id: '', plate_number: '',
    gender: '', is_team_leader: false, has_stair_climber: false, notes: '', id_number: '',
  });

  // Transfer state
  const [transferTeamId, setTransferTeamId] = useState('');
  const [transferWarnings, setTransferWarnings] = useState([]);

  useEffect(() => {
    fetchDrivers();
  }, []);

  async function fetchDrivers() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/drivers/`);
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      setDrivers(data);
    } catch {
      setDrivers(MOCK_DRIVERS);
    }
    setLoading(false);
  }

  // Filtering
  const filtered = useMemo(() => {
    return drivers.filter(d => {
      const matchSearch =
        !searchQuery ||
        d.driver_name?.includes(searchQuery) ||
        d.phone?.includes(searchQuery) ||
        d.plate_number?.includes(searchQuery) ||
        d.team_code?.includes(searchQuery);
      const matchLeader =
        filterLeader === '全部' ||
        (filterLeader === '組長' && d.is_team_leader) ||
        (filterLeader === '一般' && !d.is_team_leader);
      const matchTeam =
        filterTeam === '全部' || String(d.team_id) === filterTeam;
      return matchSearch && matchLeader && matchTeam;
    });
  }, [drivers, searchQuery, filterLeader, filterTeam]);

  // Stats
  const stats = {
    total: drivers.length,
    leaders: drivers.filter(d => d.is_team_leader).length,
    active: drivers.filter(d => d.account_active).length,
    inactive: drivers.filter(d => !d.account_active).length,
  };

  const teamOptions = [...new Set(drivers.map(d => d.team_id).filter(Boolean))];

  // Open edit modal
  const openEditModal = (driver = null) => {
    if (driver) {
      setSelectedDriver(driver);
      setFormData({
        driver_name: driver.driver_name || '',
        phone: driver.phone || '',
        team_id: driver.team_id || '',
        plate_number: driver.plate_number || '',
        gender: driver.gender || '',
        is_team_leader: driver.is_team_leader || false,
        has_stair_climber: driver.has_stair_climber || false,
        notes: driver.notes || '',
        id_number: '',
      });
    } else {
      setSelectedDriver(null);
      setFormData({
        driver_name: '', phone: '', team_id: '', plate_number: '',
        gender: '', is_team_leader: false, has_stair_climber: false, notes: '', id_number: '',
      });
    }
    setShowEditModal(true);
  };

  const handleSaveDriver = async () => {
    if (!formData.driver_name.trim()) return alert('請輸入司機姓名');
    if (selectedDriver) {
      // update
      try {
        await fetch(`${API_BASE}/admin/drivers/${selectedDriver.driver_id}/`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } catch { /* mock fallback */ }
      setDrivers(prev => prev.map(d =>
        d.driver_id === selectedDriver.driver_id
          ? { ...d, ...formData }
          : d
      ));
    } else {
      // create
      if (!formData.team_id) return alert('組別 ID 為必填');
      try {
        const res = await fetch(`${API_BASE}/admin/drivers/create/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        const result = await res.json();
        if (result.driver_id) {
          setDrivers(prev => [...prev, {
            driver_id: result.driver_id,
            ...formData,
            team_code: teams.find(t => t.team_id == formData.team_id)?.team_code || null,
            kpi_completed: 0, kpi_pct: 0, account_active: true,
            created_at: new Date().toISOString(),
          }]);
        }
      } catch {
        setDrivers(prev => [...prev, {
          driver_id: Date.now(),
          ...formData,
          team_code: teams.find(t => t.team_id == formData.team_id)?.team_code || null,
          kpi_completed: 0, kpi_pct: 0, account_active: true,
          created_at: new Date().toISOString(),
        }]);
      }
    }
    setShowEditModal(false);
  };

  // Transfer
  const openTransferModal = (driver) => {
    setSelectedDriver(driver);
    setTransferTeamId('');
    setTransferWarnings([]);
    setShowTransferModal(true);
  };

  const handleTransfer = async () => {
    if (!transferTeamId) return alert('請選擇目標組別');
    try {
      const res = await fetch(`${API_BASE}/admin/drivers/${selectedDriver.driver_id}/transfer/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_team_id: transferTeamId }),
      });
      const result = await res.json();
      if (result.warnings?.length) {
        setTransferWarnings(result.warnings);
      }
    } catch { /* mock */ }
    setDrivers(prev => prev.map(d =>
      d.driver_id === selectedDriver.driver_id
        ? { ...d, team_id: Number(transferTeamId), team_code: teams.find(t => t.team_id == transferTeamId)?.team_code || null, is_team_leader: false }
        : d
    ));
    if (!transferWarnings.length) setShowTransferModal(false);
  };

  // Toggle account
  const handleToggleAccountClick = (driver) => {
    setShowConfirmModal({ isOpen: true, driver });
  };

  const executeToggleAccount = async () => {
    const driver = showConfirmModal.driver;
    if (!driver) return;
    const newActive = !driver.account_active;
    try {
      await fetch(`${API_BASE}/admin/drivers/${driver.driver_id}/toggle-status/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: newActive }),
      });
    } catch { /* mock */ }
    setDrivers(prev => prev.map(d =>
      d.driver_id === driver.driver_id ? { ...d, account_active: newActive } : d
    ));
    setShowConfirmModal({ isOpen: false, driver: null });
  };

  // KPI color
  const kpiColor = (pct) => {
    if (pct >= 100) return 'text-emerald-600 bg-emerald-50';
    if (pct >= 60) return 'text-blue-600 bg-blue-50';
    if (pct >= 30) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  const tabs = [
    { key: 'list', label: '查詢司機', icon: Search },
    { key: 'add', label: '新增司機', icon: Plus },
  ];

  if (loading) {
    return (
      <AdminLayout title="司機資料管理">
        <div className="flex items-center justify-center py-24">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="司機資料管理">
      {/* Tabs */}
      <div className="mb-6">
        <div className="inline-flex bg-slate-100 p-1.5 rounded-xl gap-1">
          {tabs.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => { setActiveTab(t.key); if (t.key === 'add') openEditModal(null); }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${
                  activeTab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Icon size={18} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stats */}
      <div className="mb-6 grid gap-4 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-gray-400">總司機數</p>
          <p className="mt-1 text-3xl font-black text-slate-800">{stats.total}</p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-gray-400">組長</p>
          <p className="mt-1 text-3xl font-black text-amber-600">{stats.leaders}</p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-gray-400">帳號啟用</p>
          <p className="mt-1 text-3xl font-black text-emerald-600">{stats.active}</p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-gray-400">帳號停用</p>
          <p className="mt-1 text-3xl font-black text-red-500">{stats.inactive}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="搜尋姓名、手機、車牌、組別..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <select value={filterLeader} onChange={e => setFilterLeader(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm outline-none focus:border-blue-500">
          <option value="全部">全部角色</option>
          <option value="組長">僅組長</option>
          <option value="一般">一般司機</option>
        </select>
        <select value={filterTeam} onChange={e => setFilterTeam(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm outline-none focus:border-blue-500">
          <option value="全部">全部組別</option>
          {teamOptions.map(tid => {
            const d = drivers.find(x => x.team_id === tid);
            return <option key={tid} value={tid}>{d?.team_code || `組 ${tid}`}</option>;
          })}
        </select>
        <button onClick={fetchDrivers} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-white shadow hover:bg-blue-700 transition-colors">
          <RefreshCw size={16} />
          重新整理
        </button>
      </div>

      {/* Driver List Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">找不到符合條件的司機</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                <tr>
                  <th className="px-6 py-3">司機</th>
                  <th className="px-6 py-3">聯絡資訊</th>
                  <th className="px-6 py-3">車輛</th>
                  <th className="px-6 py-3">小組與區域</th>
                  <th className="px-6 py-3">KPI</th>
                  <th className="px-6 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(driver => {
                  const isExpanded = expandedId === driver.driver_id;
                  return (
                    <React.Fragment key={driver.driver_id}>
                      {/* Main Row */}
                      <tr 
                        className="hover:bg-slate-50 transition-colors cursor-pointer"
                        onClick={() => setExpandedId(isExpanded ? null : driver.driver_id)}
                      >
                        {/* 司機 (Avatar + Name) */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`flex h-10 w-10 items-center justify-center rounded-full text-white font-bold text-sm shrink-0 shadow-sm ${
                              driver.is_team_leader ? 'bg-gradient-to-br from-amber-400 to-amber-500' : 'bg-gradient-to-br from-blue-400 to-blue-500'
                            }`}>
                              {driver.driver_name?.charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 text-base">{driver.driver_name}</span>
                                {driver.is_team_leader && (
                                  <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700">
                                    <Crown size={10} />組長
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${driver.account_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                  {driver.account_active ? '✅ 帳號啟用' : '❌ 帳號停用'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 聯絡資訊 */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Phone size={14} className="text-slate-400" />
                            {driver.phone}
                          </div>
                        </td>

                        {/* 車輛 */}
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-700">{driver.plate_number || '未填'}</div>
                          {driver.has_stair_climber && (
                            <div className="text-xs text-blue-600 mt-0.5 font-medium">🛵 具備爬梯機</div>
                          )}
                        </td>

                        {/* 小組與區域 */}
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-700">{driver.team_code || '未分組'}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{driver.district_name || '無行政區'}</div>
                        </td>

                        {/* KPI */}
                        <td className="px-6 py-4">
                          <div className={`inline-flex items-center px-2.5 py-1 rounded-lg font-bold border ${
                            driver.kpi_pct >= 100 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                            driver.kpi_pct >= 60 ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                            'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {driver.kpi_completed}/13 ({driver.kpi_pct}%)
                          </div>
                        </td>

                        {/* 操作按鈕 (stopPropagation 以免觸發 row click) */}
                        <td className="px-6 py-4 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button 
                              onClick={(e) => { e.stopPropagation(); openEditModal(driver); }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 text-xs font-bold transition-colors shadow-sm"
                            >
                              <Edit3 size={14} />編輯資料
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); openTransferModal(driver); }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-200 text-purple-700 bg-purple-50 hover:bg-purple-100 text-xs font-bold transition-colors shadow-sm"
                            >
                              <ArrowRightLeft size={14} />換組
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleToggleAccountClick(driver); }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors shadow-sm ${
                                driver.account_active ? 'border-red-200 text-red-700 bg-red-50 hover:bg-red-100' : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                              }`}
                            >
                              {driver.account_active ? <><ShieldOff size={14} />停用帳號</> : <><Shield size={14} />啟用帳號</>}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Extra Detail Row */}
                      {isExpanded && (
                        <tr>
                          <td colSpan="6" className="bg-slate-50 px-6 py-4 border-b border-slate-100">
                            <div className="grid grid-cols-3 gap-4 text-sm">
                              <div><span className="text-slate-500">性別：</span><span className="font-medium text-slate-900">{driver.gender || '未填'}</span></div>
                              <div><span className="text-slate-500">加入日期：</span><span className="font-medium text-slate-900">{driver.created_at?.split('T')[0]}</span></div>
                              <div><span className="text-slate-500">備註：</span><span className="font-medium text-slate-900">{driver.notes || '無'}</span></div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ==================== Edit/Create Modal ==================== */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl flex flex-col max-h-[90vh] rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <h2 className="text-xl font-bold text-slate-900">{selectedDriver ? '編輯司機資料' : '新增司機'}</h2>
              <button onClick={() => setShowEditModal(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">司機姓名 *</label>
                  <input type="text" value={formData.driver_name} onChange={e => setFormData({ ...formData, driver_name: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">手機號碼</label>
                  <input type="text" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">組別 ID *</label>
                  <select value={formData.team_id} onChange={e => setFormData({ ...formData, team_id: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none">
                    <option value="">請選擇組別</option>
                    {teams.map(t => <option key={t.team_id} value={t.team_id}>{t.team_code} ({t.district_name})</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">車牌號碼</label>
                  <input type="text" value={formData.plate_number} onChange={e => setFormData({ ...formData, plate_number: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">身分證字號</label>
                  <input type="text" value={formData.id_number} onChange={e => setFormData({ ...formData, id_number: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">性別</label>
                  <select value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none">
                    <option value="">請選擇</option>
                    <option value="男">男</option>
                    <option value="女">女</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formData.is_team_leader} onChange={e => setFormData({ ...formData, is_team_leader: e.target.checked })} className="rounded border-slate-300" />
                  <span className="text-sm font-medium text-slate-700">是否為組長</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formData.has_stair_climber} onChange={e => setFormData({ ...formData, has_stair_climber: e.target.checked })} className="rounded border-slate-300" />
                  <span className="text-sm font-medium text-slate-700">具備爬梯機</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">備註</label>
                <textarea value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none resize-none" />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 p-6 bg-slate-50 rounded-b-2xl">
              <button onClick={() => setShowEditModal(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">取消</button>
              <button onClick={handleSaveDriver} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm">
                {selectedDriver ? '儲存變更' : '新增司機'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== Transfer Modal ==================== */}
      {showTransferModal && selectedDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <h2 className="text-xl font-bold text-slate-900">司機換組</h2>
              <button onClick={() => setShowTransferModal(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
            </div>

            <div className="p-6 space-y-5">
              <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                <p className="text-sm text-slate-500">司機</p>
                <p className="font-bold text-slate-900">{selectedDriver.driver_name}</p>
                <p className="text-sm text-slate-500 mt-1">目前組別：{selectedDriver.team_code || '未分組'}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">新組別</label>
                <select value={transferTeamId} onChange={e => setTransferTeamId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 outline-none">
                  <option value="">請選擇新組別</option>
                  {teams.filter(t => t.team_id !== selectedDriver.team_id).map(t => (
                    <option key={t.team_id} value={t.team_id}>{t.team_code} ({t.district_name})</option>
                  ))}
                </select>
              </div>

              {transferWarnings.length > 0 && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
                  {transferWarnings.map((w, i) => (
                    <p key={i} className="text-sm text-amber-700 font-medium">⚠️ {w}</p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 p-6 bg-slate-50 rounded-b-2xl">
              <button onClick={() => setShowTransferModal(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">取消</button>
              <button onClick={handleTransfer} className="rounded-lg bg-purple-600 px-6 py-2 text-sm font-medium text-white hover:bg-purple-700 shadow-sm">確認換組</button>
            </div>
          </div>
        </div>
      )}
      {/* ==================== Confirm Modal ==================== */}
      {showConfirmModal.isOpen && showConfirmModal.driver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden text-center">
            <div className="p-6">
              <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full mb-4 ${
                showConfirmModal.driver.account_active ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
              }`}>
                {showConfirmModal.driver.account_active ? <ShieldOff size={32} /> : <Shield size={32} />}
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">
                確定要{showConfirmModal.driver.account_active ? '停用' : '啟用'}帳號？
              </h3>
              <p className="text-slate-500 text-sm">
                即將{showConfirmModal.driver.account_active ? '停用' : '啟用'}司機 <span className="font-bold text-slate-800">{showConfirmModal.driver.driver_name}</span> 的帳號權限。
              </p>
            </div>
            <div className="flex border-t border-slate-100 bg-slate-50/50">
              <button 
                onClick={() => setShowConfirmModal({ isOpen: false, driver: null })}
                className="flex-1 py-3.5 text-sm font-bold text-slate-500 hover:bg-slate-100 transition-colors border-r border-slate-100"
              >
                取消
              </button>
              <button 
                onClick={executeToggleAccount}
                className={`flex-1 py-3.5 text-sm font-bold transition-colors ${
                  showConfirmModal.driver.account_active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'
                }`}
              >
                確認{showConfirmModal.driver.account_active ? '停用' : '啟用'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../component/AdminLayout';
import {
  Search, Plus, X, Edit3, UserCog, RefreshCw,
  Ban, Check, Eye, Shield, ShieldOff
} from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://127.0.0.1:8000/api';

export default function AdminPassengerManagement() {
  const [passengers, setPassengers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLtc, setFilterLtc] = useState('全部');

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState({ isOpen: false, passenger: null });
  const [selectedPassenger, setSelectedPassenger] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [detailTab, setDetailTab] = useState('info');
  const [detailRides, setDetailRides] = useState(null);
  const [detailAuditLogs, setDetailAuditLogs] = useState(null);
  
  const [formData, setFormData] = useState({
    passenger_name: '', phone: '', id_number: '',
    is_ltc_eligible: false, ltc_subsidy_type: 'none', care_level: '',
    home_address: '', preferred_driver_id: '', need_stair: false, notes: '',
    companion_name: '', companion_phone: '',
    driver_phone: '', preferred_driver_name: ''
  });

  const [driverQuery, setDriverQuery] = useState({ status: 'idle', name: '', errorMsg: '' });

  useEffect(() => {
    fetchPassengers();
  }, [filterLtc]);

  const fetchPassengers = async () => {
    setLoading(true);
    try {
      let url = `${API_BASE}/admin/passengers/?search=${searchQuery}`;
      if (filterLtc !== '全部') {
        url += `&is_ltc_eligible=${filterLtc === 'true'}`;
      }
      
      const res = await axios.get(url);
      setPassengers(res.data);
    } catch (err) {
      console.error(err);
      alert('無法載入乘客資料');
    } finally {
      setLoading(false);
    }
  };

  const fetchDetail = async (id) => {
    try {
      const res = await axios.get(`${API_BASE}/admin/passengers/${id}/`);
      setDetailData(res.data);
      setDetailTab('info');
      setDetailRides(null);
      setDetailAuditLogs(null);
      setShowDetailModal(true);
    } catch (err) {
      alert('無法載入乘客詳情');
    }
  };

  const fetchDetailRides = async (id) => {
    try {
      const res = await axios.get(`${API_BASE}/admin/passengers/${id}/rides/`);
      setDetailRides(res.data);
    } catch (err) {
      console.error(err);
      setDetailRides([]);
    }
  };

  const fetchDetailAuditLogs = async (id) => {
    try {
      const res = await axios.get(`${API_BASE}/admin/passengers/${id}/audit-logs/`);
      setDetailAuditLogs(res.data);
    } catch (err) {
      console.error(err);
      setDetailAuditLogs([]);
    }
  };

  const handleSearch = (e) => {
    if (e.key === 'Enter') {
      fetchPassengers();
    }
  };

  const openCreate = () => {
    setSelectedPassenger(null);
    setFormData({
      passenger_name: '', phone: '', id_number: '',
      is_ltc_eligible: false, ltc_subsidy_type: 'none', care_level: '',
      home_address: '', preferred_driver_id: '', need_stair: false, notes: '',
      companion_name: '', companion_phone: '',
      driver_phone: '', preferred_driver_name: ''
    });
    setDriverQuery({ status: 'idle', name: '', errorMsg: '' });
    setShowEditModal(true);
  };

  const openEdit = (p) => {
    setSelectedPassenger(p);
    setFormData({
      passenger_name: p.passenger_name || '',
      phone: p.phone || '',
      id_number: p.id_number || '',
      is_ltc_eligible: p.is_ltc_eligible || false,
      ltc_subsidy_type: p.ltc_subsidy_type || 'none',
      care_level: p.care_level || '',
      home_address: p.home_address || '',
      preferred_driver_id: p.preferred_driver_id || '',
      need_stair: p.need_stair || false,
      notes: p.notes || '',
      companion_name: p.companion_name || '',
      companion_phone: p.companion_phone || '',
      driver_phone: p.preferred_driver_phone || '',
      preferred_driver_name: p.preferred_driver_name || ''
    });
    setDriverQuery({ status: 'idle', name: '', errorMsg: '' });
    setShowEditModal(true);
  };

  const savePassenger = async () => {
    if (!formData.passenger_name || !formData.phone) {
      alert('請填寫必填欄位 (姓名、電話)');
      return;
    }

    try {
      const isEdit = !!selectedPassenger;
      const url = isEdit 
        ? `${API_BASE}/admin/passengers/${selectedPassenger.passenger_id}/update/`
        : `${API_BASE}/admin/passengers/create/`;
      
      const method = isEdit ? 'PATCH' : 'POST';

      if (method === 'PATCH') {
        await axios.patch(url, formData);
      } else {
        await axios.post(url, formData);
      }

      alert(isEdit ? '已成功更新乘客資料' : '已成功新增乘客');
      setShowEditModal(false);
      fetchPassengers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleQueryDriver = async () => {
    if (!formData.driver_phone) {
        setDriverQuery({ status: 'error', errorMsg: '請輸入司機電話號碼', name: '' });
        return;
    }
    setDriverQuery({ status: 'loading', errorMsg: '', name: '' });
    try {
        const res = await axios.get(`${API_BASE}/drivers/lookup/?phone_number=${formData.driver_phone}`);
        if (res.data.status === 'success') {
            setDriverQuery({ status: 'success', errorMsg: '', name: res.data.driver_name });
            setFormData(prev => ({ ...prev, preferred_driver_id: res.data.driver_id }));
        } else {
            setDriverQuery({ status: 'error', errorMsg: '查無此司機', name: '' });
        }
    } catch (err) {
        setDriverQuery({ status: 'error', errorMsg: '查無此司機', name: '' });
    }
  };

  const handleToggleStatusClick = (p) => {
    setShowConfirmModal({ isOpen: true, passenger: p });
  };

  const executeToggleStatus = async () => {
    const p = showConfirmModal.passenger;
    if (!p) return;
    try {
      await axios.post(`${API_BASE}/admin/passengers/${p.passenger_id}/toggle-status/`);
      fetchPassengers();
      setShowConfirmModal({ isOpen: false, passenger: null });
    } catch (err) {
      alert(err.message);
    }
  };

  const stats = useMemo(() => {
    return {
      total: passengers.length,
      ltc: passengers.filter(p => p.is_ltc_eligible).length,
      selfPay: passengers.filter(p => !p.is_ltc_eligible).length,
      disabled: passengers.filter(p => !p.account_active).length,
    };
  }, [passengers]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  };

  return (
    <AdminLayout title="乘客資料管理">
      {/* 頂部操作與統計 */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex gap-2 p-1 bg-slate-200/50 rounded-xl">
          <button className="px-6 py-2.5 rounded-lg text-sm font-bold bg-white text-slate-900 shadow-sm">
            查詢乘客
          </button>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-white text-sm font-bold shadow hover:bg-blue-700 transition-colors"
        >
          <Plus size={18} />
          新增乘客
        </button>
      </div>

      {/* Stats */}
      <div className="mb-6 grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: '總乘客數', value: stats.total, color: 'text-slate-800' },
          { label: '長照資格', value: stats.ltc, color: 'text-blue-600' },
          { label: '一般自費', value: stats.selfPay, color: 'text-emerald-600' },
          { label: '停用帳號', value: stats.disabled, color: 'text-gray-400' },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-white p-4 shadow-sm">
            <p className="text-xs font-bold uppercase text-gray-400">{s.label}</p>
            <p className={`mt-1 text-2xl font-black ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="搜尋乘客姓名或電話..." 
            value={searchQuery} 
            onChange={e => setSearchQuery(e.target.value)}
            onKeyDown={handleSearch}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" 
          />
        </div>
        <select 
          value={filterLtc} 
          onChange={e => setFilterLtc(e.target.value)} 
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm outline-none focus:border-blue-500"
        >
          <option value="全部">身分資格 (全部)</option>
          <option value="true">長照資格</option>
          <option value="false">一般自費</option>
        </select>
        <button 
          onClick={fetchPassengers} 
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-white shadow hover:bg-slate-800 transition-colors"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />重新搜尋
        </button>
      </div>

      {/* ==================== Table List ==================== */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
        {loading ? (
          <div className="p-12 text-center text-slate-500">載入中...</div>
        ) : passengers.length === 0 ? (
          <div className="p-12 text-center text-slate-500">找不到符合條件的乘客</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                <tr>
                  <th className="px-6 py-4">乘客姓名 / 狀態</th>
                  <th className="px-6 py-4">聯絡資訊</th>
                  <th className="px-6 py-4">身分資格</th>
                  <th className="px-6 py-4">住家地址</th>
                  <th className="px-6 py-4">指定司機</th>
                  <th className="px-6 py-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {passengers.map(p => {
                  const isExpanded = expandedId === p.passenger_id;
                  return (
                    <React.Fragment key={p.passenger_id}>
                      <tr className="hover:bg-slate-50 transition-colors group cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : p.passenger_id)}>
                        {/* 姓名與狀態 */}
                        <td className="px-6 py-4 align-top">
                          <div className="flex items-start gap-3">
                            <div className="h-10 w-10 shrink-0 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                              <UserCog size={20} />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-base">{p.passenger_name}</p>
                              <div className="mt-1">
                                {p.account_active ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                    <Check size={10} /> 啟用中
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                                    <Ban size={10} /> 已停用
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 聯絡資訊 */}
                        <td className="px-6 py-4 align-top">
                          <p className="font-medium text-slate-700">{p.phone}</p>
                          {p.companion_name && (
                            <p className="text-xs text-slate-500 mt-1">陪同：{p.companion_name}</p>
                          )}
                        </td>

                        {/* 身分資格 */}
                        <td className="px-6 py-4 align-top">
                          <div className="flex flex-col items-start gap-1">
                            {p.is_ltc_eligible ? (
                              <>
                                <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">長照資格</span>
                                {p.ltc_subsidy_type !== 'none' && (
                                  <span className="text-xs text-slate-500 mt-0.5">{p.ltc_subsidy_type}</span>
                                )}
                              </>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">自費乘客</span>
                            )}
                          </div>
                        </td>

                        {/* 住家地址 */}
                        <td className="px-6 py-4 align-top whitespace-normal min-w-[200px]">
                          <p className="text-sm text-slate-700 line-clamp-2">{p.home_address || '—'}</p>
                        </td>

                        {/* 指定司機 */}
                        <td className="px-6 py-4 align-top">
                          <p className={`text-sm ${p.preferred_driver_name ? 'font-medium text-slate-900' : 'text-slate-400'}`}>
                            {p.preferred_driver_name || '無'}
                          </p>
                        </td>

                        {/* 操作按鈕 */}
                        <td className="px-6 py-4 align-top text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button onClick={(e) => { e.stopPropagation(); fetchDetail(p.passenger_id); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 text-xs font-bold transition-colors shadow-sm">
                              <Eye size={14} /> 詳情
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); openEdit(p); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 bg-slate-50 hover:bg-slate-100 text-xs font-bold transition-colors shadow-sm">
                              <Edit3 size={14} /> 編輯資料
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); handleToggleStatusClick(p); }} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors shadow-sm ${p.account_active ? 'border-red-200 text-red-700 bg-red-50 hover:bg-red-100' : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'}`}>
                              {p.account_active ? <><ShieldOff size={14} /> 停用帳號</> : <><Shield size={14} /> 啟用帳號</>}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* 展開之詳細資訊列 */}
                      {isExpanded && (
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                          <td colSpan={6} className="px-6 py-4 p-0">
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 p-4 rounded-xl bg-white border border-slate-200 m-2 shadow-sm">
                              <div>
                                <p className="text-xs font-bold text-slate-400 uppercase mb-1">身分證字號</p>
                                <p className="text-sm font-medium text-slate-800">{p.id_number || '—'}</p>
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-400 uppercase mb-1">主要陪同者 / 電話</p>
                                <p className="text-sm font-medium text-slate-800">{p.companion_name || '—'} {p.companion_phone ? `(${p.companion_phone})` : ''}</p>
                              </div>
                              <div className="lg:col-span-2">
                                <p className="text-xs font-bold text-slate-400 uppercase mb-1">備註 / 身體狀況</p>
                                <p className="text-sm text-slate-700">{p.notes || '—'}</p>
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-400 uppercase mb-1">建立時間</p>
                                <p className="text-sm text-slate-600">{formatDate(p.created_at)}</p>
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-400 uppercase mb-1">建置人</p>
                                <p className="text-sm text-slate-600">{p.created_by_name || '—'}</p>
                              </div>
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

      {/* ==================== Modal: Edit/Create ==================== */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b p-6">
              <h2 className="text-xl font-bold text-slate-900">{selectedPassenger ? '編輯乘客資料' : '新增乘客'}</h2>
              <button onClick={() => setShowEditModal(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">姓名 *</label>
                  <input type="text" value={formData.passenger_name} onChange={e => setFormData({...formData, passenger_name: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" placeholder="王大明" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">手機號碼 *</label>
                  <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" placeholder="0912-345-678" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">身分證字號</label>
                  <input type="text" value={formData.id_number} onChange={e => setFormData({...formData, id_number: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" placeholder="A123456789" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">指定司機電話</label>
                  <div className="flex gap-2">
                    <input type="text" value={formData.driver_phone} onChange={e => {
                      setFormData({...formData, driver_phone: e.target.value, preferred_driver_id: ''});
                      setDriverQuery({ status: 'idle', name: '', errorMsg: '' });
                    }} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" placeholder="司機手機號碼查詢" />
                    <button type="button" onClick={handleQueryDriver} disabled={driverQuery.status === 'loading'} className="px-3 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold hover:bg-blue-100 transition whitespace-nowrap">
                      {driverQuery.status === 'loading' ? '...' : '查詢'}
                    </button>
                  </div>
                  {driverQuery.status === 'success' && <p className="text-emerald-600 text-xs font-bold pt-1">已確認：{driverQuery.name}</p>}
                  {driverQuery.status === 'error' && <p className="text-red-500 text-xs font-bold pt-1">{driverQuery.errorMsg}</p>}
                  {driverQuery.status === 'idle' && formData.preferred_driver_name && <p className="text-blue-600 text-xs font-bold pt-1">目前指定：{formData.preferred_driver_name}</p>}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h3 className="font-bold text-slate-800 mb-4">身分與長照資格</h3>
                <div className="flex items-center gap-3 mb-4">
                  <input type="checkbox" id="ltc_check" checked={formData.is_ltc_eligible} onChange={e => setFormData({...formData, is_ltc_eligible: e.target.checked})} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <label htmlFor="ltc_check" className="text-sm font-medium text-slate-700">具備長照資格</label>
                </div>
                {formData.is_ltc_eligible && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">長照等級</label>
                      <select value={formData.care_level} onChange={e => setFormData({...formData, care_level: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500">
                        <option value="">請選擇</option>
                        {[2, 3, 4, 5, 6, 7, 8].map(l => <option key={l} value={l}>第 {l} 級</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">社會身份別</label>
                      <select value={formData.ltc_subsidy_type} onChange={e => setFormData({...formData, ltc_subsidy_type: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500">
                        <option value="none">請選擇補助類型</option>
                        <option value="一般">一般戶</option>
                        <option value="低收入戶">低收入戶</option>
                        <option value="中低收入戶">中低收入戶</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h3 className="font-bold text-slate-800 mb-4">聯絡資訊與陪同者</h3>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">住家地址 (必填)</label>
                    <input type="text" value={formData.home_address} onChange={e => setFormData({...formData, home_address: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" placeholder="台北市信義區..." />
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">主要陪同者姓名</label>
                      <input type="text" value={formData.companion_name} onChange={e => setFormData({...formData, companion_name: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">陪同者電話</label>
                      <input type="text" value={formData.companion_phone} onChange={e => setFormData({...formData, companion_phone: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <input type="checkbox" id="need_stair_check" checked={formData.need_stair} onChange={e => setFormData({...formData, need_stair: e.target.checked})} className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                  <label htmlFor="need_stair_check" className="text-sm font-medium text-slate-700">此乘客需要安排爬梯機</label>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6 space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">備註 / 身體狀況</label>
                <textarea rows={3} value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 resize-none" placeholder="需使用輪椅，或其他特殊需求..." />
              </div>

            </div>

            <div className="flex justify-end gap-3 border-t p-6 bg-slate-50 rounded-b-2xl">
              <button onClick={() => setShowEditModal(false)} className="rounded-lg px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors">取消</button>
              <button onClick={savePassenger} className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-blue-700 transition-colors">儲存設定</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== Modal: Detail (Tabbed) ==================== */}
      {showDetailModal && detailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b p-6">
              <h2 className="text-xl font-bold text-slate-900">乘客 {detailData.passenger_name} 詳細資訊</h2>
              <button onClick={() => { setShowDetailModal(false); setDetailTab('info'); }} className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-50/50 px-6">
              {[
                { key: 'info', label: '基本資料' },
                { key: 'rides', label: '搭乘紀錄' },
                { key: 'audit', label: '異動紀錄' },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => {
                    setDetailTab(tab.key);
                    if (tab.key === 'rides' && detailRides === null) fetchDetailRides(detailData.passenger_id);
                    if (tab.key === 'audit' && detailAuditLogs === null) fetchDetailAuditLogs(detailData.passenger_id);
                  }}
                  className={`px-5 py-3 text-sm font-bold transition-colors relative ${
                    detailTab === tab.key
                      ? 'text-blue-600'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {tab.label}
                  {detailTab === tab.key && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t" />
                  )}
                </button>
              ))}
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {/* ===== Tab 1: 基本資料 ===== */}
              {detailTab === 'info' && (
                <div className="space-y-6">
                  {/* Account Status */}
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                      <UserCog size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">{detailData.passenger_name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        {detailData.account_active ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <Check size={10} /> 帳號啟用中
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                            <Ban size={10} /> 帳號已停用
                          </span>
                        )}
                        <span className="text-xs text-slate-500">建立時間：{formatDate(detailData.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Data grid */}
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">聯絡電話</p>
                        <p className="font-medium text-slate-900">{detailData.phone || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">身分證字號</p>
                        <p className="font-medium text-slate-900">{detailData.id_number || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">指定司機</p>
                        <p className="font-medium text-slate-900">{detailData.preferred_driver_name || '無'}</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">長照資格</p>
                        <p className="font-medium text-slate-900">
                          {detailData.is_ltc_eligible ? `✅ 是 (${detailData.ltc_subsidy_type})` : '❌ 否 (一般自費)'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">主要陪同者</p>
                        <p className="font-medium text-slate-900">{detailData.companion_name || '無'}</p>
                        {detailData.companion_phone && <p className="text-xs text-slate-500 mt-0.5">{detailData.companion_phone}</p>}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">歷史搭乘次數</p>
                        <p className="font-medium text-slate-900">{detailData.rides_count} 趟 <span className="text-xs text-slate-400">(含補助 {detailData.subsidized_rides_count} 趟)</span></p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">住家地址</p>
                    <p className="font-medium text-slate-900 p-3 bg-slate-50 rounded-lg">{detailData.home_address || '—'}</p>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">備註 / 身體狀況</p>
                    <p className="text-sm text-slate-700 p-3 bg-slate-50 rounded-lg whitespace-pre-wrap">{detailData.notes || '—'}</p>
                  </div>
                </div>
              )}

              {/* ===== Tab 2: 搭乘紀錄 (Scenario 5) ===== */}
              {detailTab === 'rides' && (
                <div>
                  {/* Scenario 5: 不具長照資格時隱藏補助資訊 */}
                  {!detailData.is_ltc_eligible && (
                    <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 font-medium">
                      此乘客為一般自費乘客，以下僅顯示自費搭乘紀錄。
                    </div>
                  )}

                  {detailRides === null ? (
                    <div className="p-8 text-center text-slate-400">載入中...</div>
                  ) : detailRides.length === 0 ? (
                    <div className="p-8 text-center text-slate-400">此乘客目前無搭乘紀錄</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                          <tr>
                            <th className="px-4 py-3">搭乘日期</th>
                            <th className="px-4 py-3">時間</th>
                            <th className="px-4 py-3">上車地點</th>
                            <th className="px-4 py-3">下車地點</th>
                            {/* Scenario 5: 有長照才顯示補助欄 */}
                            {detailData.is_ltc_eligible && <th className="px-4 py-3">補助</th>}
                            <th className="px-4 py-3">司機</th>
                            <th className="px-4 py-3">狀態</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {detailRides.map(ride => (
                            <tr key={ride.ride_id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 font-medium text-slate-800">{ride.ride_date}</td>
                              <td className="px-4 py-3 text-slate-600">{ride.ride_time || '—'}</td>
                              <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{ride.pickup_address || '—'}</td>
                              <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{ride.dropoff_address || '—'}</td>
                              {detailData.is_ltc_eligible && (
                                <td className="px-4 py-3">
                                  {ride.is_subsidized ? (
                                    <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">長照補助</span>
                                  ) : (
                                    <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">自費</span>
                                  )}
                                </td>
                              )}
                              <td className="px-4 py-3 text-slate-600">{ride.driver_name || '—'}</td>
                              <td className="px-4 py-3">
                                <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                                  ride.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                  ride.status === 'cancelled' ? 'bg-red-50 text-red-700 border border-red-200' :
                                  'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}>
                                  {ride.status === 'completed' ? '已完成' :
                                   ride.status === 'cancelled' ? '已取消' :
                                   ride.status === 'pending' ? '待處理' :
                                   ride.status === 'assigned' ? '已指派' :
                                   ride.status || '—'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ===== Tab 3: 異動紀錄 (Scenario 6) ===== */}
              {detailTab === 'audit' && (
                <div>
                  {detailAuditLogs === null ? (
                    <div className="p-8 text-center text-slate-400">載入中...</div>
                  ) : detailAuditLogs.length === 0 ? (
                    <div className="p-8 text-center text-slate-400">此乘客目前無異動紀錄</div>
                  ) : (
                    <div className="space-y-4">
                      {detailAuditLogs.map(log => (
                        <div key={log.log_id} className="flex gap-4 items-start p-4 bg-slate-50 rounded-xl border border-slate-200">
                          <div className="mt-1 h-3 w-3 shrink-0 rounded-full bg-blue-500" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-800">
                                {log.action_type === 'ltc_eligibility_change' ? '長照資格異動' : log.action_type}
                              </span>
                              <span className="text-xs text-slate-400">{formatDate(log.created_at)}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">操作人：{log.action_by}</p>
                            {log.changed_fields && (
                              <div className="mt-2 p-3 bg-white rounded-lg border border-slate-100 text-xs">
                                {Object.entries(log.changed_fields).map(([field, values]) => (
                                  <div key={field} className="flex items-center gap-2 py-1">
                                    <span className="font-bold text-slate-600">{field === 'is_ltc_eligible' ? '長照資格' : field}：</span>
                                    <span className="text-red-500 line-through">{String(values.old === true ? '是' : values.old === false ? '否' : values.old)}</span>
                                    <span className="text-slate-400">→</span>
                                    <span className="text-emerald-600 font-bold">{String(values.new === true ? '是' : values.new === false ? '否' : values.new)}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="border-t p-6 bg-slate-50 rounded-b-2xl">
              <button onClick={() => { setShowDetailModal(false); setDetailTab('info'); }} className="w-full rounded-lg bg-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-300 transition-colors">關閉</button>
            </div>
          </div>
        </div>
      )}
      {/* ==================== Confirm Modal ==================== */}
      {showConfirmModal.isOpen && showConfirmModal.passenger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden text-center">
            <div className="p-6">
              <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full mb-4 ${
                showConfirmModal.passenger.account_active ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
              }`}>
                {showConfirmModal.passenger.account_active ? <ShieldOff size={32} /> : <Shield size={32} />}
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">
                確定要{showConfirmModal.passenger.account_active ? '停用' : '啟用'}帳號？
              </h3>
              <p className="text-slate-500 text-sm">
                即將{showConfirmModal.passenger.account_active ? '停用' : '啟用'}乘客 <span className="font-bold text-slate-800">{showConfirmModal.passenger.passenger_name}</span> 的帳號權限。
              </p>
            </div>
            <div className="flex border-t border-slate-100 bg-slate-50/50">
              <button 
                onClick={() => setShowConfirmModal({ isOpen: false, passenger: null })}
                className="flex-1 py-3.5 text-sm font-bold text-slate-500 hover:bg-slate-100 transition-colors border-r border-slate-100"
              >
                取消
              </button>
              <button 
                onClick={executeToggleStatus}
                className={`flex-1 py-3.5 text-sm font-bold transition-colors ${
                  showConfirmModal.passenger.account_active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'
                }`}
              >
                確認{showConfirmModal.passenger.account_active ? '停用' : '啟用'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

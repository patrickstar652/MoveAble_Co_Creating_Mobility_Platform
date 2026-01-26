import React, { useState, useEffect } from 'react';
import { UserPlus, Send, Clock, CheckCircle, XCircle, AlertCircle, Loader2, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DriverRequest = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [requests, setRequests] = useState([]);
    const [showRequestForm, setShowRequestForm] = useState(false);
    
    // 申請表單
    const [formData, setFormData] = useState({
        driverCount: 1,
        splitMethod: 'new_team', // 拆分方式: new_team(新組), expand_current(擴充現有), merge_teams(合併組別)
        reason: '',
        urgency: 'normal',
        requirements: '',
        expectedStartDate: ''
    });

    // 目前司機統計（模擬數據）
    const [driverStats, setDriverStats] = useState({
        current: 8,
        approved: 2, // 已批准但尚未到職
        pending: 1,  // 待審核
        total: 8     // 目前實際在職
    });

    // 現況數據
    const [currentStats, setCurrentStats] = useState({
        totalDrivers: 8,
        totalPassengers: 35,
        passengerLimit: 50,
        serviceArea: '台北市中正區、大安區、信義區'
    });

    useEffect(() => {
        fetchRequests();
        fetchDriverStats();
    }, []);

    const fetchRequests = async () => {
        try {
            setLoading(true);
            // TODO: 替換為實際 API
            // const response = await axios.get(`/api/leaders/${user.id}/driver-requests`);
            // setRequests(response.data);
            
            // 模擬數據
            setTimeout(() => {
                setRequests([
                    {
                        id: 1,
                        driverCount: 2,
                        reason: '業務量增加，需要額外人力支援',
                        urgency: 'high',
                        status: 'pending',
                        createdAt: '2026-01-20 10:30',
                        updatedAt: '2026-01-20 10:30'
                    },
                    {
                        id: 2,
                        driverCount: 1,
                        reason: '司機 #105 即將退休，需要替補人員',
                        urgency: 'normal',
                        status: 'approved',
                        createdAt: '2026-01-15 14:20',
                        updatedAt: '2026-01-18 09:15',
                        approvedAt: '2026-01-18 09:15',
                        approvedBy: '管理員 張小明'
                    },
                    {
                        id: 3,
                        driverCount: 3,
                        reason: '擴大服務範圍至新區域',
                        urgency: 'urgent',
                        status: 'rejected',
                        createdAt: '2026-01-10 16:45',
                        updatedAt: '2026-01-12 11:30',
                        rejectedReason: '目前人力已充足，建議先優化現有排班'
                    }
                ]);
                setLoading(false);
            }, 800);
        } catch (error) {
            console.error('載入申請記錄失敗:', error);
            setLoading(false);
        }
    };

    const fetchDriverStats = async () => {
        try {
            // TODO: 替換為實際 API
            // const response = await axios.get(`/api/leaders/${user.id}/driver-stats`);
            // setDriverStats(response.data);
        } catch (error) {
            console.error('載入司機統計失敗:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // TODO: 替換為實際 API
            // await axios.post(`/api/leaders/${user.id}/driver-requests`, formData);
            
            console.log('申請資料:', formData);
            alert('申請已送出，等待管理員審核');
            setShowRequestForm(false);
            setFormData({
                driverCount: 1,
                splitMethod: 'new_team',
                reason: '',
                urgency: 'normal',
                requirements: '',
                expectedStartDate: ''
            });
            fetchRequests();
        } catch (error) {
            console.error('送出申請失敗:', error);
            alert('送出失敗，請稍後再試');
        }
    };

    const getStatusConfig = (status) => {
        switch (status) {
            case 'pending':
                return {
                    label: '待審核',
                    color: 'bg-amber-100 text-amber-700 border-amber-300',
                    icon: <Clock size={16} />
                };
            case 'approved':
                return {
                    label: '已批准',
                    color: 'bg-green-100 text-green-700 border-green-300',
                    icon: <CheckCircle size={16} />
                };
            case 'rejected':
                return {
                    label: '已拒絕',
                    color: 'bg-red-100 text-red-700 border-red-300',
                    icon: <XCircle size={16} />
                };
            default:
                return {
                    label: status,
                    color: 'bg-gray-100 text-gray-700 border-gray-300',
                    icon: <AlertCircle size={16} />
                };
        }
    };

    const getUrgencyConfig = (urgency) => {
        switch (urgency) {
            case 'urgent':
                return { label: '緊急', color: 'text-red-600 font-bold' };
            case 'high':
                return { label: '高', color: 'text-orange-600 font-semibold' };
            case 'normal':
                return { label: '普通', color: 'text-blue-600' };
            case 'low':
                return { label: '低', color: 'text-gray-600' };
            default:
                return { label: urgency, color: 'text-gray-600' };
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <UserPlus className="text-blue-600" size={32} />
                        申請新增司機
                    </h1>
                    <p className="text-gray-500 mt-1">提交司機人力需求申請</p>
                </div>

                {/* 現況數據卡片 */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-gray-100">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">本組現況數據</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                            <p className="text-sm text-blue-600 mb-1">總司機數</p>
                            <p className="text-3xl font-bold text-blue-700">{currentStats.totalDrivers} 人</p>
                        </div>
                        
                        <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                            <p className="text-sm text-green-600 mb-1">總乘客人數</p>
                            <p className="text-3xl font-bold text-green-700">
                                {currentStats.totalPassengers} 
                                <span className="text-lg text-gray-500"> / {currentStats.passengerLimit}</span>
                            </p>
                            <div className="mt-2 w-full bg-green-200 rounded-full h-2">
                                <div 
                                    className="bg-green-600 h-2 rounded-full transition-all"
                                    style={{ width: `${(currentStats.totalPassengers / currentStats.passengerLimit) * 100}%` }}
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                {((currentStats.totalPassengers / currentStats.passengerLimit) * 100).toFixed(0)}% 使用率
                            </p>
                        </div>
                        
                        <div className="bg-purple-50 rounded-xl p-4 border border-purple-200">
                            <p className="text-sm text-purple-600 mb-1">負責區域</p>
                            <p className="text-sm font-semibold text-purple-700 leading-relaxed">
                                {currentStats.serviceArea}
                            </p>
                        </div>
                    </div>
                    
                    {/* 滿載警告 */}
                    {(currentStats.totalPassengers / currentStats.passengerLimit) > 0.8 && (
                        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
                            <AlertCircle className="text-amber-600" size={20} />
                            <p className="text-sm text-amber-700">
                                <strong>⚠️ 接近滿載上限：</strong>
                                目前乘客數已達 {((currentStats.totalPassengers / currentStats.passengerLimit) * 100).toFixed(0)}%，建議申請增加司機人力
                            </p>
                        </div>
                    )}
                </div>

                {/* 新增申請按鈕 */}
                <div className="mb-6">
                    <button
                        onClick={() => setShowRequestForm(true)}
                        className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors shadow-lg"
                    >
                        <UserPlus size={20} />
                        提交新申請
                    </button>
                </div>

                {/* 申請記錄列表 */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                        <h2 className="text-lg font-semibold text-gray-800">申請記錄</h2>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="animate-spin text-blue-600" size={40} />
                        </div>
                    ) : requests.length === 0 ? (
                        <div className="p-12 text-center text-gray-400">
                            <UserPlus className="mx-auto mb-3 text-gray-300" size={48} />
                            <p>目前沒有申請記錄</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {requests.map((request) => {
                                const statusConfig = getStatusConfig(request.status);
                                const urgencyConfig = getUrgencyConfig(request.urgency);

                                return (
                                    <div key={request.id} className="p-6 hover:bg-gray-50 transition-colors">
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h3 className="text-lg font-semibold text-gray-800">
                                                        申請 #{request.id}
                                                    </h3>
                                                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusConfig.color} flex items-center gap-1`}>
                                                        {statusConfig.icon}
                                                        {statusConfig.label}
                                                    </span>
                                                    <span className={`text-sm ${urgencyConfig.color}`}>
                                                        緊急程度: {urgencyConfig.label}
                                                    </span>
                                                </div>
                                                <p className="text-2xl font-bold text-blue-600 mb-3">
                                                    需求人數: {request.driverCount} 人
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-2 text-sm text-gray-600">
                                            <p><strong>申請理由：</strong>{request.reason}</p>
                                            {request.requirements && (
                                                <p><strong>特殊需求：</strong>{request.requirements}</p>
                                            )}
                                            <p><strong>申請時間：</strong>{request.createdAt}</p>
                                            
                                            {request.status === 'approved' && (
                                                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                                                    <p className="text-green-700">
                                                        <strong>✓ 批准時間：</strong>{request.approvedAt}
                                                    </p>
                                                    <p className="text-green-700">
                                                        <strong>批准人：</strong>{request.approvedBy}
                                                    </p>
                                                </div>
                                            )}
                                            
                                            {request.status === 'rejected' && (
                                                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                                                    <p className="text-red-700">
                                                        <strong>✗ 拒絕原因：</strong>{request.rejectedReason}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* 新增申請 Modal */}
            {showRequestForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowRequestForm(false)} />
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                            <h2 className="text-xl font-bold text-white">提交司機需求申請</h2>
                            <button 
                                onClick={() => setShowRequestForm(false)} 
                                className="text-white/80 hover:text-white transition-colors"
                            >
                                <XCircle size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            {/* 現況數據摘要 */}
                            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                <h3 className="text-sm font-semibold text-gray-700 mb-3">📊 本組現況數據</h3>
                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    <div>
                                        <p className="text-gray-500">總司機數</p>
                                        <p className="font-bold text-blue-600">{currentStats.totalDrivers} 人</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500">總乘客人數</p>
                                        <p className="font-bold text-green-600">{currentStats.totalPassengers} / {currentStats.passengerLimit}</p>
                                    </div>
                                    <div className="col-span-2">
                                        <p className="text-gray-500">負責區域</p>
                                        <p className="font-semibold text-purple-600">{currentStats.serviceArea}</p>
                                    </div>
                                </div>
                            </div>

                            {/* 需求人數 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    需求司機人數 *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    max="10"
                                    required
                                    value={formData.driverCount}
                                    onChange={(e) => setFormData({...formData, driverCount: parseInt(e.target.value)})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-2xl font-bold text-blue-600"
                                />
                                <p className="text-xs text-gray-500 mt-1">建議一次申請不超過 10 人</p>
                            </div>

                            {/* 拆分方式 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    拆分方式 *
                                </label>
                                <select
                                    required
                                    value={formData.splitMethod}
                                    onChange={(e) => setFormData({...formData, splitMethod: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                >
                                    <option value="new_team">成立新組別</option>
                                    <option value="expand_current">擴充現有組別</option>
                                    <option value="merge_teams">合併現有組別</option>
                                </select>
                                <p className="text-xs text-gray-500 mt-1">
                                    {formData.splitMethod === 'new_team' && '將新司機獨立成立新的組別'}
                                    {formData.splitMethod === 'expand_current' && '將新司機加入目前的組別'}
                                    {formData.splitMethod === 'merge_teams' && '與其他組別合併重新分配'}
                                </p>
                            </div>

                            {/* 緊急程度 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    緊急程度 *
                                </label>
                                <select
                                    required
                                    value={formData.urgency}
                                    onChange={(e) => setFormData({...formData, urgency: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                >
                                    <option value="low">低 - 可以慢慢處理</option>
                                    <option value="normal">普通 - 一般需求</option>
                                    <option value="high">高 - 較為緊急</option>
                                    <option value="urgent">緊急 - 急需人力</option>
                                </select>
                            </div>

                            {/* 預計到職日期 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    期望到職日期
                                </label>
                                <input
                                    type="date"
                                    value={formData.expectedStartDate}
                                    onChange={(e) => setFormData({...formData, expectedStartDate: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                />
                            </div>

                            {/* 申請理由 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    申請理由 *
                                </label>
                                <textarea
                                    required
                                    value={formData.reason}
                                    onChange={(e) => setFormData({...formData, reason: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                                    rows="4"
                                    placeholder="請詳細說明需要增加司機的原因，例如：業務量增加、人員異動、擴大服務範圍等"
                                />
                            </div>

                            {/* 特殊需求 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    特殊需求或條件
                                </label>
                                <textarea
                                    value={formData.requirements}
                                    onChange={(e) => setFormData({...formData, requirements: e.target.value})}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                                    rows="3"
                                    placeholder="例如：需要特定證照、語言能力、工作時段等"
                                />
                            </div>

                            {/* 提示資訊 */}
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                                <div className="flex items-start gap-2 text-blue-800 text-sm">
                                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                                    <div>
                                        <p className="font-semibold mb-1">申請注意事項：</p>
                                        <ul className="list-disc list-inside space-y-1 text-xs">
                                            <li>申請送出後，將由管理員審核</li>
                                            <li>審核時間約 1-3 個工作天</li>
                                            <li>批准後將開始招募流程</li>
                                            <li>請確保申請理由充分且合理</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* 提交按鈕 */}
                            <button
                                type="submit"
                                className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                            >
                                <Send size={20} />
                                送出申請
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DriverRequest;

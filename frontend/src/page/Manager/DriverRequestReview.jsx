import React, { useState, useEffect } from 'react';
import { UserPlus, CheckCircle, XCircle, Clock, AlertCircle, Loader2, Users, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DriverRequestReview = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [requests, setRequests] = useState([]);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [reviewAction, setReviewAction] = useState(null); // 'approve' or 'reject'
    const [reviewNote, setReviewNote] = useState('');

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            setLoading(true);
            // TODO: 替換為實際 API
            // const response = await axios.get('/api/manager/driver-requests');
            // setRequests(response.data);
            
            // 模擬數據
            setTimeout(() => {
                setRequests([
                    {
                        id: 1,
                        leaderName: '組長 王大明',
                        teamId: 'A01',
                        teamName: '第一組',
                        driverCount: 2,
                        splitMethod: 'expand_current',
                        splitMethodName: '擴充現有組別',
                        reason: '業務量增加，需要額外人力支援',
                        urgency: 'high',
                        status: 'pending',
                        createdAt: '2026-01-20 10:30',
                        // 現況數據
                        currentStats: {
                            totalDrivers: 8,
                            totalPassengers: 45,
                            passengerLimit: 50,
                            utilizationRate: 90,
                            serviceArea: '台北市中正區、大安區、信義區'
                        }
                    },
                    {
                        id: 2,
                        leaderName: '組長 李小華',
                        teamId: 'B03',
                        teamName: '第三組',
                        driverCount: 3,
                        splitMethod: 'new_team',
                        splitMethodName: '成立新組別',
                        reason: '擴大服務範圍至新北市板橋區、中和區',
                        urgency: 'urgent',
                        status: 'pending',
                        createdAt: '2026-01-19 14:20',
                        currentStats: {
                            totalDrivers: 10,
                            totalPassengers: 48,
                            passengerLimit: 50,
                            utilizationRate: 96,
                            serviceArea: '新北市新店區、永和區'
                        }
                    },
                    {
                        id: 3,
                        leaderName: '組長 張志明',
                        teamId: 'C02',
                        teamName: '第二組',
                        driverCount: 1,
                        splitMethod: 'expand_current',
                        splitMethodName: '擴充現有組別',
                        reason: '司機 #105 即將退休，需要替補人員',
                        urgency: 'normal',
                        status: 'approved',
                        createdAt: '2026-01-15 09:15',
                        approvedAt: '2026-01-18 11:30',
                        approvedBy: user?.name || '管理員',
                        currentStats: {
                            totalDrivers: 6,
                            totalPassengers: 28,
                            passengerLimit: 50,
                            utilizationRate: 56,
                            serviceArea: '台北市松山區、內湖區'
                        }
                    }
                ]);
                setLoading(false);
            }, 800);
        } catch (error) {
            console.error('載入申請記錄失敗:', error);
            setLoading(false);
        }
    };

    const handleReviewClick = (request, action) => {
        setSelectedRequest(request);
        setReviewAction(action);
        setShowReviewModal(true);
    };

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        try {
            // TODO: 替換為實際 API
            // await axios.post('/api/manager/driver-requests/review', {
            //     requestId: selectedRequest.id,
            //     action: reviewAction,
            //     note: reviewNote
            // });
            
            console.log('審核結果:', {
                requestId: selectedRequest.id,
                action: reviewAction,
                note: reviewNote
            });
            
            alert(reviewAction === 'approve' ? '已批准申請' : '已拒絕申請');
            setShowReviewModal(false);
            setReviewNote('');
            setSelectedRequest(null);
            fetchRequests();
        } catch (error) {
            console.error('審核失敗:', error);
            alert('審核失敗，請稍後再試');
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

    const pendingRequests = requests.filter(r => r.status === 'pending');
    const processedRequests = requests.filter(r => r.status !== 'pending');

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <UserPlus className="text-blue-600" size={32} />
                        司機申請審核
                    </h1>
                    <p className="text-gray-500 mt-1">審核組長提出的司機人力需求申請</p>
                </div>

                {/* 統計卡片 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-white rounded-xl shadow-lg p-5 border border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500 mb-1">待審核申請</p>
                                <p className="text-3xl font-bold text-amber-600">{pendingRequests.length}</p>
                            </div>
                            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                                <Clock className="text-amber-600" size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-lg p-5 border border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500 mb-1">已處理申請</p>
                                <p className="text-3xl font-bold text-blue-600">{processedRequests.length}</p>
                            </div>
                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                <CheckCircle className="text-blue-600" size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-lg p-5 border border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500 mb-1">總需求人數</p>
                                <p className="text-3xl font-bold text-green-600">
                                    {pendingRequests.reduce((sum, r) => sum + r.driverCount, 0)}
                                </p>
                            </div>
                            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                                <Users className="text-green-600" size={24} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 待審核申請 */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden mb-6">
                    <div className="bg-amber-50 px-6 py-4 border-b border-amber-200">
                        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                            <Clock className="text-amber-600" size={20} />
                            待審核申請
                        </h2>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="animate-spin text-blue-600" size={40} />
                        </div>
                    ) : pendingRequests.length === 0 ? (
                        <div className="p-12 text-center text-gray-400">
                            <CheckCircle className="mx-auto mb-3 text-gray-300" size={48} />
                            <p>目前沒有待審核的申請</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {pendingRequests.map((request) => {
                                const urgencyConfig = getUrgencyConfig(request.urgency);
                                const stats = request.currentStats;
                                const isOverloaded = stats.utilizationRate > 80;

                                return (
                                    <div key={request.id} className="p-6 hover:bg-gray-50 transition-colors">
                                        {/* 頂部資訊 */}
                                        <div className="flex items-start justify-between mb-4">
                                            <div>
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h3 className="text-lg font-semibold text-gray-800">
                                                        {request.teamName} - {request.leaderName}
                                                    </h3>
                                                    <span className={`text-sm ${urgencyConfig.color}`}>
                                                        緊急程度: {urgencyConfig.label}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-500">申請時間: {request.createdAt}</p>
                                            </div>
                                        </div>

                                        {/* 申請內容 */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                                                <h4 className="text-sm font-semibold text-blue-800 mb-2">📋 申請內容</h4>
                                                <div className="space-y-2 text-sm">
                                                    <p className="text-blue-900">
                                                        <strong>需求人數：</strong>
                                                        <span className="text-2xl font-bold ml-2">{request.driverCount} 人</span>
                                                    </p>
                                                    <p className="text-blue-800">
                                                        <strong>拆分方式：</strong>{request.splitMethodName}
                                                    </p>
                                                    <p className="text-blue-800">
                                                        <strong>申請理由：</strong>{request.reason}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                                                <h4 className="text-sm font-semibold text-green-800 mb-2">📊 現況數據</h4>
                                                <div className="space-y-2 text-sm">
                                                    <p className="text-green-800">
                                                        <strong>總司機數：</strong>{stats.totalDrivers} 人
                                                    </p>
                                                    <p className="text-green-800">
                                                        <strong>總乘客數：</strong>
                                                        {stats.totalPassengers} / {stats.passengerLimit}
                                                        <span className={`ml-2 font-bold ${isOverloaded ? 'text-red-600' : 'text-green-600'}`}>
                                                            ({stats.utilizationRate}%)
                                                        </span>
                                                    </p>
                                                    <div className="w-full bg-green-200 rounded-full h-2 mt-2">
                                                        <div 
                                                            className={`h-2 rounded-full transition-all ${isOverloaded ? 'bg-red-500' : 'bg-green-600'}`}
                                                            style={{ width: `${stats.utilizationRate}%` }}
                                                        />
                                                    </div>
                                                    {isOverloaded && (
                                                        <div className="flex items-center gap-1 text-red-600 text-xs mt-2">
                                                            <TrendingUp size={14} />
                                                            <span>⚠️ 接近滿載上限</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* 負責區域 */}
                                        <div className="bg-purple-50 rounded-xl p-4 border border-purple-200 mb-4">
                                            <h4 className="text-sm font-semibold text-purple-800 mb-2">📍 負責區域</h4>
                                            <p className="text-purple-900 font-medium">{stats.serviceArea}</p>
                                        </div>

                                        {/* 操作按鈕 */}
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => handleReviewClick(request, 'approve')}
                                                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition-colors"
                                            >
                                                <CheckCircle size={20} />
                                                批准申請
                                            </button>
                                            <button
                                                onClick={() => handleReviewClick(request, 'reject')}
                                                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors"
                                            >
                                                <XCircle size={20} />
                                                拒絕申請
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* 已處理申請 */}
                {processedRequests.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                            <h2 className="text-lg font-semibold text-gray-800">已處理申請</h2>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {processedRequests.map((request) => {
                                const statusConfig = getStatusConfig(request.status);
                                
                                return (
                                    <div key={request.id} className="p-6 hover:bg-gray-50 transition-colors">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="text-lg font-semibold text-gray-800">
                                                {request.teamName} - {request.leaderName}
                                            </h3>
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusConfig.color} flex items-center gap-1`}>
                                                {statusConfig.icon}
                                                {statusConfig.label}
                                            </span>
                                        </div>
                                        <div className="text-sm text-gray-600">
                                            <p><strong>需求人數：</strong>{request.driverCount} 人</p>
                                            <p><strong>處理時間：</strong>{request.approvedAt}</p>
                                            {request.approvedBy && (
                                                <p><strong>處理人：</strong>{request.approvedBy}</p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* 審核 Modal */}
            {showReviewModal && selectedRequest && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowReviewModal(false)} />
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
                        <div className={`px-6 py-4 flex items-center justify-between rounded-t-2xl ${
                            reviewAction === 'approve' 
                                ? 'bg-gradient-to-r from-green-600 to-green-700' 
                                : 'bg-gradient-to-r from-red-600 to-red-700'
                        }`}>
                            <h2 className="text-xl font-bold text-white">
                                {reviewAction === 'approve' ? '批准申請' : '拒絕申請'}
                            </h2>
                            <button 
                                onClick={() => setShowReviewModal(false)} 
                                className="text-white/80 hover:text-white transition-colors"
                            >
                                <XCircle size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitReview} className="p-6 space-y-4">
                            {/* 申請摘要 */}
                            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                <h3 className="text-sm font-semibold text-gray-700 mb-3">申請摘要</h3>
                                <div className="space-y-2 text-sm text-gray-600">
                                    <p><strong>組別：</strong>{selectedRequest.teamName}</p>
                                    <p><strong>組長：</strong>{selectedRequest.leaderName}</p>
                                    <p><strong>需求人數：</strong>{selectedRequest.driverCount} 人</p>
                                    <p><strong>拆分方式：</strong>{selectedRequest.splitMethodName}</p>
                                </div>
                            </div>

                            {/* 審核備註 */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    {reviewAction === 'approve' ? '批准備註' : '拒絕原因'} *
                                </label>
                                <textarea
                                    required
                                    value={reviewNote}
                                    onChange={(e) => setReviewNote(e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                                    rows="4"
                                    placeholder={reviewAction === 'approve' 
                                        ? '請說明批准原因或注意事項' 
                                        : '請說明拒絕原因，並提供改進建議'}
                                />
                            </div>

                            {/* 提交按鈕 */}
                            <button
                                type="submit"
                                className={`w-full py-3 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 ${
                                    reviewAction === 'approve'
                                        ? 'bg-green-600 hover:bg-green-700'
                                        : 'bg-red-600 hover:bg-red-700'
                                }`}
                            >
                                {reviewAction === 'approve' ? (
                                    <>
                                        <CheckCircle size={20} />
                                        確認批准
                                    </>
                                ) : (
                                    <>
                                        <XCircle size={20} />
                                        確認拒絕
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DriverRequestReview;

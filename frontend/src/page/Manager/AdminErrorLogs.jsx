import React, { useState, useEffect } from 'react';
import axios from 'axios';
import AdminLayout from '../../component/AdminLayout';
import { AlertTriangle, Clock, MapPin, User, ChevronRight, Search, RefreshCw } from 'lucide-react';

const AdminErrorLogs = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get('http://localhost:8000/api/admin/error-logs/', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setLogs(res.data);
        } catch (err) {
            console.error('Failed to fetch error logs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const filteredLogs = logs.filter(log => 
        log.chinese_description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.error_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.path?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AdminLayout title="系統錯誤日誌">
            <div className="space-y-6">
                {/* 操作列 */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="搜尋錯誤描述、類型或路徑..."
                            className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button 
                        onClick={fetchLogs}
                        className="flex items-center gap-2 bg-orange-50 text-orange-600 px-4 py-2 rounded-lg font-bold hover:bg-orange-100 transition"
                    >
                        <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                        重新整理
                    </button>
                </div>

                {/* 錯誤列表 */}
                <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 border-b">
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">發生時間</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">錯誤類型</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">中文描述</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">路徑</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">用戶</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400">載入中...</td>
                                    </tr>
                                ) : filteredLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400">目前無任何錯誤紀錄</td>
                                    </tr>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <tr key={log.error_id} className="hover:bg-gray-50 transition group">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <Clock size={14} className="text-gray-400" />
                                                    {new Date(log.created_at).toLocaleString('zh-TW')}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-100 uppercase tracking-wider">
                                                    {log.error_type}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-gray-800">{log.chinese_description}</span>
                                                    <span className="text-xs text-gray-400 mt-0.5 font-mono truncate max-w-xs" title={log.error_message}>
                                                        {log.error_message}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono bg-slate-50 px-2 py-1 rounded">
                                                    <MapPin size={12} />
                                                    {log.path || 'N/A'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <User size={14} className="text-gray-400" />
                                                    {log.user || '匿名客'}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                
                <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 flex gap-3">
                    <AlertTriangle className="text-orange-600 shrink-0" size={20} />
                    <div className="text-sm text-orange-800">
                        <p className="font-bold mb-1">提示：</p>
                        <ul className="list-disc list-inside space-y-0.5 opacity-90">
                            <li>此頁面僅顯示後端抓取到的例外錯誤。</li>
                            <li>中文描述是基於內建的錯誤映射表產生的。</li>
                            <li>若看到大量的「未知的系統錯誤」，請檢查是否有新的例外類型需要更新映射表。</li>
                        </ul>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
};

export default AdminErrorLogs;

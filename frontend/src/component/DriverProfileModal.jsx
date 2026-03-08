import React, { useState, useEffect } from 'react';
import { User, X, Save, Car, FileText, AlertCircle } from 'lucide-react';
import axios from 'axios';

const DriverProfileModal = ({ isOpen, onClose, driverId }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [formData, setFormData] = useState({
        driver_name: '',
        plate_number: '',
        has_stair_climber: false,
        notes: '',
    });

    const [readonlyData, setReadonlyData] = useState({
        team_id: null,
        team_name: '',
        is_team_leader: false,
        phone_number: '',
    });

    useEffect(() => {
        if (isOpen && driverId) {
            fetchProfile();
        }
    }, [isOpen, driverId]);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError('');
            const res = await axios.get(`http://127.0.0.1:8000/api/drivers/${driverId}/profile/`);
            const data = res.data;

            setFormData({
                driver_name: data.driver_name || '',
                plate_number: data.plate_number || '',
                has_stair_climber: data.has_stair_climber || false,
                notes: data.notes || '',
            });

            setReadonlyData({
                team_id: data.team_id,
                team_name: data.team_name || '未分配',
                is_team_leader: data.is_team_leader || false,
                phone_number: data.phone_number || '',
            });
        } catch (err) {
            console.error('載入個資失敗:', err);
            setError('載入個人資料失敗');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setError('');
            setSuccess('');

            await axios.put(`http://127.0.0.1:8000/api/drivers/${driverId}/profile/`, formData);

            setSuccess('個人資料已更新');
            setTimeout(() => {
                onClose();
                setSuccess('');
            }, 1500);
        } catch (err) {
            console.error('更新失敗:', err);
            setError('更新失敗，請稍後再試');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <User size={24} />
                        個人資料
                    </h2>
                    <button onClick={onClose} className="text-white/80 hover:text-white">
                        <X size={24} />
                    </button>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="p-6 space-y-4">
                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-red-700 text-sm">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-2 text-green-700 text-sm">
                                <AlertCircle size={16} />
                                {success}
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">姓名</label>
                            <input
                                type="text"
                                value={formData.driver_name}
                                onChange={(e) => setFormData({ ...formData, driver_name: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                placeholder="請輸入姓名"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">電話</label>
                            <input
                                type="text"
                                value={readonlyData.phone_number}
                                disabled
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">車牌號碼</label>
                            <input
                                type="text"
                                value={formData.plate_number}
                                onChange={(e) => setFormData({ ...formData, plate_number: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                placeholder="例如：ABC-1234"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">所屬小組</label>
                            <input
                                type="text"
                                value={readonlyData.is_team_leader ? `${readonlyData.team_name} (組長)` : readonlyData.team_name}
                                disabled
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="hasStairClimber"
                                checked={formData.has_stair_climber}
                                onChange={(e) => setFormData({ ...formData, has_stair_climber: e.target.checked })}
                                className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <label htmlFor="hasStairClimber" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                                <Car size={16} />
                                擁有爬梯機
                            </label>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">備註</label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                                rows="3"
                                placeholder="特殊需求或注意事項"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {saving ? (
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                            ) : (
                                <>
                                    <Save size={20} />
                                    儲存變更
                                </>
                            )}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default DriverProfileModal;

import React, { useEffect, useState } from 'react';
import { AlertCircle, Car, IdCard, Save, User, X } from 'lucide-react';
import axios from 'axios';

const emptyFormData = {
    driver_name: '',
    phone_number: '',
    plate_number: '',
    has_stair_climber: false,
    notes: '',
};

const emptyReadonlyData = {
    id_number: '',
    gender: '',
    team_id: '',
    team_name: '',
    is_team_leader: false,
    license_photo_url: '',
    vehicle_registration_url: '',
    id_card_photo_url: '',
};

const displayText = (value, fallback = '未填寫') => {
    if (value === null || value === undefined || value === '') {
        return fallback;
    }
    return String(value);
};

const ReadonlyField = ({ label, value }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
            type="text"
            value={displayText(value)}
            disabled
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
        />
    </div>
);

const LinkField = ({ label, value }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        {value ? (
            <a
                href={value}
                target="_blank"
                rel="noreferrer"
                className="block w-full px-4 py-3 border border-blue-200 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 break-all transition-colors"
            >
                {value}
            </a>
        ) : (
            <input
                type="text"
                value="未上傳"
                disabled
                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
            />
        )}
    </div>
);

const DriverProfileModal = ({ isOpen, onClose, driverId }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [formData, setFormData] = useState(emptyFormData);
    const [readonlyData, setReadonlyData] = useState(emptyReadonlyData);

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
                phone_number: data.phone_number || '',
                plate_number: data.plate_number || '',
                has_stair_climber: Boolean(data.has_stair_climber),
                notes: data.notes || '',
            });

            setReadonlyData({
                id_number: data.id_number || '',
                gender: data.gender || '',
                team_id: data.team_id || '',
                team_name: data.team_name || '未分配',
                is_team_leader: Boolean(data.is_team_leader),
                license_photo_url: data.license_photo_url || '',
                vehicle_registration_url: data.vehicle_registration_url || '',
                id_card_photo_url: data.id_card_photo_url || '',
            });
        } catch (err) {
            console.error('載入司機資料失敗:', err);
            setError('載入司機資料失敗');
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

            setSuccess('司機資料已更新');
            setTimeout(() => {
                onClose();
                setSuccess('');
            }, 1500);
        } catch (err) {
            console.error('更新司機資料失敗:', err);
            setError(err.response?.data?.error || '更新司機資料失敗，請稍後再試');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
            <div className="relative z-[201] bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <User size={24} />
                        司機資料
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
                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">司機姓名</label>
                                <input
                                    type="text"
                                    value={formData.driver_name}
                                    onChange={(e) => setFormData({ ...formData, driver_name: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="請輸入司機姓名"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">電話號碼</label>
                                <input
                                    type="text"
                                    value={formData.phone_number}
                                    onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="請輸入電話號碼"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <ReadonlyField label="身分證字號" value={readonlyData.id_number} />
                            <ReadonlyField label="性別" value={readonlyData.gender} />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">車牌號碼</label>
                                <input
                                    type="text"
                                    value={formData.plate_number}
                                    onChange={(e) => setFormData({ ...formData, plate_number: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="例如 ABC-1234"
                                />
                            </div>
                            <ReadonlyField
                                label="隊伍資訊"
                                value={
                                    readonlyData.team_id
                                        ? `${readonlyData.team_name} (Team ID: ${readonlyData.team_id})`
                                        : '未分配'
                                }
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <ReadonlyField
                                label="是否為組長"
                                value={readonlyData.is_team_leader ? '是' : '否'}
                            />
                            <div className="flex items-center rounded-xl border border-gray-200 px-4 py-3">
                                <input
                                    type="checkbox"
                                    id="hasStairClimber"
                                    checked={formData.has_stair_climber}
                                    onChange={(e) => setFormData({ ...formData, has_stair_climber: e.target.checked })}
                                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <label htmlFor="hasStairClimber" className="ml-3 text-sm font-medium text-gray-700 flex items-center gap-2">
                                    <Car size={16} />
                                    有爬梯機
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">備註</label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                                rows="4"
                                placeholder="可填寫其他補充說明"
                            />
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                <IdCard size={16} />
                                證件與附件
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                <LinkField label="駕照照片" value={readonlyData.license_photo_url} />
                                <LinkField label="行照照片" value={readonlyData.vehicle_registration_url} />
                                <LinkField label="身分證照片" value={readonlyData.id_card_photo_url} />
                            </div>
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

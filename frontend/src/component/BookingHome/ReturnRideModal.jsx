import React, { useState, useEffect } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { Car, MapPin, Star, Loader2 } from "lucide-react";
import LocationPicker from "../../component/LocationPicker";
import CommonLocationModal from "./CommonLocationModal";

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const ReturnRideModal = ({ isOpen, onClose, returnTripTarget, user, navigate, frequentLocations }) => {
    const [returnPickup, setReturnPickup] = useState("");
    const [returnDropoff, setReturnDropoff] = useState("");
    const [returnPickupCoords, setReturnPickupCoords] = useState(null);
    const [returnDropoffCoords, setReturnDropoffCoords] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // Map Picker State
    const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);
    const [mapPickerTarget, setMapPickerTarget] = useState('pickup');

    // Frequent Location Modal State
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [locationTarget, setLocationTarget] = useState('pickup');

    // 當 Modal 打開時，初始化地址與座標 (繼承去程)
    useEffect(() => {
        if (isOpen && returnTripTarget) {
            setReturnPickup(returnTripTarget.dropoff_address || "");
            setReturnDropoff(returnTripTarget.pickup_address || "");
            
            if (returnTripTarget.dropoff_lat != null && returnTripTarget.dropoff_lng != null) {
                setReturnPickupCoords({ lat: returnTripTarget.dropoff_lat, lng: returnTripTarget.dropoff_lng });
            }
            if (returnTripTarget.pickup_lat != null && returnTripTarget.pickup_lng != null) {
                setReturnDropoffCoords({ lat: returnTripTarget.pickup_lat, lng: returnTripTarget.pickup_lng });
            }
        }
    }, [isOpen, returnTripTarget]);

    if (!isOpen) return null;

    const handleConfirm = async () => {
        setIsSubmitting(true);
        try {
            const passengerId = typeof returnTripTarget.passenger === 'object'
                ? returnTripTarget.passenger.passenger_id
                : (returnTripTarget.passenger || user?.user_id);

            const payload = {
                passenger: passengerId,
                pickup_address: returnPickup,
                dropoff_address: returnDropoff,
                pickup_lat: returnPickupCoords?.lat || null,
                pickup_lng: returnPickupCoords?.lng || null,
                dropoff_lat: returnDropoffCoords?.lat || null,
                dropoff_lng: returnDropoffCoords?.lng || null,
                ride_date: dayjs().toISOString(),
                ride_purpose: (returnTripTarget.ride_purpose === 'medical' || returnTripTarget.ride_purpose === '醫療') ? 'medical' : 'non_medical',
                is_subsidized: returnTripTarget.is_subsidized || false,
                companion: returnTripTarget.companion,
                companions: returnTripTarget.rawData?.companions || returnTripTarget.companions || [],
                status: 'pending',
                ride_type: 'return',
                driver: null
            };

            const res = await axios.post(`${API_BASE_URL}/reservations/`, payload);
            const newRideId = res.data.ride_id;
            
            onClose();
            navigate('/booking/pending', { 
                state: { 
                    rideId: newRideId, 
                    form: { 
                        ...payload, 
                        passenger_name: returnTripTarget.passenger_name || returnTripTarget.passenger?.passenger_name || user?.passenger_name || user?.name || user?.user_name || "我的行程",
                        pickup_location: returnPickup,
                        dropoff_location: returnDropoff,
                        pickup_date: payload.ride_date,
                        pickup_time: payload.ride_date,
                        special_needs: (returnTripTarget.need_stair || returnTripTarget.rawData?.need_stair) ? ["需要爬梯機"] : [],
                        need_stair: returnTripTarget.need_stair || returnTripTarget.rawData?.need_stair || false,
                        purpose: payload.ride_purpose
                    } 
                } 
            });
        } catch (error) {
            console.error("Failed to call return ride:", error);
            alert("通知司機失敗，請檢查網路連線後再試。");
        } finally {
            setIsSubmitting(false);
        }
    };

    const openMapPicker = (target) => {
        setMapPickerTarget(target);
        setIsMapPickerOpen(true);
    };

    const handleMapSelect = (loc) => {
        if (mapPickerTarget === 'pickup') {
            setReturnPickup(loc.address);
            setReturnPickupCoords({ lat: loc.lat, lng: loc.lng });
        } else {
            setReturnDropoff(loc.address);
            setReturnDropoffCoords({ lat: loc.lat, lng: loc.lng });
        }
        setIsMapPickerOpen(false);
    };

    const openLocationModal = (target) => {
        setLocationTarget(target);
        setShowLocationModal(true);
    };

    const handleCommonLocationSelect = (loc) => {
        if (locationTarget === 'pickup') {
            setReturnPickup(loc.address);
            if (loc.lat && loc.lng) setReturnPickupCoords({ lat: loc.lat, lng: loc.lng });
        } else {
            setReturnDropoff(loc.address);
            if (loc.lat && loc.lng) setReturnDropoffCoords({ lat: loc.lat, lng: loc.lng });
        }
        setShowLocationModal(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
                        <Car size={20} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">確認回程資訊</h3>
                        <p className="text-sm text-slate-500">確認司機將前往的地點</p>
                    </div>
                </div>

                <div className="space-y-6 mb-8">
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-bold text-slate-700">上車地點 (目前位置)</label>
                            <button
                                type="button"
                                onClick={() => openLocationModal('pickup')}
                                className="text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors px-2 py-0.5 rounded flex items-center gap-1"
                            >
                                <Star size={10} fill="currentColor" /> 常用地點
                            </button>
                        </div>
                        <input
                            type="text"
                            readOnly
                            value={returnPickup}
                            onClick={() => openMapPicker('pickup')}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 hover:bg-white transition-all outline-none cursor-pointer"
                            placeholder="點擊選擇上車地點"
                        />
                        {returnPickupCoords && (
                            <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                                <MapPin size={10} /> 已選取座標：{returnPickupCoords.lat.toFixed(4)}, {returnPickupCoords.lng.toFixed(4)}
                            </p>
                        )}
                    </div>
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-bold text-slate-700">下車地點 (目的地)</label>
                            <button
                                type="button"
                                onClick={() => openLocationModal('dropoff')}
                                className="text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors px-2 py-0.5 rounded flex items-center gap-1"
                            >
                                <Star size={10} fill="currentColor" /> 常用地點
                            </button>
                        </div>
                        <input
                            type="text"
                            readOnly
                            value={returnDropoff}
                            onClick={() => openMapPicker('dropoff')}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 hover:bg-white transition-all outline-none cursor-pointer"
                            placeholder="點擊選擇下車地點"
                        />
                        {returnDropoffCoords && (
                            <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                                <MapPin size={10} /> 已選取座標：{returnDropoffCoords.lat.toFixed(4)}, {returnDropoffCoords.lng.toFixed(4)}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 px-4 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                    >
                        取消
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={isSubmitting}
                        className="flex-1 py-3 px-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex justify-center items-center"
                    >
                        {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : "確認並通知司機"}
                    </button>
                </div>
            </div>

            {/* Sub-Modals */}
            {isMapPickerOpen && (
                <LocationPicker
                    onSelect={handleMapSelect}
                    onClose={() => setIsMapPickerOpen(false)}
                    initialLocation={mapPickerTarget === 'pickup' ? returnPickupCoords : returnDropoffCoords}
                    initialAddress={mapPickerTarget === 'pickup' ? returnPickup : returnDropoff}
                />
            )}
            <CommonLocationModal
                isOpen={showLocationModal}
                onClose={() => setShowLocationModal(false)}
                onSelect={handleCommonLocationSelect}
                frequentLocations={frequentLocations}
            />
        </div>
    );
};

export default ReturnRideModal;

import React from "react";
import axios from "axios";
import PassengerModal from "../../component/PassengerModal";
import { useAuth } from "../../context/AuthContext";

export default function AddPassengerForm({ onClose, onSuccess, driverId }) {
    const { user } = useAuth();
    const activeDriverId = driverId || user?.driver_id || null;

    const handleSave = async (formData) => {
        try {
            await axios.post("/passengers/", {
                passenger_name: formData.name,
                id_number: formData.id_card || "",
                passenger_phone: formData.phone,
                notes: formData.notes || "",
                is_ltc_eligible: formData.is_longterm,
                ltc_subsidy_type: formData.social_status || "none",
                care_level: formData.care_level || "",
                home_address: formData.address || "",
                home_lat: formData.lat,
                home_lng: formData.lng,
                need_stair: formData.need_stair,
                preferred_driver: formData.preferred_driver_id || activeDriverId,
            });
            onSuccess?.();
            onClose?.();
        } catch (err) {
            console.error("Save passenger failed:", err);
            alert(err.response?.data?.message || err.response?.data?.detail || "新增乘客失敗");
        }
    };

    return (
        <PassengerModal
            isOpen
            onClose={onClose}
            onSave={handleSave}
            contactInfo={{
                name: user?.user_name || user?.driver_name || "",
                phone: user?.phone_number || "",
            }}
            title="新增乘客"
        />
    );
}

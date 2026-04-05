import React from "react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import BookingFlow from "../../component/BookingForm/BookingFlow";

const formatSelectedDate = (selectedDate, currentDate) => {
    if (!selectedDate || !currentDate) return "";
    return `${currentDate.getFullYear()}-${String(
        currentDate.getMonth() + 1,
    ).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`;
};

export default function AddSchedule({
    selectedDate,
    currentDate,
    driverId,
    onClose,
    onSuccess,
}) {
    const { user } = useAuth();

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#fdfdff]">
            <BookingFlow
                onClose={onClose}
                registryOptions={{ preferredDriverId: driverId }}
                formOptions={{
                    prefillFromUser: false,
                    prefilledData: {
                        date: formatSelectedDate(selectedDate, currentDate),
                    },
                    onSaveRide: async ({ payload }) => {
                        const assignedAt = new Date().toISOString();
                        const response = await axios.post("/rides/", {
                            ...payload,
                            driver: driverId,
                            team: user?.team_id || null,
                            status: "scheduled",
                            ride_type: "go",
                            assigned_driver_at: assignedAt,
                        });

                        const rideId = response.data?.ride_id || response.data?.id;
                        if (rideId) {
                            try {
                                await axios.post("/ride-assignments/", {
                                    ride: rideId,
                                    driver: driverId,
                                    team: user?.team_id || null,
                                    assignment_type: "self_sourced",
                                    status: "accepted",
                                    responded_at: assignedAt,
                                });
                            } catch (assignmentError) {
                                console.error("Failed to create ride assignment:", assignmentError);
                            }
                        }

                        return rideId;
                    },
                    onSuccess: () => {
                        onSuccess?.();
                        onClose?.();
                    },
                }}
            />
        </div>
    );
}

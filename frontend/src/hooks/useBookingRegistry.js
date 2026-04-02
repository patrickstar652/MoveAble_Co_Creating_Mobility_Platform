import { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const normalizeCompanion = (comp) => {
    let rel = comp.relationship || '';
    let cName = comp.companion_name || comp.name || '';

    if (!cName && rel.includes('（') && rel.includes('）')) {
        const parts = rel.split('（');
        cName = parts[0];
        rel = parts[1].replace('）', '');
    } else if (!cName && rel) {
        cName = rel;
    }

    return {
        id: comp.companion_id || comp.id,
        user_id: comp.user_id || comp.user || null,
        passenger_id: comp.passenger_id || comp.passenger || null,
        name: cName || '未知',
        relationship: rel,
        phone: comp.companion_phone_number || comp.phone || ''
    };
};

export function useBookingRegistry() {
    const { user } = useAuth();
    const currentUserId = user?.user_id || user?.id || null;

    const [availablePassengers, setAvailablePassengers] = useState([]);
    const [profileCompanions, setProfileCompanions] = useState([]);
    const [pastTrips, setPastTrips] = useState([]);
    const [commonLocations, setCommonLocations] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchData = async () => {
        if (!currentUserId) return;
        setIsLoading(true);
        try {
            // Parallel fetch
            const [resPassengers, resByUser, resByPassenger, resRides, resLocs] = await Promise.all([
                axios.get(`/passengers/?user_id=${currentUserId}`).catch(() => ({ data: [] })),
                axios.get(`/companions/?user_id=${currentUserId}`).catch(() => ({ data: [] })),
                user?.passenger_id ? axios.get(`/companions/?passenger_id=${user.passenger_id}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
                axios.get(`/rides/?user_id=${currentUserId}`).catch(() => ({ data: [] })),
                axios.get(`/frequent-locations/?user_id=${currentUserId}`).catch(() => ({ data: [] }))
            ]);

            // 1. Passengers
            const apiPassengers = Array.isArray(resPassengers.data) ? resPassengers.data : [];
            const fallbackPassenger = user?.passenger_id ? [{
                passenger_id: user.passenger_id,
                passenger_name: user.passenger_name || user.user_name || user.name || '本人',
                phone: user.phone_number || '',
                user_id: currentUserId,
            }] : [];
            setAvailablePassengers(apiPassengers.length > 0 ? apiPassengers : fallbackPassenger);

            // 2. Companions
            const mergedCompanions = [...(resByUser.data || []), ...(resByPassenger.data || [])];
            const uniqueCompanions = Array.from(
                new Map(
                    mergedCompanions.filter(Boolean).map((comp) => [String(comp.companion_id || comp.id), comp])
                ).values()
            );
            setProfileCompanions(uniqueCompanions.map(normalizeCompanion));

            // 3. Past Trips
            const completed = (resRides.data || []).filter(r => r.status === 'completed');
            setPastTrips(completed.map(r => ({
                id: r.ride_id,
                purpose: r.ride_purpose === 'medical' ? 'medical' : 'non_medical',
                is_subsidized: r.is_subsidized || false,
                pickup_location: r.pickup_address || '',
                pickup_description: r.pickup_description || '',
                pickup_lat: r.pickup_lat,
                pickup_lng: r.pickup_lng,
                dropoff_location: r.dropoff_address || '',
                dropoff_description: r.dropoff_description || '',
                dropoff_lat: r.dropoff_lat,
                dropoff_lng: r.dropoff_lng,
                special_needs: r.need_stair ? ["需要爬梯機"] : [],
                note: r.note || '',
                companions: [], // Typically not pre-filled 1:1 for new ride logic
                date: r.ride_date ? r.ride_date.split('T')[0] : '',
            })));

            // 4. Common Locations
            const mappedLocs = (resLocs.data || []).map(loc => {
                // 優化類別判斷：優先看資料庫存的名稱
                let category = '其他';
                if (loc.name === '住家') category = '住家';
                else if (loc.name === '醫院診所' || loc.name.includes('醫院') || loc.name.includes('診所')) category = '醫院診所';
                
                return {
                    id: loc.location_id,
                    name: loc.name, // 必須保留給 CommonLocationModal
                    label: loc.name,
                    address: loc.address,
                    lat: loc.lat,
                    lng: loc.lng,
                    description: loc.detail || '',
                    type: category
                };
            });
            setCommonLocations(mappedLocs);

        } catch (err) {
            console.error('[ERROR] useBookingRegistry fetch failed:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [currentUserId, user]);

    return {
        availablePassengers,
        profileCompanions,
        pastTrips,
        commonLocations,
        isLoading,
        refreshRegistry: fetchData,
        setAvailablePassengers,
        setProfileCompanions,
        setCommonLocations
    };
}

import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const normalizeCompanion = (comp) => {
    let rel = comp.relationship || "";
    let cName = comp.companion_name || comp.name || "";

    if (!cName && rel) {
        cName = rel;
    }

    return {
        id: comp.companion_id || comp.id,
        user_id: comp.user_id || comp.user || null,
        passenger_id: comp.passenger_id || comp.passenger || null,
        name: cName || "?芰",
        relationship: rel,
        phone: comp.companion_phone_number || comp.phone || "",
    };
};

export function useBookingRegistry(options = {}) {
    const { user } = useAuth();
    const currentUserId = user?.user_id || user?.id || null;
    const {
        ownerUserId = currentUserId,
        selectedPassengerId = user?.passenger_id || null,
        preferredDriverId = null,
    } = options;

    const [availablePassengers, setAvailablePassengers] = useState([]);
    const [profileCompanions, setProfileCompanions] = useState([]);
    const [pastTrips, setPastTrips] = useState([]);
    const [commonLocations, setCommonLocations] = useState([]);
    const [frequentRoutes, setFrequentRoutes] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const passengersUrl = preferredDriverId
                ? `/passengers/?preferred_driver_id=${preferredDriverId}`
                : ownerUserId
                    ? `/passengers/?user_id=${ownerUserId}`
                    : null;
            const companionsUrl = selectedPassengerId
                ? `/companions/?passenger_id=${selectedPassengerId}`
                : ownerUserId
                    ? `/companions/?user_id=${ownerUserId}`
                    : null;
            const ridesUrl = selectedPassengerId
                ? `/rides/?passenger_id=${selectedPassengerId}`
                : ownerUserId
                    ? `/rides/?user_id=${ownerUserId}`
                    : null;
            const locationsUrl = selectedPassengerId
                ? `/frequent-locations/?passenger_id=${selectedPassengerId}`
                : ownerUserId
                    ? `/frequent-locations/?user_id=${ownerUserId}`
                    : null;
            const routesUrl = selectedPassengerId
                ? `/frequent-routes/?passenger_id=${selectedPassengerId}`
                : ownerUserId
                    ? `/frequent-routes/?user_id=${ownerUserId}`
                    : null;

            const [resPassengers, resCompanions, resRides, resLocs, resRoutes] = await Promise.all([
                passengersUrl
                    ? axios.get(passengersUrl).catch(() => ({ data: [] }))
                    : Promise.resolve({ data: [] }),
                companionsUrl
                    ? axios.get(companionsUrl).catch(() => ({ data: [] }))
                    : Promise.resolve({ data: [] }),
                ridesUrl
                    ? axios.get(ridesUrl).catch(() => ({ data: [] }))
                    : Promise.resolve({ data: [] }),
                locationsUrl
                    ? axios.get(locationsUrl).catch(() => ({ data: [] }))
                    : Promise.resolve({ data: [] }),
                routesUrl
                    ? axios.get(routesUrl).catch(() => ({ data: [] }))
                    : Promise.resolve({ data: [] }),
            ]);

            const apiPassengers = Array.isArray(resPassengers.data) ? resPassengers.data : [];
            const fallbackPassenger = !preferredDriverId && user?.passenger_id ? [{
                passenger_id: user.passenger_id,
                passenger_name: user.passenger_name || user.user_name || user.name || "?砌犖",
                phone: user.phone_number || "",
                user_id: currentUserId,
            }] : [];
            setAvailablePassengers(apiPassengers.length > 0 ? apiPassengers : fallbackPassenger);

            const uniqueCompanions = Array.from(
                new Map(
                    (resCompanions.data || [])
                        .filter(Boolean)
                        .map((comp) => [String(comp.companion_id || comp.id), comp]),
                ).values(),
            );
            setProfileCompanions(uniqueCompanions.map(normalizeCompanion));

            const rideSource = Array.isArray(resRides.data)
                ? resRides.data
                : resRides.data?.results || [];
            const completed = rideSource.filter((ride) => ride.status === "completed");
            setPastTrips(completed.map((ride) => ({
                id: ride.ride_id,
                purpose: ride.ride_purpose === "medical" ? "medical" : "non_medical",
                is_subsidized: ride.is_subsidized || false,
                pickup_location: ride.pickup_address || "",
                pickup_description: ride.pickup_description || "",
                pickup_lat: ride.pickup_lat,
                pickup_lng: ride.pickup_lng,
                dropoff_location: ride.dropoff_address || "",
                dropoff_description: ride.dropoff_description || "",
                dropoff_lat: ride.dropoff_lat,
                dropoff_lng: ride.dropoff_lng,
                special_needs: ride.need_stair ? ["需要爬梯機"] : [],
                note: ride.note || "",
                companions: [],
                date: ride.ride_date ? ride.ride_date.split("T")[0] : "",
            })));

            const mappedLocations = (resLocs.data || []).map((loc) => {
                let category = "?嗡?";
                if (loc.name === "雿振") category = "雿振";
                else if (
                    loc.name === "?恍閮箸?"
                    || loc.name.includes("?恍")
                    || loc.name.includes("閮箸?")
                ) {
                    category = "?恍閮箸?";
                }

                return {
                    id: loc.location_id,
                    name: loc.name,
                    label: loc.name,
                    address: loc.address,
                    lat: loc.lat,
                    lng: loc.lng,
                    description: loc.detail || "",
                    type: category,
                };
            });
            setCommonLocations(mappedLocations);

            const apiRoutes = Array.isArray(resRoutes.data) ? resRoutes.data : [];
            setFrequentRoutes(apiRoutes.map((route) => ({
                id: route.route_id,
                passenger: route.passenger,
                pickup_location: route.pickup_address || "",
                pickup_description: route.pickup_description || "",
                pickup_lat: route.pickup_lat,
                pickup_lng: route.pickup_lng,
                dropoff_location: route.dropoff_address || "",
                dropoff_description: route.dropoff_description || "",
                dropoff_lat: route.dropoff_lat,
                dropoff_lng: route.dropoff_lng,
                pickup_name: route.pickup_name || "",
                dropoff_name: route.dropoff_name || "",
                date: route.created_at ? route.created_at.split("T")[0] : "",
            })));
        } catch (err) {
            console.error("[ERROR] useBookingRegistry fetch failed:", err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [currentUserId, ownerUserId, preferredDriverId, selectedPassengerId, user]);

    return {
        availablePassengers,
        profileCompanions,
        pastTrips,
        commonLocations,
        frequentRoutes,
        isLoading,
        refreshRegistry: fetchData,
        setAvailablePassengers,
        setProfileCompanions,
        setCommonLocations,
        setFrequentRoutes,
    };
}

import React, { useState, useCallback, useRef, useEffect } from "react";
import { GoogleMap, MarkerF, useJsApiLoader, Autocomplete } from "@react-google-maps/api";
import { Mic } from 'lucide-react'; // Using lucide-react as it's already in the project

const DEFAULT_CENTER = { lat: 25.0387087, lng: 121.4314326 }; // 輔大附近位置
const containerStyle = { width: "100%", height: "100%" };
const LIBRARIES = ["places"];

const coordCache = new Map();
const addressCache = new Map();
const REVERSE_INTERVAL = 3000;

const isValidCoords = (coords) => {
    return (
        coords &&
        typeof coords.lat === 'number' &&
        typeof coords.lng === 'number'
    );
};

export default function LocationPicker({
    onLocationSelect,
    onSelect,
    initialLocation = null,
    initialAddress = "",
    onClose,
}) {
    const { isLoaded, loadError } = useJsApiLoader({
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
        language: "zh-TW",
        region: "TW",
        libraries: LIBRARIES,
    });

    const [selectedLocation, setSelectedLocation] = useState(() =>
        isValidCoords(initialLocation) ? initialLocation : DEFAULT_CENTER
    );
    const [selectedAddress, setSelectedAddress] = useState(initialAddress || "");
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [error, setError] = useState("");
    const [isPinVisible, setIsPinVisible] = useState(true);
    const [placeDetails, setPlaceDetails] = useState(null);

    const [isListeningSearch, setIsListeningSearch] = useState(false);

    const mapRef = useRef(null);
    const geocoderRef = useRef(null);
    const placesServiceRef = useRef(null);
    const autocompleteRef = useRef(null);
    const lastReverseTimeRef = useRef(0);
    const searchRecognitionRef = useRef(null);

    const [nearbyPlaces, setNearbyPlaces] = useState([]);

    const reverseGeocode = useCallback(async (coords, useThrottling = true) => {
        const geocoder = geocoderRef.current;
        const lat = coords.lat.toFixed(6);
        const lng = coords.lng.toFixed(6);
        const key = `${lat},${lng}`;

        const cached = coordCache.get(key);
        if (cached) return cached;

        if (!geocoder) {
            return `座標: ${lat}, ${lng} (地址載入中...)`;
        }

        if (useThrottling) {
            const now = Date.now();
            if (now - lastReverseTimeRef.current < REVERSE_INTERVAL) {
                return `座標: ${lat}, ${lng} (地址更新中...)`;
            }
            lastReverseTimeRef.current = now;
        }

        return new Promise((resolve) => {
            geocoder.geocode(
                { location: coords, language: "zh-TW", region: "TW" },
                (results, status) => {
                    if (status === "OK" && results && results.length > 0) {
                        const addr = results[0].formatted_address;
                        coordCache.set(key, addr);
                        resolve(addr);
                    } else {
                        console.warn(`地理編碼失敗: ${status}`);
                        resolve(`座標: ${lat}, ${lng}`);
                    }
                }
            );
        });
    }, []);

    useEffect(() => {
        if (isLoaded && window.google) {
            if (!geocoderRef.current) {
                geocoderRef.current = new window.google.maps.Geocoder();
            }
            if (!selectedAddress && selectedLocation) {
                const getInitialAddr = async () => {
                    const addr = await reverseGeocode(selectedLocation, false);
                    setSelectedAddress(addr);
                };
                getInitialAddr();
            }
        }
    }, [isLoaded, selectedLocation, selectedAddress, reverseGeocode]);

    const searchNearbyPlaces = useCallback((coords) => {
        if (!placesServiceRef.current) return;

        const request = {
            location: coords,
            radius: 200,
            type: ['establishment']
        };

        placesServiceRef.current.nearbySearch(request, (results, status) => {
            if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
                setNearbyPlaces(results.slice(0, 5));
            } else {
                setNearbyPlaces([]);
            }
        });
    }, []);

    const geocodeAddress = useCallback(async (addressRaw) => {
        const geocoder = geocoderRef.current;
        if (!geocoder) throw new Error("Geocoder 尚未就緒");

        const address = addressRaw.trim();
        if (!address) throw new Error("請輸入地址");

        const cached = addressCache.get(address);
        if (cached) return cached;

        return new Promise((resolve, reject) => {
            geocoder.geocode(
                { address, language: "zh-TW", region: "TW" },
                (results, status) => {
                    if (status === "OK" && results && results.length > 0) {
                        const location = results[0].geometry.location;
                        const coords = { lat: location.lat(), lng: location.lng() };
                        const formatted = results[0].formatted_address;
                        const payload = { coords, address: formatted };

                        addressCache.set(address, payload);
                        const key = `${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
                        coordCache.set(key, formatted);
                        resolve(payload);
                    } else {
                        let errorMsg = "無法找到該地址";
                        if (status === "ZERO_RESULTS") errorMsg = "找不到符合的地址";
                        reject(new Error(errorMsg));
                    }
                }
            );
        });
    }, []);

    const fuzzySearchPlace = useCallback(async (query) => {
        if (!placesServiceRef.current) throw new Error("Places Service 尚未就緒");

        return new Promise((resolve, reject) => {
            const request = {
                query: query,
                fields: ['name', 'geometry', 'formatted_address', 'place_id'],
            };

            placesServiceRef.current.findPlaceFromQuery(request, (results, status) => {
                if (status === window.google.maps.places.PlacesServiceStatus.OK && results && results.length > 0) {
                    const place = results[0];
                    const coords = { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() };
                    resolve({
                        coords,
                        address: place.formatted_address || place.name,
                        place_name: place.name,
                        google_place_id: place.place_id
                    });
                } else {
                    reject(new Error("找不到符合的地點"));
                }
            });
        });
    }, []);

    const handleMapClick = useCallback(async (event) => {
        if (!event.latLng) return;
        const coords = { lat: event.latLng.lat(), lng: event.latLng.lng() };
        setSelectedLocation(coords);
        setIsPinVisible(true);
        setSelectedAddress("正在取得地址...");
        const address = await reverseGeocode(coords, true);
        setSelectedAddress(address);
        searchNearbyPlaces(coords);
        setPlaceDetails(null);
    }, [reverseGeocode, searchNearbyPlaces]);

    const handleMarkerDragEnd = useCallback(async (event) => {
        if (!event.latLng) return;
        const coords = { lat: event.latLng.lat(), lng: event.latLng.lng() };
        setSelectedLocation(coords);
        setIsPinVisible(true);
        setSelectedAddress("正在取得地址...");
        const address = await reverseGeocode(coords, true);
        setSelectedAddress(address);
        searchNearbyPlaces(coords);
        setPlaceDetails(null);
    }, [reverseGeocode, searchNearbyPlaces]);

    const onAutocompleteLoad = (autocomplete) => {
        autocompleteRef.current = autocomplete;
    };

    const onPlaceChanged = () => {
        if (autocompleteRef.current !== null) {
            const place = autocompleteRef.current.getPlace();
            if (!place || !place.geometry || !place.geometry.location) return;

            const location = place.geometry.location;
            const coords = { lat: location.lat(), lng: location.lng() };

            setSelectedLocation(coords);
            setIsPinVisible(true);
            setSelectedAddress(place.formatted_address || place.name);
            setSearchQuery(place.name || "");

            if (mapRef.current) {
                mapRef.current.panTo(coords);
                mapRef.current.setZoom(17);
            }
            setNearbyPlaces([]);
            setPlaceDetails({
                google_place_id: place.place_id,
                place_name: place.name,
                address: place.formatted_address,
                location: coords
            });
        }
    };

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        if (!searchQuery.trim()) return;

        setIsSearching(true);
        setError("");
        try {
            let result;
            try {
                // 優先使用模糊地標搜尋
                result = await fuzzySearchPlace(searchQuery);
            } catch (err) {
                // 若模糊搜尋失敗，回退至精確地址解析
                result = await geocodeAddress(searchQuery);
            }
            
            setSelectedLocation(result.coords);
            setIsPinVisible(true);
            setSelectedAddress(result.address);
            if (result.google_place_id) {
                setPlaceDetails({
                    google_place_id: result.google_place_id,
                    place_name: result.place_name,
                    address: result.address,
                    location: result.coords
                });
            } else {
                setPlaceDetails(null);
            }
            
            if (mapRef.current) {
                mapRef.current.panTo(result.coords);
                mapRef.current.setZoom(16);
            }
            searchNearbyPlaces(result.coords);
        } catch (err) {
            setError(err.message || "找不到符合的地點或地址");
        } finally {
            setIsSearching(false);
        }
    };

    const handleGetCurrentLocation = () => {
        if (!navigator.geolocation) {
            setError("此瀏覽器不支援地理定位功能");
            return;
        }
        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const coords = { lat: position.coords.latitude, lng: position.coords.longitude };
                const addr = await reverseGeocode(coords, false);
                setSelectedLocation(coords);
                setIsPinVisible(true);
                setSelectedAddress(addr);
                setSearchQuery(addr);
                searchNearbyPlaces(coords);
                setPlaceDetails(null);
                if (mapRef.current) {
                    mapRef.current.panTo(coords);
                    mapRef.current.setZoom(15);
                }
                setIsLocating(false);
            },
            () => {
                setError("無法取得位置");
                setIsLocating(false);
            }
        );
    };

    const handleConfirm = () => {
        if (selectedLocation && selectedAddress) {
            const finalAddress = selectedAddress.replace(/\s*\(.*\)$/, '').replace(/座標:\s*.*$/, '').trim();
            const callback = onLocationSelect || onSelect;
            if (callback) {
                const displayAddress = placeDetails?.place_name 
                    ? (finalAddress.includes(placeDetails.place_name) 
                        ? finalAddress 
                        : `${placeDetails.place_name} (${finalAddress.replace(placeDetails.place_name, "").trim()})`)
                    : finalAddress;

                callback({
                    lat: selectedLocation.lat,
                    lng: selectedLocation.lng,
                    address: displayAddress,
                    place_name: placeDetails?.place_name || null,
                    google_place_id: placeDetails?.google_place_id || null
                });
            }
            if (onClose) onClose();
        }
    };

    if (loadError) return <div className="p-4 text-red-500">載入地圖失敗</div>;
    if (!isLoaded) return <div className="p-4">載入中...</div>;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
            <style>{`.pac-container { z-index: 10000 !important; }`}</style>
            <div className="w-full max-w-4xl h-[80vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden">
                <div className="p-4 border-b flex items-center justify-between bg-slate-50">
                    <h2 className="text-lg font-bold text-slate-800">選擇地點</h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition">
                        <span className="text-xl">×</span>
                    </button>
                </div>

                <div className="p-4 bg-white space-y-3">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <Autocomplete onLoad={onAutocompleteLoad} onPlaceChanged={onPlaceChanged} className="flex-1">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="搜尋地標或地址..."
                                className="w-full border border-slate-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </Autocomplete>
                        <button type="button" onClick={handleGetCurrentLocation} disabled={isLocating} className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-bold hover:bg-blue-100 transition whitespace-nowrap disabled:opacity-50">
                             {isLocating ? "定位中..." : "📍 定位"}
                        </button>
                        <button type="submit" className="px-4 py-2 bg-slate-800 text-white rounded-xl text-sm font-bold hover:bg-slate-900 transition whitespace-nowrap">
                            搜尋
                        </button>
                    </form>
                    {selectedAddress && (
                        <div className="flex flex-col gap-1">
                            <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg truncate flex items-center gap-2">
                                <span className="font-bold text-blue-600 border border-blue-200 bg-blue-50 px-2 py-0.5 rounded-md">
                                    {placeDetails?.place_name ? "📍 " + placeDetails.place_name : "目前選擇"}
                                </span>
                                <span>{selectedAddress}</span>
                            </div>
                            {nearbyPlaces.length > 0 && (
                                <div className="flex gap-2 overflow-x-auto py-1 no-scrollbar">
                                    {nearbyPlaces.map((place, i) => (
                                        <button
                                            key={place.place_id || i}
                                            type="button"
                                            onClick={() => {
                                                const coords = { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() };
                                                setSelectedLocation(coords);
                                                setSelectedAddress(place.vicinity || place.name);
                                                setPlaceDetails({
                                                    google_place_id: place.place_id,
                                                    place_name: place.name,
                                                    address: place.vicinity,
                                                    location: coords
                                                });
                                                if (mapRef.current) mapRef.current.panTo(coords);
                                            }}
                                            className={`flex-shrink-0 px-3 py-1.5 text-[11px] font-bold rounded-full whitespace-nowrap transition border ${
                                                placeDetails?.google_place_id === place.place_id 
                                                    ? 'bg-blue-100 text-blue-700 border-blue-200' 
                                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                            }`}
                                        >
                                            {place.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex-1 relative bg-slate-100">
                    <GoogleMap
                        mapContainerStyle={containerStyle}
                        center={selectedLocation}
                        zoom={15}
                        onLoad={map => {
                            mapRef.current = map;
                            if (window.google && window.google.maps.places) {
                                placesServiceRef.current = new window.google.maps.places.PlacesService(map);
                            }
                        }}
                        onClick={handleMapClick}
                        options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}
                    >
                        {isPinVisible && isValidCoords(selectedLocation) && (
                            <MarkerF position={selectedLocation} draggable onDragEnd={handleMarkerDragEnd} />
                        )}
                    </GoogleMap>
                </div>

                <div className="p-4 bg-white border-t flex justify-end gap-3">
                    <button onClick={onClose} className="px-6 py-2 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition">
                        取消
                    </button>
                    <button onClick={handleConfirm} className="px-8 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition">
                        確認地點
                    </button>
                </div>
            </div>
        </div>
    );
}

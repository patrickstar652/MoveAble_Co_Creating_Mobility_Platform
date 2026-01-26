import React, { useState, useCallback, useEffect, useRef } from "react";
import { X, MapPin, Search, Loader2 } from "lucide-react";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// 載入 Google Maps Script
function loadGoogleMapsScript() {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve(window.google.maps);
      return;
    }

    const existingScript = document.getElementById("google-maps-script");
    if (existingScript) {
      existingScript.addEventListener("load", () =>
        resolve(window.google.maps),
      );
      return;
    }

    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&language=zh-TW`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function MapPicker({
  isOpen,
  onClose,
  onSelect,
  title = "選擇地點",
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const geocoderRef = useRef(null);
  const searchBoxRef = useRef(null);
  const searchInputRef = useRef(null);

  // 初始化地圖
  const initMap = useCallback(async () => {
    try {
      setIsLoading(true);
      const maps = await loadGoogleMapsScript();

      if (!mapRef.current) return;

      // 預設位置：台北市
      const defaultLocation = { lat: 25.033, lng: 121.5654 };

      // 創建地圖
      const map = new maps.Map(mapRef.current, {
        center: defaultLocation,
        zoom: 15,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }],
          },
        ],
      });
      mapInstanceRef.current = map;

      // 創建 Geocoder
      geocoderRef.current = new maps.Geocoder();

      // 創建標記
      const marker = new maps.Marker({
        map: map,
        draggable: true,
        animation: maps.Animation.DROP,
      });
      markerRef.current = marker;

      // 創建搜尋框
      if (searchInputRef.current) {
        const searchBox = new maps.places.SearchBox(searchInputRef.current);
        searchBoxRef.current = searchBox;

        // 監聽搜尋結果
        searchBox.addListener("places_changed", () => {
          const places = searchBox.getPlaces();
          if (places.length === 0) return;

          const place = places[0];
          if (!place.geometry || !place.geometry.location) return;

          // 移動地圖到搜尋結果
          map.setCenter(place.geometry.location);
          map.setZoom(17);

          // 更新標記位置
          marker.setPosition(place.geometry.location);
          marker.setVisible(true);

          // 設置地址
          setSelectedAddress(place.formatted_address || place.name);
          setSelectedLocation({
            lat: place.geometry.location.lat(),
            lng: place.geometry.location.lng(),
          });
        });
      }

      // 點擊地圖事件
      map.addListener("click", (event) => {
        const latLng = event.latLng;
        marker.setPosition(latLng);
        marker.setVisible(true);

        // 反向地理編碼取得地址
        geocoderRef.current.geocode({ location: latLng }, (results, status) => {
          if (status === "OK" && results[0]) {
            setSelectedAddress(results[0].formatted_address);
            setSelectedLocation({
              lat: latLng.lat(),
              lng: latLng.lng(),
            });
          }
        });
      });

      // 標記拖動事件
      marker.addListener("dragend", () => {
        const position = marker.getPosition();
        geocoderRef.current.geocode(
          { location: position },
          (results, status) => {
            if (status === "OK" && results[0]) {
              setSelectedAddress(results[0].formatted_address);
              setSelectedLocation({
                lat: position.lat(),
                lng: position.lng(),
              });
            }
          },
        );
      });

      setIsLoading(false);
    } catch (error) {
      console.error("Google Maps 載入失敗:", error);
      setIsLoading(false);
    }
  }, []);

  // 當彈窗開啟時初始化地圖
  useEffect(() => {
    if (isOpen) {
      // 清除之前的選擇
      setSelectedAddress("");
      setSelectedLocation(null);
      setSearchQuery("");

      // 延遲初始化以確保 DOM 已渲染
      const timer = setTimeout(() => {
        initMap();
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [isOpen, initMap]);

  // 處理確認選擇
  const handleConfirm = () => {
    if (selectedAddress) {
      onSelect(selectedAddress, selectedLocation);
      onClose();
    }
  };

  // 處理關閉
  const handleClose = () => {
    setSelectedAddress("");
    setSelectedLocation(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* 彈窗內容 */}
      <div className="relative w-full max-w-3xl mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* 標題列 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* 搜尋框 */}
        <div className="px-6 py-4 border-b border-slate-200">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="搜尋地點或地址..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
        </div>

        {/* 地圖區域 */}
        <div className="relative h-[400px] bg-slate-100">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100 z-10">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                <span className="text-sm text-slate-600">載入地圖中...</span>
              </div>
            </div>
          )}
          <div ref={mapRef} className="w-full h-full" />
        </div>

        {/* 選擇結果與確認按鈕 */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50">
          {selectedAddress ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex-1 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-500 mb-1">已選擇地點</p>
                  <p className="text-sm font-medium text-slate-900 break-words">
                    {selectedAddress}
                  </p>
                </div>
              </div>
              <button
                onClick={handleConfirm}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all"
              >
                確認選擇
              </button>
            </div>
          ) : (
            <div className="text-center text-slate-500 py-2">
              <p className="text-sm">請在地圖上點選地點，或使用搜尋功能</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

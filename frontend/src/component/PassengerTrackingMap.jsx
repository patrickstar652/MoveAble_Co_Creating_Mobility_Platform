import React, { useState, useEffect, useRef } from "react";
import { Loader2, Navigation, AlertCircle } from "lucide-react";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

let googleMapsPromise = null;

function loadGoogleMapsScript() {
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve(window.google.maps);
      return;
    }
    const existingScript = document.getElementById("google-maps-script");
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(window.google.maps));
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
  return googleMapsPromise;
}

export default function PassengerTrackingMap({ 
  driverLocation, 
  pickupLocation, 
  status, 
  height = "300px" 
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const driverMarkerRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      try {
        setIsLoading(true);
        setErrorMsg("");

        const maps = await loadGoogleMapsScript();
        if (!isMounted || !mapRef.current) return;

        // 初始化地圖
        if (!mapInstanceRef.current) {
          const initialCenter = (pickupLocation && typeof pickupLocation === 'object' && pickupLocation.lat) 
            ? pickupLocation 
            : (driverLocation && typeof driverLocation.lat === 'number' && !isNaN(driverLocation.lat)) 
              ? driverLocation 
              : { lat: 25.033, lng: 121.5654 };

          const map = new maps.Map(mapRef.current, {
            center: initialCenter,
            zoom: 15,
            mapTypeControl: false,
            fullscreenControl: false,
            streetViewControl: false,
            zoomControl: true,
            styles: [
              {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }]
              }
            ]
          });
          mapInstanceRef.current = map;

          const renderer = new maps.DirectionsRenderer({
            map,
            suppressMarkers: true, // 我們自己畫標記，這樣比較漂亮
            polylineOptions: {
              strokeColor: "#3b82f6", // 藍色路線
              strokeOpacity: 0.8,
              strokeWeight: 6,
            },
          });
          directionsRendererRef.current = renderer;
        }

        updateRoute();
      } catch (err) {
        console.error("地圖載入失敗", err);
        if (isMounted) {
          setErrorMsg("無法載入 Google Maps API");
          setIsLoading(false);
        }
      }
    }

    async function updateRoute() {
      const maps = window.google.maps;
      if (!maps || !directionsRendererRef.current) return;

      const directionsService = new maps.DirectionsService();

      // 檢查是否有足夠資訊畫路徑
      if (!driverLocation || 
          !Number.isFinite(driverLocation.lat) || 
          !Number.isFinite(driverLocation.lng) || 
          !pickupLocation) {
        setIsLoading(false);
        return;
      }

      const origin = new maps.LatLng(driverLocation.lat, driverLocation.lng);
      const destination = pickupLocation;

      directionsService.route(
        {
          origin: origin,
          destination: destination,
          travelMode: maps.TravelMode.DRIVING,
          language: 'zh-TW',
        },
        (result, status) => {
          if (!isMounted) return;
          
          if (status === 'OK') {
            directionsRendererRef.current.setDirections(result);
            
            const route = result.routes[0];
            const leg = route.legs[0];

            // 更新司機標記
            if (driverMarkerRef.current) {
              driverMarkerRef.current.setMap(null);
            }

            // 建立司機自訂標記 (車子圖示)
            driverMarkerRef.current = new maps.Marker({
              position: leg.start_location,
              map: mapInstanceRef.current,
              title: "司機位置",
              icon: {
                path: "M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z",
                fillColor: "#2563eb", // blue-600
                fillOpacity: 1,
                strokeWeight: 1,
                strokeColor: "#ffffff",
                scale: 1.5,
                anchor: new maps.Point(12, 12),
              }
            });

            // 建立上車點標記 (使用路徑回傳的 EndLocation，確保是 LatLng 物件)
            new maps.Marker({
              position: leg.end_location,
              map: mapInstanceRef.current,
              title: "上車地點",
              icon: {
                path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
                fillColor: "#10b981", // emerald-500
                fillOpacity: 1,
                strokeWeight: 1,
                strokeColor: "#ffffff",
                scale: 1.5,
                anchor: new maps.Point(12, 24),
              }
            });

          } else {
            console.error("路線規劃失敗", status);
            // 如果路線失敗，至少畫出兩個點
            if (isMounted) {
              // 可以加個訊息或是維持原狀
            }
          }
          setIsLoading(false);
        }
      );
    }

    initMap();

    return () => { isMounted = false; };
  }, [driverLocation, pickupLocation]);

  return (
    <div className="relative w-full rounded-3xl overflow-hidden shadow-inner bg-slate-100 border border-slate-200" style={{ height }}>
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/60 backdrop-blur-sm transition-opacity duration-300">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">路徑規劃中...</span>
        </div>
      )}
      
      {errorMsg && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/95 p-6 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mb-3" />
          <span className="text-sm font-bold text-slate-700">{errorMsg}</span>
        </div>
      )}

      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}

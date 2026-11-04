import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { LiveBusLocation, UserLocation } from '../types/transit';
import { getDirectionInfo, RouteStopCalculation } from '../utils/geo';

interface LeafletMapProps {
  userLocation: UserLocation | null;
  buses: LiveBusLocation[];
  selectedBusId?: string | null;
  onSelectBus?: (bus: LiveBusLocation) => void;
  showStopsForBus?: LiveBusLocation | null;
  stopCalculations?: RouteStopCalculation[];
  nextStop?: RouteStopCalculation | null;
  isDarkMode?: boolean;
  className?: string;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  userLocation,
  buses,
  selectedBusId,
  onSelectBus,
  showStopsForBus,
  stopCalculations = [],
  nextStop = null,
  isDarkMode = false,
  className = 'h-full min-h-[420px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800'
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const initialLat = userLocation?.lat ?? (buses[0]?.currentLat || 12.9784);
      const initialLng = userLocation?.lng ?? (buses[0]?.currentLng || 77.5998);

      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: 13,
        zoomControl: false
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      mapInstanceRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Handle Tile layer update on dark mode toggle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tileUrl = isDarkMode
      ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

    tileLayerRef.current = L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution
    }).addTo(map);
  }, [isDarkMode]);

  // Update Markers, Next Stop highlight, and Leaflet Routing Polyline
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (routePolylineRef.current) {
      map.removeLayer(routePolylineRef.current);
      routePolylineRef.current = null;
    }

    // 1. Render User Marker if available
    if (userLocation) {
      const userHtml = `
        <div class="relative flex items-center justify-center">
          <div class="absolute w-8 h-8 rounded-full bg-blue-500/30 animate-ping"></div>
          <div class="relative w-5 h-5 rounded-full bg-blue-600 border-2 border-white shadow-md flex items-center justify-center">
            <div class="w-2 h-2 rounded-full bg-white"></div>
          </div>
        </div>
      `;
      const userIcon = L.divIcon({
        html: userHtml,
        className: 'user-location-marker',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon });
      userMarker.bindPopup(`
        <div class="text-xs font-sans p-1">
          <p class="font-bold text-slate-900">Your Location</p>
          <p class="text-slate-500 text-[11px]">${userLocation.address || 'GPS Position'}</p>
        </div>
      `);
      layer.addLayer(userMarker);
    }

    // 2. Render Bus Markers
    const activeBuses = buses.filter((b) => b.isSharing);

    activeBuses.forEach((bus) => {
      const isSelected = bus.id === selectedBusId;
      const heading = bus.heading ?? 0;
      const dirInfo = getDirectionInfo(heading);

      const busHtml = `
        <div class="cursor-pointer transition-transform duration-200 ${isSelected ? 'scale-110 z-50' : 'hover:scale-105'}">
          <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-lg ${
            isSelected
              ? 'bg-amber-600 ring-4 ring-amber-400/40'
              : 'bg-emerald-600 hover:bg-emerald-500'
          }">
            <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
              <path d="M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z"/>
            </svg>
            <span class="whitespace-nowrap">${bus.busNo}</span>
            <span class="inline-block transform font-mono text-[11px]" title="${dirInfo.label}">${dirInfo.arrow}</span>
          </div>
        </div>
      `;

      const busIcon = L.divIcon({
        html: busHtml,
        className: 'bus-location-marker',
        iconSize: [110, 36],
        iconAnchor: [55, 18]
      });

      const busMarker = L.marker([bus.currentLat, bus.currentLng], { icon: busIcon });

      busMarker.on('click', () => {
        if (onSelectBus) {
          onSelectBus(bus);
        }
      });

      const popupContent = `
        <div class="text-xs font-sans min-w-[180px] p-1">
          <div class="flex items-center justify-between pb-1 mb-1 border-b border-slate-200">
            <span class="font-bold text-slate-900">${bus.busNo}</span>
            <span class="text-emerald-700 font-semibold text-[11px] bg-emerald-100 px-1.5 py-0.5 rounded">Live GPS</span>
          </div>
          <p class="text-slate-600 font-medium mb-1">${bus.route}</p>
          <div class="text-slate-500 text-[11px] space-y-0.5">
            <div>Speed: <span class="font-mono text-slate-800 font-semibold">${bus.speedKmh} km/h</span></div>
            <div>Heading: <span class="font-mono text-slate-800 font-semibold">${dirInfo.label} (${dirInfo.arrow})</span></div>
            <div>Driver: <span class="text-slate-800 font-medium">${bus.driverName}</span></div>
          </div>
        </div>
      `;
      busMarker.bindPopup(popupContent);
      layer.addLayer(busMarker);
    });

    // 3. Render Route Stops & Next Scheduled Stop with ETA
    const focusBus = buses.find((b) => b.id === selectedBusId) || showStopsForBus;
    if (focusBus && stopCalculations.length > 0) {
      stopCalculations.forEach((stop) => {
        const isNext = stop.isNextStop;
        const stopHtml = isNext
          ? `
          <div class="flex flex-col items-center cursor-pointer group">
            <div class="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] shadow-lg border-2 border-white whitespace-nowrap animate-bounce">
              Next: ${stop.eta.displayText}
            </div>
            <div class="w-4 h-4 rounded-full bg-amber-500 border-2 border-white shadow-md flex items-center justify-center mt-0.5">
              <div class="w-1.5 h-1.5 rounded-full bg-slate-950"></div>
            </div>
            <span class="text-[10px] font-bold text-slate-900 dark:text-white px-1 py-0.5 rounded bg-white/90 dark:bg-slate-900/90 shadow mt-0.5 whitespace-nowrap">
              ${stop.stopName}
            </span>
          </div>
        `
          : `
          <div class="flex flex-col items-center cursor-pointer opacity-80 hover:opacity-100">
            <div class="w-3 h-3 rounded-full bg-slate-500 border-2 border-white shadow"></div>
            <span class="text-[9px] font-medium text-slate-700 dark:text-slate-300 px-1 rounded bg-white/80 dark:bg-slate-900/80 mt-0.5 whitespace-nowrap">
              ${stop.stopName}
            </span>
          </div>
        `;

        const stopIcon = L.divIcon({
          html: stopHtml,
          className: 'route-stop-marker',
          iconSize: isNext ? [120, 60] : [80, 30],
          iconAnchor: isNext ? [60, 45] : [40, 15]
        });

        const stopMarker = L.marker([stop.lat, stop.lng], { icon: stopIcon });
        stopMarker.bindPopup(`
          <div class="text-xs p-1 font-sans">
            <p class="font-bold text-slate-900">${stop.stopName}</p>
            <p class="text-emerald-600 font-semibold text-[11px]">${stop.isNextStop ? 'Upcoming Next Stop' : 'Scheduled Stop'}</p>
            <div class="text-slate-500 text-[11px] mt-1 space-y-0.5">
              <div>Routing Distance: <span class="font-semibold text-slate-800">${stop.routingDistanceKm.toFixed(1)} km</span></div>
              <div>Estimated Arrival: <span class="font-semibold text-slate-800">${stop.eta.displayText} (${stop.eta.arrivalTimeFormatted})</span></div>
            </div>
          </div>
        `);
        layer.addLayer(stopMarker);
      });

      // 4. Draw Leaflet Routing Polyline from Bus GPS through Next Stop and all stops
      const routingPoints: [number, number][] = [
        [focusBus.currentLat, focusBus.currentLng],
        ...stopCalculations.map((s) => [s.lat, s.lng] as [number, number])
      ];

      routePolylineRef.current = L.polyline(routingPoints, {
        color: '#f59e0b',
        weight: 4,
        opacity: 0.9,
        dashArray: '8, 8'
      }).addTo(map);
    }
  }, [buses, userLocation, selectedBusId, showStopsForBus, onSelectBus, stopCalculations, nextStop]);

  // Center on selected bus when changed
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedBusId) return;

    const sel = buses.find((b) => b.id === selectedBusId);
    if (sel) {
      map.flyTo([sel.currentLat, sel.currentLng], 14, { duration: 1 });
    }
  }, [selectedBusId]);

  // Center on user location when acquired
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userLocation) return;
    if (!selectedBusId) {
      map.flyTo([userLocation.lat, userLocation.lng], 14, { duration: 0.8 });
    }
  }, [userLocation, selectedBusId]);

  const handleCenterUser = () => {
    if (mapInstanceRef.current && userLocation) {
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 15, { duration: 0.8 });
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div ref={mapContainerRef} className="w-full h-full" />
      {userLocation && (
        <button
          onClick={handleCenterUser}
          title="Center on my location"
          className="absolute top-4 right-4 z-[400] flex items-center gap-1.5 px-3 py-1.5 bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg shadow-md border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-blue-600 inline-block"></span>
          <span>My Location</span>
        </button>
      )}
    </div>
  );
};

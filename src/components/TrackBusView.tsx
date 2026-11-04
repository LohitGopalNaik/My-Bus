import React, { useState, useMemo } from 'react';
import { LiveBusLocation, UserLocation } from '../types/transit';
import { LeafletMap } from './LeafletMap';
import {
  calculateDistanceKm,
  calculateRoutingDistanceKm,
  calculateETA,
  getDirectionInfo,
  calculateNextStopAlgorithm
} from '../utils/geo';
import {
  ArrowLeft,
  Search,
  Navigation,
  Compass,
  Gauge,
  Clock,
  MapPin,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
  Flag
} from 'lucide-react';

interface TrackBusViewProps {
  liveBuses: LiveBusLocation[];
  userLocation: UserLocation | null;
  onBack: () => void;
  onRequestUserLocation: () => void;
  isLocating?: boolean;
  initialSelectedBusNo?: string | null;
  isDarkMode?: boolean;
}

export const TrackBusView: React.FC<TrackBusViewProps> = ({
  liveBuses,
  userLocation,
  onBack,
  onRequestUserLocation,
  isLocating = false,
  initialSelectedBusNo = null,
  isDarkMode = false
}) => {
  const [routeSearchQuery, setRouteSearchQuery] = useState('');
  const [selectedBusId, setSelectedBusId] = useState<string | null>(() => {
    if (initialSelectedBusNo) {
      const match = liveBuses.find((b) => b.busNo.toLowerCase() === initialSelectedBusNo.toLowerCase());
      if (match) return match.id;
    }
    return liveBuses[0]?.id || null;
  });

  const activeBuses = useMemo(() => {
    return liveBuses.filter((b) => b.isSharing);
  }, [liveBuses]);

  const filteredBuses = useMemo(() => {
    if (!routeSearchQuery.trim()) return activeBuses;
    const q = routeSearchQuery.toLowerCase().trim();
    return activeBuses.filter((b) => {
      return (
        b.route.toLowerCase().includes(q) ||
        b.busNo.toLowerCase().includes(q) ||
        b.startingPoint.toLowerCase().includes(q) ||
        b.endingPoint.toLowerCase().includes(q) ||
        b.stops.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [activeBuses, routeSearchQuery]);

  const selectedBus = useMemo(() => {
    return liveBuses.find((b) => b.id === selectedBusId) || filteredBuses[0] || null;
  }, [liveBuses, selectedBusId, filteredBuses]);

  // Leaflet Routing & Next Scheduled Stop ETA Algorithm
  const stopRoutingAnalysis = useMemo(() => {
    if (!selectedBus) return { nextStop: null, allStops: [] };

    // Compare current GPS coordinates with next scheduled stop location
    // using Leaflet routing distance calculation
    const effectiveStops = selectedBus.stops.length > 0
      ? selectedBus.stops
      : [selectedBus.startingPoint, selectedBus.endingPoint].filter(Boolean);

    return calculateNextStopAlgorithm(
      selectedBus.currentLat,
      selectedBus.currentLng,
      selectedBus.speedKmh,
      effectiveStops,
      selectedBus.heading ?? 45
    );
  }, [selectedBus]);

  // Telemetry to user location
  const trackingMetrics = useMemo(() => {
    if (!selectedBus) return null;

    const heading = selectedBus.heading ?? 0;
    const dirInfo = getDirectionInfo(heading);

    if (!userLocation) {
      return {
        distanceKm: null,
        eta: null,
        direction: dirInfo
      };
    }

    const dist = calculateRoutingDistanceKm(
      selectedBus.currentLat,
      selectedBus.currentLng,
      userLocation.lat,
      userLocation.lng
    );

    const eta = calculateETA(dist, selectedBus.speedKmh);

    return {
      distanceKm: dist,
      eta,
      direction: dirInfo
    };
  }, [selectedBus, userLocation]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Header with Back button (<-) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            title="Go Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Track Live Bus</span>
              {activeBuses.length > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Real-time Leaflet routing ETA between current bus GPS and next scheduled stop
            </p>
          </div>
        </div>

        {/* User Location Action */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRequestUserLocation}
            disabled={isLocating}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors disabled:opacity-60"
          >
            <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>
              {isLocating
                ? 'Acquiring GPS...'
                : userLocation
                ? 'Your GPS Active'
                : 'Show My Location'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Split Layout: Left side route search & bus details, Right side Leaflet Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[580px]">
        {/* Left Side: Route Search Bar & Bus Cards (5 columns) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Search bar based on route */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Search Bus by Route
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={routeSearchQuery}
                onChange={(e) => setRouteSearchQuery(e.target.value)}
                placeholder="Search route (e.g., Tech Park, Central Terminal)..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
              {routeSearchQuery && (
                <button
                  onClick={() => setRouteSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-semibold"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span>{filteredBuses.length} active live buses</span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" /> Live sync
              </span>
            </div>
          </div>

          {/* Selected Bus Live Leaflet Routing ETA to Next Scheduled Stop Card */}
          {selectedBus && (
            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800/80 p-5 rounded-2xl border-2 border-amber-500/40 shadow-md space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-amber-600 text-white font-mono-numbers font-bold text-sm">
                    {selectedBus.busNo}
                  </span>
                  <div>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white block">
                      Driver: {selectedBus.driverName}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ID: {selectedBus.driverId}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Broadcasting GPS</span>
                </div>
              </div>

              {/* SPECIFIED ALGORITHM: Next Scheduled Stop Routing ETA Card */}
              {stopRoutingAnalysis.nextStop ? (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                      <Flag className="w-3.5 h-3.5" />
                      <span>Next Scheduled Stop ETA (Routing Distance)</span>
                    </span>
                    <span className="text-[10px] font-mono-numbers px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">
                      {stopRoutingAnalysis.nextStop.eta.arrivalTimeFormatted}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {stopRoutingAnalysis.nextStop.stopName}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-numbers">
                        Routing Distance: <span className="font-semibold text-slate-800 dark:text-slate-200">{stopRoutingAnalysis.nextStop.routingDistanceKm.toFixed(1)} km</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-extrabold text-amber-600 dark:text-amber-400 font-mono-numbers block">
                        {stopRoutingAnalysis.nextStop.eta.displayText}
                      </span>
                      <span className="text-[10px] text-slate-400">At {selectedBus.speedKmh || 30} km/h</span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Direction & Speed Indicators */}
              <div className="grid grid-cols-2 gap-3">
                {/* Moving Direction */}
                <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    <Compass className="w-3 h-3 text-amber-500" />
                    <span>Moving Direction</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-1.5">
                    <span className="text-lg text-amber-600 dark:text-amber-400 font-mono">
                      {trackingMetrics?.direction?.arrow || '↑'}
                    </span>
                    <span className="truncate">{trackingMetrics?.direction?.label || 'Forward'}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 block font-mono-numbers mt-0.5">
                    Heading {selectedBus.heading ?? 0}&deg;
                  </span>
                </div>

                {/* Current Speed */}
                <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    <Gauge className="w-3 h-3 text-blue-500" />
                    <span>Current Speed</span>
                  </div>
                  <div className="text-base font-extrabold text-slate-900 dark:text-white mt-1 font-mono-numbers">
                    {selectedBus.speedKmh}{' '}
                    <span className="text-[11px] font-normal text-slate-500">km/h</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5 font-medium">
                    Live GPS Telemetry
                  </span>
                </div>
              </div>

              {/* Route sequence with step routing ETAs */}
              {stopRoutingAnalysis.allStops.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Upcoming Stops Along Route
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {stopRoutingAnalysis.allStops.map((stop, sIdx) => (
                      <div
                        key={sIdx}
                        className={`flex items-center justify-between p-2 rounded-lg text-xs ${
                          stop.isNextStop
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold border border-amber-300 dark:border-amber-700'
                            : 'bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] flex items-center justify-center font-mono">
                            {sIdx + 1}
                          </span>
                          <span className="truncate">{stop.stopName}</span>
                          {stop.isNextStop && (
                            <span className="text-[9px] px-1 rounded bg-amber-500 text-slate-950 font-bold">
                              NEXT
                            </span>
                          )}
                        </div>
                        <div className="text-right shrink-0 font-mono-numbers text-[11px]">
                          <span>{stop.routingDistanceKm.toFixed(1)} km</span>
                          <span className="mx-1 text-slate-400">&middot;</span>
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            {stop.eta.displayText}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* List of Matching Buses */}
          <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[260px] pr-1">
            {activeBuses.length === 0 ? (
              <div className="p-6 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs space-y-1">
                <p className="font-semibold text-slate-700 dark:text-slate-300">No Live Buses Currently Broadcasting</p>
                <p>When a driver broadcasts their vehicle location, the bus and stop routing ETAs will appear here in real time.</p>
              </div>
            ) : filteredBuses.length === 0 ? (
              <div className="p-6 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                No active buses found for "{routeSearchQuery}". Try another route name.
              </div>
            ) : (
              filteredBuses.map((bus) => {
                const isSelected = bus.id === selectedBusId;
                const dir = getDirectionInfo(bus.heading ?? 0);
                return (
                  <div
                    key={bus.id}
                    onClick={() => setSelectedBusId(bus.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-numbers font-bold text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                          {bus.busNo}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                          {bus.route}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <span>{dir.arrow}</span>
                        <span className="text-[11px] font-normal text-slate-500">{dir.label}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Speed: {bus.speedKmh} km/h</span>
                      <span>Stops: {bus.stops.length} stations</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">Tracking</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Interactive Leaflet Map with Routing Polyline (7 columns) */}
        <div className="lg:col-span-7 flex flex-col h-full min-h-[460px] lg:min-h-[580px]">
          <div className="h-full w-full relative flex-1">
            <LeafletMap
              userLocation={userLocation}
              buses={activeBuses}
              selectedBusId={selectedBus?.id || null}
              onSelectBus={(b) => setSelectedBusId(b.id)}
              stopCalculations={stopRoutingAnalysis.allStops}
              nextStop={stopRoutingAnalysis.nextStop}
              isDarkMode={isDarkMode}
              className="h-full min-h-[460px] lg:min-h-[580px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md"
            />
          </div>

          {/* Map legend strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
                <span>Active Bus</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                <span>Next Stop (ETA)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block"></span>
                <span>Your Location</span>
              </span>
            </div>
            <span>Leaflet Routing Distance Algorithm Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

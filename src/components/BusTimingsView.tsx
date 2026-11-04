import React, { useState, useMemo } from 'react';
import { BusTiming, UserLocation } from '../types/transit';
import { ArrowLeft, Search, Navigation, Compass, ChevronDown, ChevronUp, Clock, Plus } from 'lucide-react';

interface BusTimingsViewProps {
  timings: BusTiming[];
  onBack: () => void;
  onTrackBus: (busNo: string) => void;
  userLocation: UserLocation | null;
  onRequestUserLocation: () => void;
  isLocating?: boolean;
}

export const BusTimingsView: React.FC<BusTimingsViewProps> = ({
  timings,
  onBack,
  onTrackBus,
  userLocation,
  onRequestUserLocation,
  isLocating = false
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Extract locations dynamically from the real timings added by admin
  const dynamicLocations = useMemo(() => {
    const locSet = new Set<string>();
    timings.forEach((t) => {
      if (t.origin) locSet.add(t.origin);
      if (t.destination) locSet.add(t.destination);
      t.stops.forEach((s) => locSet.add(s));
    });
    return Array.from(locSet).slice(0, 8);
  }, [timings]);

  // Filter timings based on manual location search or bus number/route/stops
  const filteredTimings = useMemo(() => {
    let result = [...timings];

    if (filterType !== 'all') {
      result = result.filter((t) => t.type.toLowerCase().includes(filterType.toLowerCase()));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((t) => {
        const matchesBusNo = t.busNo.toLowerCase().includes(q);
        const matchesRoute = t.route.toLowerCase().includes(q);
        const matchesOrigin = t.origin.toLowerCase().includes(q);
        const matchesDestination = t.destination.toLowerCase().includes(q);
        const matchesStops = t.stops.some((s) => s.toLowerCase().includes(q));
        return matchesBusNo || matchesRoute || matchesOrigin || matchesDestination || matchesStops;
      });
    }

    return result;
  }, [timings, searchQuery, filterType]);

  const toggleExpand = (id: string) => {
    setExpandedRowId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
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
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Bus Timings & Schedules
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Live scheduled departures and corridor timings added by administration
            </p>
          </div>
        </div>

        {/* User GPS Location Quick Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRequestUserLocation}
            disabled={isLocating}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors disabled:opacity-60"
          >
            <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>
              {isLocating
                ? 'Detecting Location...'
                : userLocation
                ? 'Using Your Location'
                : 'Search from Current Location'}
            </span>
          </button>
        </div>
      </div>

      {/* Search & Location Filter Section */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bus by your location, stop, route, or bus number..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          {/* Route Type Filter */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto shrink-0">
            {['all', 'express', 'regular', 'feeder'].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors whitespace-nowrap ${
                  filterType === type
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {type === 'all' ? 'All Types' : type}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic locations only if admin has added routes */}
        {dynamicLocations.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">Added Locations:</span>
            {dynamicLocations.map((loc) => (
              <button
                key={loc}
                onClick={() => setSearchQuery(loc)}
                className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors underline decoration-dotted"
              >
                {loc}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bus Timings Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {timings.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <Clock className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              No Bus Timings Added Yet
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              All bus details and timings must be added by the admin. Once added in the Admin Portal, departure times, routes, and stops will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th scope="col" className="px-5 py-3.5">Bus No.</th>
                  <th scope="col" className="px-4 py-3.5">Departure</th>
                  <th scope="col" className="px-4 py-3.5">Arrival</th>
                  <th scope="col" className="px-5 py-3.5">Route</th>
                  <th scope="col" className="px-4 py-3.5">Frequency</th>
                  <th scope="col" className="px-4 py-3.5">Status</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTimings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                      <p className="font-semibold text-base">No bus timings match your search "{searchQuery}".</p>
                      <p className="text-xs mt-1">Try another location name or clear the search query.</p>
                    </td>
                  </tr>
                ) : (
                  filteredTimings.map((bus) => {
                    const isExpanded = expandedRowId === bus.id;
                    return (
                      <React.Fragment key={bus.id}>
                        <tr className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                          {/* Bus No */}
                          <td className="px-5 py-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-mono-numbers font-bold text-xs">
                                {bus.busNo}
                              </span>
                              {bus.platform && (
                                <span className="text-[11px] text-slate-400 font-normal">
                                  {bus.platform}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Departure Time */}
                          <td className="px-4 py-4 whitespace-nowrap font-mono-numbers font-semibold text-slate-800 dark:text-slate-200">
                            {bus.departureTime}
                          </td>

                          {/* Arrival Time */}
                          <td className="px-4 py-4 whitespace-nowrap font-mono-numbers text-slate-600 dark:text-slate-300">
                            {bus.arrivalTime}
                          </td>

                          {/* Route */}
                          <td className="px-5 py-4 min-w-[200px]">
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {bus.route}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                              <span>{bus.type}</span>
                              {bus.fare && (
                                <>
                                  <span>&middot;</span>
                                  <span>Fare: {bus.fare}</span>
                                </>
                              )}
                              {bus.stops.length > 0 && (
                                <>
                                  <span>&middot;</span>
                                  <button
                                    onClick={() => toggleExpand(bus.id)}
                                    className="text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5 font-medium"
                                  >
                                    <span>{bus.stops.length} stops</span>
                                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>

                          {/* Frequency */}
                          <td className="px-4 py-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                            {bus.frequency}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 text-xs font-semibold rounded ${
                                bus.status === 'On Time'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                                  : bus.status === 'Delayed'
                                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {bus.status}
                            </span>
                          </td>

                          {/* Action Track */}
                          <td className="px-5 py-4 whitespace-nowrap text-right">
                            <button
                              onClick={() => onTrackBus(bus.busNo)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-sm transition-all"
                              title="Track live on map"
                            >
                              <Compass className="w-3.5 h-3.5" />
                              <span>Track Bus</span>
                            </button>
                          </td>
                        </tr>

                        {/* Expanded Stops detail view */}
                        {isExpanded && (
                          <tr className="bg-slate-50/80 dark:bg-slate-800/20">
                            <td colSpan={7} className="px-6 py-4">
                              <div className="space-y-2">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                                  Route Stops Sequence
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  {bus.stops.map((stop, sIndex) => (
                                    <React.Fragment key={sIndex}>
                                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300">
                                        <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300">
                                          {sIndex + 1}
                                        </span>
                                        <span>{stop}</span>
                                      </div>
                                      {sIndex < bus.stops.length - 1 && (
                                        <span className="text-slate-400 text-xs">&rarr;</span>
                                      )}
                                    </React.Fragment>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer Summary */}
        {timings.length > 0 && (
          <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Showing {filteredTimings.length} of {timings.length} schedules</span>
            <span>All timings managed by transit administration</span>
          </div>
        )}
      </div>
    </div>
  );
};

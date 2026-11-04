import React from 'react';
import { AppView, BusTiming, LiveBusLocation } from '../types/transit';
import { Clock, MapPin, Bus, Compass, ArrowRight, ShieldCheck, Zap } from 'lucide-react';

interface UserHomeProps {
  onNavigate: (view: AppView) => void;
  timings: BusTiming[];
  liveBuses: LiveBusLocation[];
}

export const UserHome: React.FC<UserHomeProps> = ({
  onNavigate,
  timings,
  liveBuses
}) => {
  const activeLiveCount = liveBuses.filter((b) => b.isSharing).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Hero Welcome Banner */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-semibold">
          <Zap className="w-3.5 h-3.5" />
          <span>Real-Time Public Transit Tracking</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white" style={{ textWrap: 'balance' }}>
          Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-amber-500">My Bus</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Fast, reliable bus timings and live GPS tracking for everyday commuters. Select an option below to get started.
        </p>
      </div>

      {/* The 2 Primary Buttons specified in requirement */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Button 1: Bus Timing */}
        <button
          onClick={() => onNavigate('user-timings')}
          className="group relative flex flex-col text-left p-8 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-amber-500 dark:hover:border-amber-500 shadow-sm hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Clock className="w-7 h-7" />
          </div>

          <div className="space-y-2 mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Bus Timing</span>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Explore departure schedules, arrival estimates, route stop sequences, and search buses matching your location.
            </p>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span>{timings.length > 0 ? `${timings.length} Routes available` : '0 Schedules available'}</span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">View Schedules &rarr;</span>
          </div>
        </button>

        {/* Button 2: Track Bus */}
        <button
          onClick={() => onNavigate('user-track')}
          className="group relative flex flex-col text-left p-8 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 shadow-sm hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1"
        >
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Compass className="w-7 h-7" />
          </div>

          <div className="space-y-2 mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Track Bus</span>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Track live bus positions on the interactive map, monitor driver movement, next scheduled stop, and Leaflet routing ETA.
            </p>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
              <span className={`w-2 h-2 rounded-full ${activeLiveCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
              <span>{activeLiveCount} Live buses on road</span>
            </div>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Open Live Map &rarr;</span>
          </div>
        </button>
      </div>

      {/* Transit Quick Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Active Fleet</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white font-mono-numbers">{activeLiveCount} Buses</span>
        </div>
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">City Corridors</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white font-mono-numbers">{timings.length} Routes</span>
        </div>
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Service Punctuality</span>
          <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono-numbers">
            {timings.length > 0 ? '98.5%' : 'Standby'}
          </span>
        </div>
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Live GPS Sync</span>
          <span className="text-xl font-bold text-blue-600 dark:text-blue-400 font-mono-numbers">
            {activeLiveCount > 0 ? 'Active' : 'Standby'}
          </span>
        </div>
      </div>

      {/* Upcoming Departures snippet */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Upcoming Departures</h3>
          {timings.length > 0 && (
            <button
              onClick={() => onNavigate('user-timings')}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              See all timings
            </button>
          )}
        </div>

        {timings.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
            <Clock className="w-8 h-8 text-slate-400 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No Bus Timings Scheduled Currently
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Please check back soon for live scheduled departures, or use the "Track Bus" button above to view buses broadcasting on the road.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {timings.slice(0, 3).map((item) => (
              <div
                key={item.id}
                onClick={() => onNavigate('user-timings')}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono-numbers">
                    {item.busNo}
                  </span>
                  <span className="text-xs font-mono-numbers font-semibold text-amber-600 dark:text-amber-400">
                    {item.departureTime}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate mb-1">
                  {item.route}
                </p>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>{item.type}</span>
                  <span>{item.fare}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

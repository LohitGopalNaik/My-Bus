import React, { useState } from 'react';
import { BusTiming, LiveBusLocation, OperationsView } from '../types/transit';
import { DriverPortal } from './DriverPortal';
import { AdminPortal } from './AdminPortal';
import {
  Shield,
  Navigation,
  Bus,
  Sun,
  Moon
} from 'lucide-react';

interface OperationsAppProps {
  timings: BusTiming[];
  liveBuses: LiveBusLocation[];
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export const OperationsApp: React.FC<OperationsAppProps> = ({
  timings,
  liveBuses,
  isDarkMode,
  onToggleTheme
}) => {
  const [opsView, setOpsView] = useState<OperationsView>('driver');

  const activeLiveBuses = liveBuses.filter((b) => b.isSharing);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Standalone Operations App Top Bar */}
      <header className="sticky top-0 z-50 w-full bg-slate-900 text-white dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-800 transition-colors shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Zone */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5 select-none">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center shadow-sm">
                <Shield className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-white leading-none">
                  Transit Operations
                </span>
                <span className="text-[10px] font-bold text-amber-400 tracking-wider uppercase mt-0.5">
                  Driver & Admin Hub
                </span>
              </div>
            </div>
          </div>

          {/* Center Tabs: Driver Console vs Admin Console */}
          <div className="flex items-center p-1 bg-slate-800/90 rounded-xl border border-slate-700">
            <button
              onClick={() => setOpsView('driver')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                opsView === 'driver'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Driver Console</span>
            </button>

            <button
              onClick={() => setOpsView('admin')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                opsView === 'admin'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Console</span>
            </button>
          </div>

          {/* Right Side: Theme & Fleet status */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Live broadcast fleet counter */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-200 border border-slate-700 text-xs font-medium font-mono-numbers">
              <span className={`w-2 h-2 rounded-full ${activeLiveBuses.length > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`}></span>
              <span>{activeLiveBuses.length} Active Buses</span>
            </span>

            {/* Dark / Light Toggle */}
            <button
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Operations Sub-view */}
      <main className="flex-1">
        {opsView === 'driver' && (
          <DriverPortal
            onBack={() => setOpsView('driver')}
            liveBuses={liveBuses}
            isDarkMode={isDarkMode}
          />
        )}

        {opsView === 'admin' && (
          <AdminPortal
            onBack={() => setOpsView('admin')}
            timings={timings}
            liveBuses={liveBuses}
            isDarkMode={isDarkMode}
          />
        )}
      </main>

      {/* Operations Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 py-6 mt-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center">
              <Shield className="w-3 h-3" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              Transit Operations App
            </span>
            <span>&middot;</span>
            <span>Unified Driver Location Broadcasting & Admin Timetable System</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={() => setOpsView('driver')}
              className={`hover:text-amber-600 ${opsView === 'driver' ? 'font-bold text-amber-600' : ''}`}
            >
              Driver Console
            </button>
            <button
              onClick={() => setOpsView('admin')}
              className={`hover:text-amber-600 ${opsView === 'admin' ? 'font-bold text-amber-600' : ''}`}
            >
              Admin Console
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

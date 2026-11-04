import React from 'react';
import { LiveBusLocation } from '../types/transit';
import { DriverPortal } from './DriverPortal';
import { Navigation, Sun, Moon, Radio } from 'lucide-react';

interface DriverAppProps {
  liveBuses: LiveBusLocation[];
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onBackToMain?: () => void;
}

export const DriverApp: React.FC<DriverAppProps> = ({
  liveBuses,
  isDarkMode,
  onToggleTheme,
  onBackToMain
}) => {
  const activeBuses = liveBuses.filter((b) => b.isSharing);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Driver App Header */}
      <header className="sticky top-0 z-50 w-full bg-slate-900 text-white dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-800 transition-colors shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-slate-950 flex items-center justify-center shadow-sm">
              <Navigation className="w-5 h-5 fill-current" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-white leading-none">
                My Bus
              </span>
              <span className="text-[10px] font-bold text-amber-400 tracking-wider uppercase mt-0.5">
                Driver Application
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-200 border border-slate-700 text-xs font-medium">
              <Radio className={`w-3 h-3 ${activeBuses.length > 0 ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`} />
              <span>{activeBuses.length > 0 ? `${activeBuses.length} Bus Broadcasting` : 'GPS Standby'}</span>
            </span>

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

      {/* Driver Portal Screen */}
      <main className="flex-1">
        <DriverPortal
          onBack={onBackToMain || (() => {})}
          liveBuses={liveBuses}
          isDarkMode={isDarkMode}
        />
      </main>

      {/* Driver Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 py-6 mt-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-amber-600 text-white flex items-center justify-center">
              <Navigation className="w-3 h-3 fill-current" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              My Bus &middot; Driver Console
            </span>
            <span>&middot;</span>
            <span>Sends live vehicle GPS to user and admin sites in real time via Firebase</span>
          </div>
          <div>Authorized vehicle operators only</div>
        </div>
      </footer>
    </div>
  );
};

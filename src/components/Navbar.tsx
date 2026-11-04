import React from 'react';
import { AppView } from '../types/transit';
import { Sun, Moon, ArrowLeft, Bus, Shield, User, Navigation } from 'lucide-react';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  activeBusCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  isDarkMode,
  onToggleTheme,
  activeBusCount = 0
}) => {
  const isSubView = currentView !== 'user-home';

  const handleBack = () => {
    if (currentView === 'user-timings' || currentView === 'user-track') {
      onNavigate('user-home');
    } else {
      // Driver or admin exiting back to commuter view
      onNavigate('user-home');
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand & Back Navigation */}
        <div className="flex items-center gap-3 shrink-0">
          {isSubView && (
            <button
              onClick={handleBack}
              aria-label="Back to home"
              className="flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <div
            onClick={() => onNavigate('user-home')}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <Bus className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white leading-none">
                My Bus
              </span>
              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 tracking-wider uppercase mt-0.5">
                Live Transit
              </span>
            </div>
          </div>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            onClick={() => onNavigate('user-home')}
            className={`transition-colors whitespace-nowrap hover:text-amber-600 dark:hover:text-amber-400 ${
              currentView === 'user-home' ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''
            }`}
          >
            Home
          </button>
          <button
            onClick={() => onNavigate('user-timings')}
            className={`transition-colors whitespace-nowrap hover:text-amber-600 dark:hover:text-amber-400 ${
              currentView === 'user-timings' ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''
            }`}
          >
            Bus Timings
          </button>
          <button
            onClick={() => onNavigate('user-track')}
            className={`flex items-center gap-1.5 transition-colors whitespace-nowrap hover:text-amber-600 dark:hover:text-amber-400 ${
              currentView === 'user-track' ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''
            }`}
          >
            <span>Track Bus</span>
            {activeBusCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                {activeBusCount} live
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Portals & Theme Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Light / Dark Mode Toggle */}
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          {/* Discreet Driver Portal link (hidden in normal user journey, accessible via discreet button) */}
          <button
            onClick={() => onNavigate('driver')}
            title="Driver Portal"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              currentView === 'driver'
                ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Driver Portal</span>
          </button>

          {/* Discreet Admin Portal link */}
          <button
            onClick={() => onNavigate('admin')}
            title="Admin Console"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              currentView === 'admin'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </button>
        </div>
      </div>
    </header>
  );
};

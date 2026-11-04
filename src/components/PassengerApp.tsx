import React, { useState, useEffect } from 'react';
import { BusTiming, LiveBusLocation, UserLocation, TransitNotification, PassengerView } from '../types/transit';
import { subscribeToNotifications } from '../services/transitService';
import { UserHome } from './UserHome';
import { BusTimingsView } from './BusTimingsView';
import { TrackBusView } from './TrackBusView';
import {
  Bus,
  Clock,
  ArrowLeft,
  Bell,
  Sun,
  Moon,
  X
} from 'lucide-react';

interface PassengerAppProps {
  timings: BusTiming[];
  liveBuses: LiveBusLocation[];
  userLocation: UserLocation | null;
  onRequestUserLocation: () => void;
  isLocating: boolean;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export const PassengerApp: React.FC<PassengerAppProps> = ({
  timings,
  liveBuses,
  userLocation,
  onRequestUserLocation,
  isLocating,
  isDarkMode,
  onToggleTheme
}) => {
  const [passengerView, setPassengerView] = useState<PassengerView>('home');
  const [trackTargetBusNo, setTrackTargetBusNo] = useState<string | null>(null);

  // Notification states
  const [notifications, setNotifications] = useState<TransitNotification[]>([]);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState(false);
  const [latestToast, setLatestToast] = useState<TransitNotification | null>(null);
  const [hasBrowserNotifPermission, setHasBrowserNotifPermission] = useState<boolean>(false);

  // Check browser notification permission
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setHasBrowserNotifPermission(Notification.permission === 'granted');
    }
  }, []);

  const requestBrowserPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      setHasBrowserNotifPermission(perm === 'granted');
      if (perm === 'granted') {
        new Notification('My Bus Notifications Enabled', {
          body: 'You will receive real-time alerts whenever bus timings are updated by dispatch.'
        });
      }
    }
  };

  // Subscribe to timing update notifications
  useEffect(() => {
    const unsub = subscribeToNotifications((list) => {
      setNotifications(list);
      if (list.length > 0) {
        const newest = list[0];
        if (Date.now() - newest.timestamp < 15000) {
          setLatestToast(newest);
          setTimeout(() => {
            setLatestToast(null);
          }, 6000);
        }
      }
    });

    return () => unsub();
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleTrackBusFromTimings = (busNo: string) => {
    setTrackTargetBusNo(busNo);
    setPassengerView('track');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Toast Alert Banner for Real-Time Bus Timing Updates */}
      {latestToast && (
        <div className="fixed top-20 right-4 sm:right-6 z-[999] max-w-sm w-full p-4 rounded-2xl bg-amber-600 text-white shadow-2xl border border-amber-400 flex items-start gap-3 animate-slide-in">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
            <Bell className="w-4 h-4 text-white animate-bounce" />
          </div>
          <div className="flex-1 text-xs space-y-1">
            <p className="font-bold text-sm leading-tight">{latestToast.title}</p>
            <p className="text-amber-100 leading-snug">{latestToast.message}</p>
            <span className="text-[10px] text-amber-200 block pt-0.5">
              Just now &middot; Live Timing Alert
            </span>
          </div>
          <button
            onClick={() => setLatestToast(null)}
            className="p-1 rounded-lg hover:bg-white/20 transition-colors text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Passenger App Top Bar - NO switcher button, NO driver/admin panel */}
      <header className="sticky top-0 z-50 w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Zone */}
          <div className="flex items-center gap-3 shrink-0">
            {passengerView !== 'home' && (
              <button
                onClick={() => setPassengerView('home')}
                className="flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Back to home"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}

            <div
              onClick={() => setPassengerView('home')}
              className="flex items-center gap-2.5 cursor-pointer group select-none"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-amber-500/20 group-hover:scale-105 transition-transform">
                <Bus className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white leading-none">
                  My Bus
                </span>
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 tracking-wider uppercase mt-0.5">
                  Transit App
                </span>
              </div>
            </div>
          </div>

          {/* Clean Nav links */}
          <nav className="flex items-center gap-4 sm:gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              onClick={() => setPassengerView('home')}
              className={`hover:text-amber-600 dark:hover:text-amber-400 transition-colors ${
                passengerView === 'home' ? 'text-amber-600 dark:text-amber-400 font-bold' : ''
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setPassengerView('timings')}
              className={`hover:text-amber-600 dark:hover:text-amber-400 transition-colors ${
                passengerView === 'timings' ? 'text-amber-600 dark:text-amber-400 font-bold' : ''
              }`}
            >
              Bus Timing
            </button>
            <button
              onClick={() => {
                setTrackTargetBusNo(null);
                setPassengerView('track');
              }}
              className={`hover:text-amber-600 dark:hover:text-amber-400 transition-colors flex items-center gap-1.5 ${
                passengerView === 'track' ? 'text-amber-600 dark:text-amber-400 font-bold' : ''
              }`}
            >
              <span>Track Bus</span>
              {liveBuses.filter((b) => b.isSharing).length > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              )}
            </button>
          </nav>

          {/* Controls: Notifications & Theme only - NO switcher buttons */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notification Bell with Badge */}
            <div className="relative">
              <button
                onClick={() => setIsNotifDrawerOpen((prev) => !prev)}
                aria-label="View schedule updates"
                className="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Timing update alerts"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-600 text-white font-mono text-[10px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Drawer Popover */}
              {isNotifDrawerOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-600" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Timing Update Alerts
                      </span>
                    </div>
                    <button
                      onClick={() => setIsNotifDrawerOpen(false)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {!hasBrowserNotifPermission && (
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex items-center justify-between">
                      <span>Enable system notifications for live alerts</span>
                      <button
                        onClick={requestBrowserPermission}
                        className="px-2 py-1 rounded bg-amber-600 text-white font-bold hover:bg-amber-500"
                      >
                        Enable
                      </button>
                    </div>
                  )}

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">
                        No bus timing updates received yet. Real-time departure changes will show here.
                      </p>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {notif.title}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                            {notif.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Light / Dark Mode Toggle */}
            <button
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main View Router inside Passenger App */}
      <main className="flex-1">
        {passengerView === 'home' && (
          <UserHome
            onNavigate={(view) => {
              if (view === 'user-timings') setPassengerView('timings');
              else if (view === 'user-track') setPassengerView('track');
            }}
            timings={timings}
            liveBuses={liveBuses}
          />
        )}

        {passengerView === 'timings' && (
          <BusTimingsView
            timings={timings}
            onBack={() => setPassengerView('home')}
            onTrackBus={handleTrackBusFromTimings}
            userLocation={userLocation}
            onRequestUserLocation={onRequestUserLocation}
            isLocating={isLocating}
          />
        )}

        {passengerView === 'track' && (
          <TrackBusView
            liveBuses={liveBuses}
            userLocation={userLocation}
            onBack={() => setPassengerView('home')}
            onRequestUserLocation={onRequestUserLocation}
            isLocating={isLocating}
            initialSelectedBusNo={trackTargetBusNo}
            isDarkMode={isDarkMode}
          />
        )}
      </main>

      {/* Pure Commuter Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 py-6 mt-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-amber-600 text-white flex items-center justify-center">
              <Bus className="w-3 h-3" />
            </div>
            <span className="font-bold text-slate-700 dark:text-slate-300">My Bus</span>
            <span>&middot;</span>
            <span>Live transit tracking & next scheduled stop routing ETA</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={() => setPassengerView('timings')}
              className="hover:text-amber-600 dark:hover:text-amber-400"
            >
              Timetable Table
            </button>
            <button
              onClick={() => setPassengerView('track')}
              className="hover:text-amber-600 dark:hover:text-amber-400"
            >
              Live Map
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

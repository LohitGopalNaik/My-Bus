import React, { useState, useEffect } from 'react';
import { AppMode, BusTiming, LiveBusLocation, UserLocation } from './types/transit';
import { subscribeToBusTimings, subscribeToLiveBuses } from './services/transitService';
import { PassengerApp } from './components/PassengerApp';
import { DriverApp } from './components/DriverApp';
import { AdminApp } from './components/AdminApp';
import { Bus, Navigation, Shield, Layers } from 'lucide-react';

export default function App() {
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('my_bus_theme');
      if (stored) return stored === 'dark';
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (e) {
      return false;
    }
  });

  // App Selection: 'user' (User/Passenger site) | 'driver' (Driver site) | 'admin' (Admin site)
  const [currentApp, setCurrentApp] = useState<AppMode>(() => {
    try {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const paramApp = params.get('app')?.toLowerCase();

      if (hash.includes('driver') || paramApp === 'driver') return 'driver';
      if (hash.includes('admin') || paramApp === 'admin') return 'admin';
      if (hash.includes('user') || paramApp === 'user') return 'user';

      const stored = localStorage.getItem('my_bus_active_app_view');
      if (stored === 'driver' || stored === 'admin' || stored === 'user') return stored;
    } catch (e) {
      //
    }
    return 'user';
  });

  // Shared Real-Time Transit Data via Firebase & Broadcast channel
  const [timings, setTimings] = useState<BusTiming[]>([]);
  const [liveBuses, setLiveBuses] = useState<LiveBusLocation[]>([]);

  // Commuter Geolocation State
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  // Sync dark class on document element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('my_bus_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('my_bus_theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode((prev) => !prev);
  };

  // Switch between User App, Driver App, and Admin App
  const handleSelectApp = (app: AppMode) => {
    setCurrentApp(app);
    try {
      localStorage.setItem('my_bus_active_app_view', app);
      window.location.hash = app;
    } catch (e) {
      //
    }
  };

  // Listen to hash changes (e.g. if user opens #driver or #admin in separate tabs)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('driver')) setCurrentApp('driver');
      else if (hash.includes('admin')) setCurrentApp('admin');
      else if (hash.includes('user')) setCurrentApp('user');
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Subscribe to real-time bus timings and live locations
  useEffect(() => {
    const unsubTimings = subscribeToBusTimings((data) => {
      setTimings(data);
    });

    const unsubLive = subscribeToLiveBuses((data) => {
      setLiveBuses(data);
    });

    return () => {
      unsubTimings();
      unsubLive();
    };
  }, []);

  // Request user GPS location
  const handleRequestUserLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          address: 'Your GPS Position'
        });
        setIsLocating(false);
      },
      (err) => {
        console.warn('User location notice:', err.message);
        setUserLocation({
          lat: 12.9716,
          lng: 77.5946,
          address: 'City Center (Default)'
        });
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const activeBroadcastingCount = liveBuses.filter((b) => b.isSharing).length;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Top Transit System Multi-App Launcher Bar:
          Allows testing all three connected applications seamlessly */}
      <div className="bg-slate-950 text-slate-300 border-b border-slate-800 text-xs px-4 py-2 z-50">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              <span>My Bus Transit System:</span>
            </span>
            <span className="text-slate-400 text-[11px] hidden md:inline">
              Select an app to test live data sync across passenger, driver, and admin
            </span>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
            {/* User App Button */}
            <button
              onClick={() => handleSelectApp('user')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentApp === 'user'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Bus className="w-3.5 h-3.5" />
              <span>User App</span>
            </button>

            {/* Driver App Button */}
            <button
              onClick={() => handleSelectApp('driver')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentApp === 'driver'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Driver App</span>
              {activeBroadcastingCount > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
              )}
            </button>

            {/* Admin App Button */}
            <button
              onClick={() => handleSelectApp('admin')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentApp === 'admin'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin App</span>
            </button>
          </div>
        </div>
      </div>

      {/* RENDER THE SELECTED APPLICATION */}
      <div className="flex-1 flex flex-col">
        {currentApp === 'user' && (
          <PassengerApp
            timings={timings}
            liveBuses={liveBuses}
            userLocation={userLocation}
            onRequestUserLocation={handleRequestUserLocation}
            isLocating={isLocating}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleTheme}
          />
        )}

        {currentApp === 'driver' && (
          <DriverApp
            liveBuses={liveBuses}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleTheme}
            onBackToMain={() => handleSelectApp('user')}
          />
        )}

        {currentApp === 'admin' && (
          <AdminApp
            timings={timings}
            liveBuses={liveBuses}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleTheme}
            onBackToMain={() => handleSelectApp('user')}
          />
        )}
      </div>
    </div>
  );
}

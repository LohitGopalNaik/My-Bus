import React, { useState, useEffect, useRef } from 'react';
import { LiveBusLocation, UserLocation } from '../types/transit';
import { updateDriverLocation } from '../services/transitService';
import { LeafletMap } from './LeafletMap';
import { calculateBearing } from '../utils/geo';
import {
  ArrowLeft,
  Navigation,
  Play,
  Square,
  Plus,
  Trash2,
  AlertCircle,
  Radio,
  MapPin,
  Bus,
  Lock,
  User
} from 'lucide-react';

interface DriverPortalProps {
  onBack: () => void;
  liveBuses: LiveBusLocation[];
  isDarkMode?: boolean;
}

export const DriverPortal: React.FC<DriverPortalProps> = ({
  onBack,
  liveBuses,
  isDarkMode = false
}) => {
  // Login State - All start empty; must be entered by driver
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [driverId, setDriverId] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPin, setDriverPin] = useState('');
  const [loginError, setLoginError] = useState('');

  // Location Permission & Coordinates
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [driverCoords, setDriverCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Route & Trip Configuration - All start empty; must be added by driver
  const [busNo, setBusNo] = useState('');
  const [startingPoint, setStartingPoint] = useState('');
  const [endingPoint, setEndingPoint] = useState('');
  const [stops, setStops] = useState<string[]>([]);
  const [newStopInput, setNewStopInput] = useState('');
  const [validationError, setValidationError] = useState('');

  // Live Sharing State
  const [isSharing, setIsSharing] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [currentHeading, setCurrentHeading] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
  const [isSimulatingMovement, setIsSimulatingMovement] = useState(false);

  // Refs for watcher & timer
  const watchIdRef = useRef<number | null>(null);
  const simulationIntervalRef = useRef<any>(null);
  const prevCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  // Check if admin stopped our bus
  useEffect(() => {
    if (!driverId || !isSharing) return;
    const currentSession = liveBuses.find((b) => b.driverId === driverId);
    if (currentSession && currentSession.stoppedByAdmin && isSharing) {
      handleStopSharing();
      alert('Your live location broadcasting was stopped remotely by the Transit Admin.');
    }
  }, [liveBuses, driverId, isSharing]);

  // Handle Driver Login
  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!driverId.trim()) {
      setLoginError('Please enter your Driver ID / Badge No');
      return;
    }
    if (!driverName.trim()) {
      setLoginError('Please enter your Name');
      return;
    }
    if (!driverPin.trim()) {
      setLoginError('Please enter your PIN');
      return;
    }

    setLoginError('');
    setIsLoggedIn(true);

    // Ask driver for location permission immediately
    requestLocationPermission();
  };

  // Request Location Permission
  const requestLocationPermission = () => {
    if (!navigator.geolocation) {
      setPermissionError('Geolocation is not supported by your browser.');
      setHasLocationPermission(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHasLocationPermission(true);
        setPermissionError(null);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setDriverCoords({ lat, lng });

        if (pos.coords.speed !== null && pos.coords.speed > 0) {
          setCurrentSpeed(Math.round(pos.coords.speed * 3.6));
        }
        if (pos.coords.heading !== null && !isNaN(pos.coords.heading)) {
          setCurrentHeading(Math.round(pos.coords.heading));
        }
      },
      (err) => {
        console.warn('Geolocation permission error:', err.message);
        setPermissionError(
          'Location access is required to broadcast live GPS location. Please allow location access in your browser.'
        );
        setHasLocationPermission(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Add a route stop (one route section for single place)
  const handleAddStop = () => {
    if (!newStopInput.trim()) return;
    setStops([...stops, newStopInput.trim()]);
    setNewStopInput('');
  };

  // Delete a route stop
  const handleDeleteStop = (indexToDelete: number) => {
    setStops(stops.filter((_, idx) => idx !== indexToDelete));
  };

  // Start Sharing Live Location
  const handleStartSharing = () => {
    setValidationError('');

    if (!busNo.trim()) {
      setValidationError('Please enter a Bus Number (e.g. Bus 42).');
      return;
    }
    if (!startingPoint.trim()) {
      setValidationError('Please enter a Starting Point (Origin).');
      return;
    }
    if (!endingPoint.trim()) {
      setValidationError('Please enter an Ending Point (Destination).');
      return;
    }

    if (!driverCoords) {
      requestLocationPermission();
      setValidationError('Acquiring your location coordinates... Please click Start Sharing once location is detected.');
      return;
    }

    setIsSharing(true);
    transmitLocation(driverCoords, currentSpeed || 25, currentHeading);

    // Watch real GPS position continuously
    if (navigator.geolocation && hasLocationPermission) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const newLat = pos.coords.latitude;
          const newLng = pos.coords.longitude;
          const speed = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 30;
          let heading = pos.coords.heading ? Math.round(pos.coords.heading) : currentHeading;

          if (prevCoordsRef.current) {
            heading = Math.round(
              calculateBearing(
                prevCoordsRef.current.lat,
                prevCoordsRef.current.lng,
                newLat,
                newLng
              )
            );
          }
          prevCoordsRef.current = { lat: newLat, lng: newLng };

          setDriverCoords({ lat: newLat, lng: newLng });
          setCurrentSpeed(speed);
          setCurrentHeading(heading);
          transmitLocation({ lat: newLat, lng: newLng }, speed, heading);
        },
        (err) => {
          console.warn('GPS watch error:', err);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 }
      );
    }

    // Optional simulated vehicle progress for testing on stationary PCs
    if (isSimulatingMovement) {
      simulationIntervalRef.current = setInterval(() => {
        setDriverCoords((prev) => {
          if (!prev) return null;
          const deltaLat = 0.0003 + (Math.random() - 0.4) * 0.0001;
          const deltaLng = 0.0003 + (Math.random() - 0.4) * 0.0001;
          const newLat = prev.lat + deltaLat;
          const newLng = prev.lng + deltaLng;
          const heading = Math.round(calculateBearing(prev.lat, prev.lng, newLat, newLng));
          const speed = Math.floor(25 + Math.random() * 15);

          setCurrentHeading(heading);
          setCurrentSpeed(speed);
          transmitLocation({ lat: newLat, lng: newLng }, speed, heading);
          return { lat: newLat, lng: newLng };
        });
      }, 3000);
    }
  };

  // Stop Sharing Live Location
  const handleStopSharing = () => {
    setIsSharing(false);
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }

    if (driverCoords) {
      const busId = `driver-bus-${driverId.toLowerCase().trim()}`;
      const payload: LiveBusLocation = {
        id: busId,
        busNo: busNo.trim(),
        driverId: driverId.trim(),
        driverName: driverName.trim(),
        route: `${startingPoint.trim()} to ${endingPoint.trim()}`,
        startingPoint: startingPoint.trim(),
        endingPoint: endingPoint.trim(),
        stops,
        currentLat: driverCoords.lat,
        currentLng: driverCoords.lng,
        heading: currentHeading,
        speedKmh: 0,
        isSharing: false,
        stoppedByAdmin: false,
        updatedAt: Date.now()
      };
      updateDriverLocation(payload);
    }
  };

  const transmitLocation = (coords: { lat: number; lng: number }, speed: number, heading: number) => {
    const busId = `driver-bus-${driverId.toLowerCase().trim()}`;
    const payload: LiveBusLocation = {
      id: busId,
      busNo: busNo.trim(),
      driverId: driverId.trim(),
      driverName: driverName.trim(),
      route: `${startingPoint.trim()} to ${endingPoint.trim()}`,
      startingPoint: startingPoint.trim(),
      endingPoint: endingPoint.trim(),
      stops,
      currentLat: coords.lat,
      currentLng: coords.lng,
      previousLat: prevCoordsRef.current?.lat || coords.lat,
      previousLng: prevCoordsRef.current?.lng || coords.lng,
      heading,
      speedKmh: speed,
      isSharing: true,
      stoppedByAdmin: false,
      updatedAt: Date.now()
    };
    updateDriverLocation(payload);
    setLastSyncTime(Date.now());
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, []);

  // Prepare map data for driver's own screen
  const driverLiveBusObj: LiveBusLocation[] =
    driverCoords && busNo.trim()
      ? [
          {
            id: `driver-bus-${driverId.toLowerCase().trim()}`,
            busNo: busNo.trim(),
            driverId: driverId.trim(),
            driverName: driverName.trim(),
            route: `${startingPoint.trim() || 'Start'} to ${endingPoint.trim() || 'End'}`,
            startingPoint: startingPoint.trim(),
            endingPoint: endingPoint.trim(),
            stops,
            currentLat: driverCoords.lat,
            currentLng: driverCoords.lng,
            heading: currentHeading,
            speedKmh: currentSpeed,
            isSharing: true,
            updatedAt: Date.now()
          }
        ]
      : [];

  const driverUserLocation: UserLocation | null = driverCoords
    ? {
        lat: driverCoords.lat,
        lng: driverCoords.lng,
        address: 'Driver Current GPS'
      }
    : null;

  // 1. DRIVER LOGIN SCREEN - Empty inputs with clean labels
  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 space-y-6">
        <div className="flex items-center gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={onBack}
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
            title="Back to home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Driver Login</h1>
            <p className="text-xs text-slate-500">Sign in to broadcast your live bus location</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="text-center pb-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-2">
              <Bus className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Driver Authentication
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Driver ID / Badge No
              </label>
              <input
                type="text"
                required
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                placeholder="Enter your Driver ID"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Driver Name
              </label>
              <input
                type="text"
                required
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Security PIN / Password
              </label>
              <input
                type="password"
                required
                value={driverPin}
                onChange={(e) => setDriverPin(e.target.value)}
                placeholder="Enter PIN"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {loginError && <p className="text-xs text-rose-500 font-medium">{loginError}</p>}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-500 transition-colors shadow-sm"
            >
              Sign In & Open Route Setup
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. DRIVER ROUTE SETUP & LIVE BROADCAST SCREEN
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Header with Back button (<-) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            title="Go Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Driver Route & GPS Console</span>
              {isSharing && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-xs font-bold animate-pulse">
                  Live Broadcasting
                </span>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Driver: <span className="font-semibold text-slate-800 dark:text-slate-200">{driverName}</span> (ID: {driverId})
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            handleStopSharing();
            setIsLoggedIn(false);
          }}
          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
        >
          Sign Out
        </button>
      </div>

      {/* Location Permission Notification / Status */}
      {hasLocationPermission === false && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1 text-amber-800 dark:text-amber-200 flex-1">
            <p className="font-bold">Location Permission Required</p>
            <p>{permissionError || 'Please allow location permission in your browser to send your live bus location to commuters.'}</p>
            <button
              onClick={requestLocationPermission}
              className="mt-1 px-3 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px]"
            >
              Ask Location Permission
            </button>
          </div>
        </div>
      )}

      {/* Main Grid: Left Setup Form + Right Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form: Starting point, Ending point, dynamic Route Section, Start/Stop buttons */}
        <div className="lg:col-span-6 space-y-5">
          {/* Validation Alert */}
          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
              {validationError}
            </div>
          )}

          {/* Bus Details & Route Endpoints */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bus className="w-4 h-4 text-amber-600" />
              <span>Enter Bus & Route Details</span>
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                Bus Number *
              </label>
              <input
                type="text"
                required
                value={busNo}
                onChange={(e) => setBusNo(e.target.value)}
                disabled={isSharing}
                placeholder="e.g. Bus 101, Express 45"
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-75"
              />
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Starting Point (Origin) *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
                  <input
                    type="text"
                    required
                    value={startingPoint}
                    onChange={(e) => setStartingPoint(e.target.value)}
                    disabled={isSharing}
                    placeholder="Enter starting station, depot, or stop"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-75"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Ending Point (Destination) *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-500" />
                  <input
                    type="text"
                    required
                    value={endingPoint}
                    onChange={(e) => setEndingPoint(e.target.value)}
                    disabled={isSharing}
                    placeholder="Enter final destination, terminal, or stop"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-75"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Route Section: Added or Deleted by Driver (One route section for single place) */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Navigation className="w-4 h-4 text-blue-500" />
                <span>Route Stops Section</span>
              </h2>
              <span className="text-xs text-slate-400 font-semibold">{stops.length} Stops</span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add each stop on your route one by one below.
            </p>

            {/* Input to add single route stop */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newStopInput}
                onChange={(e) => setNewStopInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddStop())}
                placeholder="Enter stop name (e.g. Market Square)..."
                className="flex-1 px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddStop}
                className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold flex items-center gap-1.5 hover:opacity-90 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Stop</span>
              </button>
            </div>

            {/* List of stops with delete button */}
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {stops.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  No intermediate stops added yet. Type a stop name above to add.
                </p>
              ) : (
                stops.map((stop, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{stop}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteStop(idx)}
                      title="Delete this stop"
                      className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Start Sharing & Stop Buttons */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              {!isSharing ? (
                <button
                  type="button"
                  onClick={handleStartSharing}
                  className="flex-1 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-transform hover:scale-[1.01]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Sharing Live Location</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopSharing}
                  className="flex-1 py-3.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-transform hover:scale-[1.01]"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop Sharing Live Location</span>
                </button>
              )}
            </div>

            {/* Test Simulation Toggle */}
            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                Simulated Motion (if testing on stationary PC)
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSimulatingMovement}
                  onChange={(e) => setIsSimulatingMovement(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>

            {/* Telemetry info */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Speed</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white font-mono-numbers">
                  {isSharing ? currentSpeed : 0} km/h
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Heading</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white font-mono-numbers">
                  {currentHeading}&deg;
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Firebase State</span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1 mt-0.5">
                  <Radio className="w-3 h-3 animate-pulse" />
                  {isSharing ? 'Live' : 'Standby'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Map: Shows Driver's own location on map */}
        <div className="lg:col-span-6 flex flex-col min-h-[480px]">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col flex-1">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>Driver Live Map Location</span>
              </h2>
              {driverCoords ? (
                <span className="text-[11px] font-mono-numbers text-slate-500">
                  {driverCoords.lat.toFixed(4)}, {driverCoords.lng.toFixed(4)}
                </span>
              ) : (
                <button
                  onClick={requestLocationPermission}
                  className="text-xs text-amber-600 hover:underline font-semibold"
                >
                  Enable GPS
                </button>
              )}
            </div>

            <div className="flex-1 w-full relative min-h-[400px]">
              <LeafletMap
                userLocation={driverUserLocation}
                buses={driverLiveBusObj}
                selectedBusId={driverLiveBusObj[0]?.id || null}
                isDarkMode={isDarkMode}
                className="h-full min-h-[400px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Sending location to user and admin site via Firebase</span>
              <span>Updated: {lastSyncTime ? 'Just now' : 'Standby'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

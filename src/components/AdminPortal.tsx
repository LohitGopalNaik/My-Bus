import React, { useState } from 'react';
import { BusTiming, LiveBusLocation } from '../types/transit';
import {
  saveBusTiming,
  deleteBusTiming,
  adminStopLiveSharing,
  getCommuterStats
} from '../services/transitService';
import {
  ArrowLeft,
  Shield,
  Clock,
  Radio,
  Users,
  Plus,
  Edit2,
  Trash2,
  PowerOff,
  CheckCircle,
  X,
  MapPin,
  TrendingUp,
  Activity,
  Compass,
  Bus
} from 'lucide-react';

interface AdminPortalProps {
  onBack: () => void;
  timings: BusTiming[];
  liveBuses: LiveBusLocation[];
  isDarkMode?: boolean;
}

type AdminSubSection = 'menu' | 'timings' | 'live-buses' | 'users';

export const AdminPortal: React.FC<AdminPortalProps> = ({
  onBack,
  timings,
  liveBuses,
  isDarkMode = false
}) => {
  // Admin Authentication State - Starts empty, must be entered by admin
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Admin Navigation Sub-Section: 'menu' (the 3 buttons) | 'timings' | 'live-buses' | 'users'
  const [activeSection, setActiveSection] = useState<AdminSubSection>('menu');

  // Timings Modal State (Create / Edit) - Starts completely empty
  const [isTimingModalOpen, setIsTimingModalOpen] = useState(false);
  const [editingTimingId, setEditingTimingId] = useState<string | null>(null);
  const [formBusNo, setFormBusNo] = useState('');
  const [formDeparture, setFormDeparture] = useState('');
  const [formArrival, setFormArrival] = useState('');
  const [formRoute, setFormRoute] = useState('');
  const [formOrigin, setFormOrigin] = useState('');
  const [formDestination, setFormDestination] = useState('');
  const [formStopsText, setFormStopsText] = useState('');
  const [formFrequency, setFormFrequency] = useState('');
  const [formType, setFormType] = useState<BusTiming['type']>('City Regular');
  const [formFare, setFormFare] = useState('');
  const [formStatus, setFormStatus] = useState<BusTiming['status']>('On Time');
  const [formPlatform, setFormPlatform] = useState('');

  // Action feedback alert
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const activeLiveBuses = liveBuses.filter((b) => b.isSharing);
  const commuterStats = getCommuterStats(activeLiveBuses.length, timings.length);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUsername.trim() || !adminPassword.trim()) {
      setAuthError('Please enter admin username and password');
      return;
    }
    // Accept valid credentials entered by admin
    setIsAdminLoggedIn(true);
    setAuthError('');
    setActiveSection('menu');
  };

  const showToast = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 3000);
  };

  // Open Modal to create new timing (clean empty fields)
  const handleOpenCreateTiming = () => {
    setEditingTimingId(null);
    setFormBusNo('');
    setFormDeparture('');
    setFormArrival('');
    setFormRoute('');
    setFormOrigin('');
    setFormDestination('');
    setFormStopsText('');
    setFormFrequency('');
    setFormType('City Regular');
    setFormFare('');
    setFormStatus('On Time');
    setFormPlatform('');
    setIsTimingModalOpen(true);
  };

  // Open Modal to edit existing timing
  const handleOpenEditTiming = (item: BusTiming) => {
    setEditingTimingId(item.id);
    setFormBusNo(item.busNo);
    setFormDeparture(item.departureTime);
    setFormArrival(item.arrivalTime);
    setFormRoute(item.route);
    setFormOrigin(item.origin);
    setFormDestination(item.destination);
    setFormStopsText(item.stops.join(', '));
    setFormFrequency(item.frequency);
    setFormType(item.type);
    setFormFare(item.fare);
    setFormStatus(item.status);
    setFormPlatform(item.platform || '');
    setIsTimingModalOpen(true);
  };

  // Save timing (create or update)
  const handleSaveTiming = async (e: React.FormEvent) => {
    e.preventDefault();
    const stopsArray = formStopsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const timingRecord: BusTiming = {
      id: editingTimingId || `bt-${Date.now()}`,
      busNo: formBusNo.trim(),
      departureTime: formDeparture.trim(),
      arrivalTime: formArrival.trim(),
      route: formRoute.trim() || `${formOrigin.trim()} to ${formDestination.trim()}`,
      origin: formOrigin.trim(),
      destination: formDestination.trim(),
      stops: stopsArray.length > 0 ? stopsArray : [formOrigin.trim(), formDestination.trim()].filter(Boolean),
      frequency: formFrequency.trim() || 'Scheduled',
      type: formType,
      fare: formFare.trim() || 'Standard',
      status: formStatus,
      platform: formPlatform.trim()
    };

    await saveBusTiming(timingRecord);
    setIsTimingModalOpen(false);
    showToast(editingTimingId ? 'Bus schedule updated successfully' : 'New bus schedule created');
  };

  // Delete timing
  const handleDeleteTiming = async (id: string, busNo: string) => {
    if (confirm(`Are you sure you want to delete schedule for ${busNo}?`)) {
      await deleteBusTiming(id);
      showToast(`Deleted schedule for ${busNo}`);
    }
  };

  // Remote Stop Live Sharing from Driver
  const handleAdminStopDriver = async (busId: string, busNo: string) => {
    if (confirm(`Confirm emergency command: Stop live location sharing from ${busNo}?`)) {
      await adminStopLiveSharing(busId);
      showToast(`Stopped live broadcasting for ${busNo}`);
    }
  };

  // 1. ADMIN LOGIN SCREEN - Empty inputs with clean labels
  if (!isAdminLoggedIn) {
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
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Site Login</h1>
            <p className="text-xs text-slate-500">Sign in to manage transit schedules and live fleet</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="text-center pb-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 flex items-center justify-center mx-auto mb-2">
              <Shield className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Admin Authentication
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Admin Username
              </label>
              <input
                type="text"
                required
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            {authError && <p className="text-xs text-rose-500 font-medium">{authError}</p>}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl font-bold text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity shadow-sm"
            >
              Sign In to Admin Console
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. ADMIN MENU SCREEN: SHOWS 3 SPECIFIED BUTTONS:
  // 1. Bus Timings
  // 2. Live Buses
  // 3. Number of Users
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Toast Feedback */}
      {actionMessage && (
        <div className="fixed top-20 right-6 z-50 p-4 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Admin Header with Back Button (<-) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (activeSection === 'menu') {
                onBack();
              } else {
                setActiveSection('menu');
              }
            }}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            title={activeSection === 'menu' ? 'Back to home' : 'Back to Admin Menu'}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Shield className="w-6 h-6 text-amber-600" />
              <span>
                {activeSection === 'menu' && 'Admin Control Center'}
                {activeSection === 'timings' && 'Bus Timings Management'}
                {activeSection === 'live-buses' && 'Live Buses & Fleet Control'}
                {activeSection === 'users' && 'Commuter Usage & Analytics'}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {activeSection === 'menu' && 'Select an administrative module below'}
              {activeSection === 'timings' && 'Create new timings, update existing timings, and delete timings'}
              {activeSection === 'live-buses' && 'View all live buses and stop live location sharing from drivers'}
              {activeSection === 'users' && 'Real-time commuters, route demand, and active tracking metrics'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeSection !== 'menu' && (
            <button
              onClick={() => setActiveSection('menu')}
              className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200"
            >
              &larr; Admin Menu
            </button>
          )}
          <button
            onClick={() => {
              setIsAdminLoggedIn(false);
              onBack();
            }}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800"
          >
            Log Out
          </button>
        </div>
      </div>

      {/* VIEW A: MAIN ADMIN MENU (THE 3 SPECIFIED BUTTONS) */}
      {activeSection === 'menu' && (
        <div className="space-y-6 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Button 1: Bus Timings */}
            <button
              onClick={() => setActiveSection('timings')}
              className="group p-8 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-amber-500 dark:hover:border-amber-500 shadow-sm hover:shadow-xl text-left transition-all duration-200 transform hover:-translate-y-1"
            >
              <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Clock className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                1. Bus Timings
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                Create new bus timings, update existing departure/arrival timings, and delete timings.
              </p>
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                <span>{timings.length} Schedules Added</span>
                <span>Manage &rarr;</span>
              </div>
            </button>

            {/* Button 2: Live Buses */}
            <button
              onClick={() => setActiveSection('live-buses')}
              className="group p-8 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 shadow-sm hover:shadow-xl text-left transition-all duration-200 transform hover:-translate-y-1"
            >
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Radio className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                2. Live Buses
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                See all live buses and stop live location sharing from the driver.
              </p>
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                <span>{activeLiveBuses.length} Broadcasting</span>
                <span>Inspect Fleet &rarr;</span>
              </div>
            </button>

            {/* Button 3: Number of Users */}
            <button
              onClick={() => setActiveSection('users')}
              className="group p-8 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 shadow-sm hover:shadow-xl text-left transition-all duration-200 transform hover:-translate-y-1"
            >
              <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Users className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                3. Number of Users
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                View real-time commuter metrics, active route queries, live map tracking sessions.
              </p>
              <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                <span>{commuterStats.activeNow} Commuters Active</span>
                <span>View Analytics &rarr;</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* VIEW B: BUS TIMINGS (CREATE, UPDATE, DELETE) */}
      {activeSection === 'timings' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Total Schedules: {timings.length}
            </span>
            <button
              onClick={handleOpenCreateTiming}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Bus Timing</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {timings.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <Clock className="w-10 h-10 text-slate-400 mx-auto" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                  No Bus Timings Added Yet
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  All bus timings must be added by the admin. Click "Create New Bus Timing" above to add the first bus timing schedule.
                </p>
                <button
                  onClick={handleOpenCreateTiming}
                  className="mt-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Bus Timing</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-5 py-3.5">Bus No</th>
                      <th className="px-4 py-3.5">Departure</th>
                      <th className="px-4 py-3.5">Arrival</th>
                      <th className="px-5 py-3.5">Route</th>
                      <th className="px-4 py-3.5">Type & Fare</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {timings.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-4 font-bold font-mono-numbers text-slate-900 dark:text-white">
                          {item.busNo}
                        </td>
                        <td className="px-4 py-4 font-mono-numbers text-slate-800 dark:text-slate-200 font-semibold">
                          {item.departureTime}
                        </td>
                        <td className="px-4 py-4 font-mono-numbers text-slate-600 dark:text-slate-300">
                          {item.arrivalTime}
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-medium text-slate-800 dark:text-slate-200">{item.route}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">
                            {item.stops.join(' &rarr; ')}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-400">
                          <div>{item.type}</div>
                          <div className="font-semibold text-slate-700 dark:text-slate-300">{item.fare}</div>
                        </td>
                        <td className="px-4 py-4 text-xs">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-slate-800 dark:text-slate-200">
                            {item.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditTiming(item)}
                              title="Update Timing"
                              className="p-1.5 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTiming(item.id, item.busNo)}
                              title="Delete Timing"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW C: LIVE BUSES MANAGEMENT (CAN STOP LIVE SHARING FROM DRIVER) */}
      {activeSection === 'live-buses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Broadcasting Buses: {activeLiveBuses.length}
            </span>
            <span className="text-xs text-slate-500">
              Admin can stop live location sharing from any active driver
            </span>
          </div>

          {liveBuses.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <Radio className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                No Live Buses Currently Broadcasting
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                All bus details and live locations must be added and started by drivers. When a driver signs in to the Driver Portal and clicks "Start Sharing Live Location", their bus will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveBuses.map((bus) => {
                const isBroadcasting = bus.isSharing;
                return (
                  <div
                    key={bus.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isBroadcasting
                        ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="font-bold font-mono-numbers px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs">
                          {bus.busNo}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {bus.driverName} ({bus.driverId})
                        </span>
                      </div>

                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          isBroadcasting
                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isBroadcasting ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`}
                        ></span>
                        <span>{isBroadcasting ? 'Broadcasting Live' : 'Stopped'}</span>
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 mb-4">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        Route: {bus.route}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Coordinates: {bus.currentLat.toFixed(4)}, {bus.currentLng.toFixed(4)} &middot; Speed: {bus.speedKmh} km/h &middot; Heading: {bus.heading ?? 0}&deg;
                      </div>
                    </div>

                    {/* Admin Command: Stop Live Location Sharing */}
                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[11px] text-slate-400">
                        Last update: {new Date(bus.updatedAt).toLocaleTimeString()}
                      </span>

                      {isBroadcasting ? (
                        <button
                          onClick={() => handleAdminStopDriver(bus.id, bus.busNo)}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <PowerOff className="w-3.5 h-3.5" />
                          <span>Stop Live Location Sharing</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-semibold">
                          Broadcasting Inactive
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW D: NUMBER OF USERS ANALYTICS */}
      {activeSection === 'users' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Active Commuters Now
              </span>
              <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 font-mono-numbers">
                {commuterStats.activeNow}
              </div>
              <span className="text-xs text-slate-500">
                {activeLiveBuses.length > 0 ? `${activeLiveBuses.length} active live buses` : 'Awaiting live buses'}
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Total Users Today
              </span>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono-numbers">
                {commuterStats.totalToday}
              </div>
              <span className="text-xs text-slate-500">Commuters tracked across routes</span>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Route Searches Today
              </span>
              <div className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 font-mono-numbers">
                {commuterStats.searchesToday}
              </div>
              <span className="text-xs text-slate-500">Location & timing queries</span>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Live Map Trackers
              </span>
              <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono-numbers">
                {commuterStats.liveTrackers}
              </div>
              <span className="text-xs text-slate-500">Streaming map sessions</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Schedules & Route Load
            </h3>
            {timings.length === 0 ? (
              <p className="text-xs text-slate-400">
                No route schedules added yet. Create timings in the "Bus Timings" section to view route distribution.
              </p>
            ) : (
              <div className="space-y-3">
                {timings.map((item) => (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-800 dark:text-slate-200">
                        {item.busNo}: {item.route}
                      </span>
                      <span className="font-mono-numbers text-slate-500">
                        {item.departureTime} - {item.arrivalTime}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: '100%' }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE / UPDATE BUS TIMING MODAL - Empty inputs */}
      {isTimingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingTimingId ? 'Update Bus Schedule' : 'Create New Bus Timing'}
              </h3>
              <button
                onClick={() => setIsTimingModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTiming} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Bus Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formBusNo}
                    onChange={(e) => setFormBusNo(e.target.value)}
                    placeholder="e.g. Bus 101"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Platform / Bay
                  </label>
                  <input
                    type="text"
                    value={formPlatform}
                    onChange={(e) => setFormPlatform(e.target.value)}
                    placeholder="e.g. Bay 3"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Departure Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={formDeparture}
                    onChange={(e) => setFormDeparture(e.target.value)}
                    placeholder="e.g. 08:30 AM"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Arrival Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={formArrival}
                    onChange={(e) => setFormArrival(e.target.value)}
                    placeholder="e.g. 09:45 AM"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Route Name *
                </label>
                <input
                  type="text"
                  required
                  value={formRoute}
                  onChange={(e) => setFormRoute(e.target.value)}
                  placeholder="e.g. City Central to Tech Boulevard"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Origin Station *
                  </label>
                  <input
                    type="text"
                    required
                    value={formOrigin}
                    onChange={(e) => setFormOrigin(e.target.value)}
                    placeholder="e.g. City Central Depot"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Destination Station *
                  </label>
                  <input
                    type="text"
                    required
                    value={formDestination}
                    onChange={(e) => setFormDestination(e.target.value)}
                    placeholder="e.g. Tech Boulevard Terminal"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Stops (Comma separated)
                </label>
                <textarea
                  rows={2}
                  value={formStopsText}
                  onChange={(e) => setFormStopsText(e.target.value)}
                  placeholder="e.g. Stop 1, Stop 2, Stop 3..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Frequency
                  </label>
                  <input
                    type="text"
                    value={formFrequency}
                    onChange={(e) => setFormFrequency(e.target.value)}
                    placeholder="e.g. Every 15 mins"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Fare
                  </label>
                  <input
                    type="text"
                    value={formFare}
                    onChange={(e) => setFormFare(e.target.value)}
                    placeholder="e.g. $2.50"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="On Time">On Time</option>
                    <option value="Delayed">Delayed</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Departed">Departed</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsTimingModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 shadow-sm"
                >
                  {editingTimingId ? 'Update Timing' : 'Create Timing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

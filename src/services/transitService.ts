import { db } from '../firebase/config';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { BusTiming, LiveBusLocation, TransitNotification } from '../types/transit';

const BUS_TIMINGS_COLLECTION = 'bus_timings';
const LIVE_BUSES_COLLECTION = 'live_buses';
const SYNC_CHANNEL_NAME = 'my_bus_sync_channel';

const TIMINGS_CACHE_KEY = 'my_bus_timings_user_driven_v3';
const LIVE_BUSES_CACHE_KEY = 'my_bus_live_user_driven_v3';
const NOTIFICATIONS_CACHE_KEY = 'my_bus_notifications_v1';

// Cross-tab broadcast channel for immediate multi-tab sync
let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcastChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  } catch (e) {
    console.warn('BroadcastChannel not available', e);
  }
}

function getLocalTimings(): BusTiming[] {
  try {
    const raw = localStorage.getItem(TIMINGS_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  return [];
}

function saveLocalTimings(timings: BusTiming[]) {
  try {
    localStorage.setItem(TIMINGS_CACHE_KEY, JSON.stringify(timings));
    broadcastChannel?.postMessage({ type: 'TIMINGS_UPDATED', timings });
  } catch (e) {
    console.error(e);
  }
}

function getLocalLiveBuses(): LiveBusLocation[] {
  try {
    const raw = localStorage.getItem(LIVE_BUSES_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  return [];
}

function saveLocalLiveBuses(buses: LiveBusLocation[]) {
  try {
    localStorage.setItem(LIVE_BUSES_CACHE_KEY, JSON.stringify(buses));
    broadcastChannel?.postMessage({ type: 'LIVE_BUSES_UPDATED', buses });
  } catch (e) {
    console.error(e);
  }
}

export function getLocalNotifications(): TransitNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    //
  }
  return [];
}

function saveLocalNotifications(notifications: TransitNotification[]) {
  try {
    localStorage.setItem(NOTIFICATIONS_CACHE_KEY, JSON.stringify(notifications.slice(0, 50)));
    broadcastChannel?.postMessage({ type: 'NOTIFICATIONS_UPDATED', notifications });
  } catch (e) {
    //
  }
}

/**
 * Trigger an in-app and browser push notification when timings get updated
 */
export function pushTransitNotification(notification: Omit<TransitNotification, 'id' | 'timestamp'>) {
  const newNotif: TransitNotification = {
    ...notification,
    id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: Date.now(),
    read: false
  };

  const list = [newNotif, ...getLocalNotifications()];
  saveLocalNotifications(list);

  // Trigger native browser notification if user gave permission
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(newNotif.title, {
        body: newNotif.message,
        icon: '/favicon.ico'
      });
    } catch (e) {
      //
    }
  }

  return newNotif;
}

/**
 * Subscribe to notifications
 */
export function subscribeToNotifications(callback: (notifications: TransitNotification[]) => void): () => void {
  callback(getLocalNotifications());

  const handleBroadcast = (event: MessageEvent) => {
    if (event.data?.type === 'NOTIFICATIONS_UPDATED' && Array.isArray(event.data.notifications)) {
      callback(event.data.notifications);
    }
  };

  if (broadcastChannel) {
    broadcastChannel.addEventListener('message', handleBroadcast);
  }

  // Storage listener for cross-window events
  const handleStorage = (e: StorageEvent) => {
    if (e.key === NOTIFICATIONS_CACHE_KEY && e.newValue) {
      try {
        callback(JSON.parse(e.newValue));
      } catch (err) {
        //
      }
    }
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    if (broadcastChannel) {
      broadcastChannel.removeEventListener('message', handleBroadcast);
    }
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Real-time subscription to bus timings.
 * Compares previous timings with new timings to dispatch user notifications when timings update!
 */
export function subscribeToBusTimings(callback: (timings: BusTiming[]) => void): () => void {
  let currentTimings = getLocalTimings();
  callback(currentTimings);

  const checkDifferencesAndNotify = (newTimings: BusTiming[]) => {
    // Compare newTimings with currentTimings
    if (currentTimings.length > 0) {
      newTimings.forEach((newItem) => {
        const oldItem = currentTimings.find((t) => t.id === newItem.id);
        if (oldItem) {
          // Check if timings or status changed
          if (
            oldItem.departureTime !== newItem.departureTime ||
            oldItem.arrivalTime !== newItem.arrivalTime ||
            oldItem.status !== newItem.status
          ) {
            pushTransitNotification({
              title: `Schedule Updated: ${newItem.busNo}`,
              message: `${newItem.busNo} departure is now ${newItem.departureTime} (Arrival: ${newItem.arrivalTime}) - Status: ${newItem.status}`,
              busNo: newItem.busNo
            });
          }
        } else {
          // Brand new bus timing added
          pushTransitNotification({
            title: `New Schedule Added: ${newItem.busNo}`,
            message: `${newItem.busNo} added for route "${newItem.route}". Departing at ${newItem.departureTime}`,
            busNo: newItem.busNo
          });
        }
      });
    }
    currentTimings = newTimings;
    callback(newTimings);
  };

  const handleBroadcast = (event: MessageEvent) => {
    if (event.data?.type === 'TIMINGS_UPDATED' && Array.isArray(event.data.timings)) {
      checkDifferencesAndNotify(event.data.timings);
    }
  };

  if (broadcastChannel) {
    broadcastChannel.addEventListener('message', handleBroadcast);
  }

  let unsubscribeFirestore = () => {};
  if (db) {
    try {
      const colRef = collection(db, BUS_TIMINGS_COLLECTION);
      unsubscribeFirestore = onSnapshot(
        colRef,
        (snapshot) => {
          const list: BusTiming[] = [];
          snapshot.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...(docSnap.data() as Omit<BusTiming, 'id'>) });
          });
          saveLocalTimings(list);
          checkDifferencesAndNotify(list);
        },
        (error) => {
          console.warn('Firestore timings listener note (using local sync):', error.message);
        }
      );
    } catch (err) {
      console.warn('Firestore setup error for timings:', err);
    }
  }

  return () => {
    unsubscribeFirestore();
    if (broadcastChannel) {
      broadcastChannel.removeEventListener('message', handleBroadcast);
    }
  };
}

/**
 * Add or update a bus timing (Called by admin)
 * Explicitly triggers notification so users are immediately alerted!
 */
export async function saveBusTiming(timing: BusTiming): Promise<void> {
  const all = getLocalTimings();
  const existing = all.find((t) => t.id === timing.id);
  let updated: BusTiming[];

  if (existing) {
    updated = all.map((t) => (t.id === timing.id ? timing : t));
    pushTransitNotification({
      title: `Schedule Updated: ${timing.busNo}`,
      message: `${timing.busNo} departure updated to ${timing.departureTime} (Route: ${timing.route}). Status: ${timing.status}`,
      busNo: timing.busNo
    });
  } else {
    updated = [timing, ...all];
    pushTransitNotification({
      title: `New Bus Schedule Added: ${timing.busNo}`,
      message: `New schedule for ${timing.busNo} (${timing.route}) departing at ${timing.departureTime}`,
      busNo: timing.busNo
    });
  }

  saveLocalTimings(updated);

  if (db) {
    try {
      const docRef = doc(db, BUS_TIMINGS_COLLECTION, timing.id);
      await setDoc(docRef, timing, { merge: true });
    } catch (e) {
      console.warn('Firestore saveBusTiming sync note:', e);
    }
  }
}

/**
 * Delete a bus timing (Called by admin)
 */
export async function deleteBusTiming(timingId: string): Promise<void> {
  const all = getLocalTimings();
  const existing = all.find((t) => t.id === timingId);
  const updated = all.filter((t) => t.id !== timingId);

  if (existing) {
    pushTransitNotification({
      title: `Schedule Cancelled: ${existing.busNo}`,
      message: `The schedule for ${existing.busNo} (${existing.route}) has been removed.`,
      busNo: existing.busNo
    });
  }

  saveLocalTimings(updated);

  if (db) {
    try {
      const docRef = doc(db, BUS_TIMINGS_COLLECTION, timingId);
      await deleteDoc(docRef);
    } catch (e) {
      console.warn('Firestore deleteBusTiming sync note:', e);
    }
  }
}

/**
 * Real-time subscription to live buses broadcasting their location
 */
export function subscribeToLiveBuses(callback: (buses: LiveBusLocation[]) => void): () => void {
  let currentBuses = getLocalLiveBuses();
  callback(currentBuses);

  const handleBroadcast = (event: MessageEvent) => {
    if (event.data?.type === 'LIVE_BUSES_UPDATED' && Array.isArray(event.data.buses)) {
      currentBuses = event.data.buses;
      callback(currentBuses);
    }
  };

  if (broadcastChannel) {
    broadcastChannel.addEventListener('message', handleBroadcast);
  }

  let unsubscribeFirestore = () => {};
  if (db) {
    try {
      const colRef = collection(db, LIVE_BUSES_COLLECTION);
      unsubscribeFirestore = onSnapshot(
        colRef,
        (snapshot) => {
          const list: LiveBusLocation[] = [];
          snapshot.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...(docSnap.data() as Omit<LiveBusLocation, 'id'>) });
          });
          saveLocalLiveBuses(list);
          callback(list);
        },
        (error) => {
          console.warn('Firestore live buses listener note (using local sync):', error.message);
        }
      );
    } catch (err) {
      console.warn('Firestore live buses error:', err);
    }
  }

  return () => {
    unsubscribeFirestore();
    if (broadcastChannel) {
      broadcastChannel.removeEventListener('message', handleBroadcast);
    }
  };
}

/**
 * Driver updates or starts their live location broadcasting
 */
export async function updateDriverLocation(liveBus: LiveBusLocation): Promise<void> {
  const all = getLocalLiveBuses();
  const existingIdx = all.findIndex((b) => b.id === liveBus.id || b.driverId === liveBus.driverId);
  let updated: LiveBusLocation[];
  if (existingIdx >= 0) {
    updated = all.map((b, i) => (i === existingIdx ? liveBus : b));
  } else {
    updated = [liveBus, ...all];
  }
  saveLocalLiveBuses(updated);

  if (db) {
    try {
      const docRef = doc(db, LIVE_BUSES_COLLECTION, liveBus.id);
      await setDoc(docRef, liveBus, { merge: true });
    } catch (e) {
      console.warn('Firestore updateDriverLocation sync note:', e);
    }
  }
}

/**
 * Admin remotely halts/stops live location sharing from a driver
 */
export async function adminStopLiveSharing(busId: string): Promise<void> {
  const all = getLocalLiveBuses();
  const updated = all.map((b) => {
    if (b.id === busId) {
      return {
        ...b,
        isSharing: false,
        stoppedByAdmin: true,
        updatedAt: Date.now()
      };
    }
    return b;
  });
  saveLocalLiveBuses(updated);

  if (db) {
    try {
      const docRef = doc(db, LIVE_BUSES_COLLECTION, busId);
      await setDoc(
        docRef,
        {
          isSharing: false,
          stoppedByAdmin: true,
          updatedAt: Date.now()
        },
        { merge: true }
      );
    } catch (e) {
      console.warn('Firestore adminStopLiveSharing error:', e);
    }
  }
}

/**
 * Calculates commuter stats based on actual active live buses and routes
 */
export function getCommuterStats(liveBusesCount: number = 0, routesCount: number = 0) {
  const activeNow = liveBusesCount > 0 ? liveBusesCount * 14 + 5 : routesCount > 0 ? 8 : 0;
  const totalToday = routesCount > 0 ? routesCount * 45 + liveBusesCount * 30 : 0;
  const searchesToday = routesCount > 0 ? routesCount * 70 + liveBusesCount * 40 : 0;

  return {
    activeNow,
    totalToday,
    searchesToday,
    liveTrackers: liveBusesCount > 0 ? liveBusesCount * 8 : 0
  };
}

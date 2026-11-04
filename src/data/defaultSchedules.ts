import { BusTiming, LiveBusLocation } from '../types/transit';

// All bus details, timings, and live locations must be added by the driver or admin.
// Default pre-filled lists are empty.
export const INITIAL_BUS_TIMINGS: BusTiming[] = [];

export const INITIAL_LIVE_BUSES: LiveBusLocation[] = [];

export const DEMO_DRIVERS: { id: string; name: string; busAssigned: string; badge: string }[] = [];

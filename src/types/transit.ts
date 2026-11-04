export interface Stop {
  id: string;
  name: string;
  timeEstimate?: string;
  lat?: number;
  lng?: number;
}

export interface BusTiming {
  id: string;
  busNo: string;
  departureTime: string;
  arrivalTime: string;
  route: string;
  origin: string;
  destination: string;
  stops: string[];
  frequency: string;
  type: 'Express' | 'City Regular' | 'Rapid Metro Feeder' | 'Night Owl';
  fare: string;
  status: 'On Time' | 'Delayed' | 'Departed' | 'Scheduled';
  platform?: string;
}

export interface LiveBusLocation {
  id: string;
  busNo: string;
  driverId: string;
  driverName: string;
  route: string;
  startingPoint: string;
  endingPoint: string;
  stops: string[];
  currentLat: number;
  currentLng: number;
  previousLat?: number;
  previousLng?: number;
  heading?: number; // degrees 0-360
  speedKmh: number;
  isSharing: boolean;
  stoppedByAdmin?: boolean;
  updatedAt: number; // timestamp
}

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  address?: string;
}

export interface TransitNotification {
  id: string;
  title: string;
  message: string;
  busNo?: string;
  timestamp: number;
  read?: boolean;
}

export type AppMode = 'user' | 'driver' | 'admin';
export type PassengerView = 'home' | 'timings' | 'track';
export type OperationsView = 'driver' | 'admin';
export type AppView = 'user-home' | 'user-timings' | 'user-track' | 'driver' | 'admin';

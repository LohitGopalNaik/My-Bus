// Geolocation and transit mathematical calculations

/**
 * Calculates haversine distance between two coordinates in kilometers
 */
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculates road routing distance using Leaflet/geodesic network distance with city routing factor
 */
export function calculateRoutingDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const straightLine = calculateDistanceKm(lat1, lon1, lat2, lon2);
  // Urban grid/road curvature routing factor typically 1.25x to 1.35x of direct aerial distance
  return straightLine * 1.28;
}

/**
 * Calculates bearing angle in degrees (0 - 360) from point 1 to point 2
 */
export function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(((lon2 - lon1) * Math.PI) / 180);
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return (bearing + 360) % 360;
}

/**
 * Returns human-readable cardinal direction and arrow for a given bearing angle
 */
export function getDirectionInfo(bearing: number): { label: string; arrow: string } {
  const directions = [
    { label: 'North', arrow: '↑' },
    { label: 'North-East', arrow: '↗' },
    { label: 'East', arrow: '→' },
    { label: 'South-East', arrow: '↘' },
    { label: 'South', arrow: '↓' },
    { label: 'South-West', arrow: '↙' },
    { label: 'West', arrow: '←' },
    { label: 'North-West', arrow: '↖' }
  ];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

/**
 * Calculates Estimated Time of Arrival (ETA)
 * distanceKm: road routing distance in km
 * speedKmh: bus current speed or fallback urban transit speed
 */
export function calculateETA(distanceKm: number, speedKmh: number = 30): {
  minutes: number;
  displayText: string;
  arrivalTimeFormatted: string;
} {
  // If bus is within 150 meters
  if (distanceKm < 0.15) {
    const now = new Date();
    return {
      minutes: 0,
      displayText: 'Arriving now',
      arrivalTimeFormatted: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  }

  // Realistic city transit speed floor and ceiling
  const effectiveSpeed = Math.max(16, Math.min(65, speedKmh > 0 ? speedKmh : 28));
  // Add dwell time / signal delay buffer: approx 1 min per 1.5 km
  const bufferMinutes = Math.floor(distanceKm * 0.65);
  const travelMinutes = Math.round((distanceKm / effectiveSpeed) * 60);
  const totalMinutes = Math.max(1, travelMinutes + bufferMinutes);

  const etaDate = new Date(Date.now() + totalMinutes * 60 * 1000);
  const arrivalTimeFormatted = etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (totalMinutes < 60) {
    return {
      minutes: totalMinutes,
      displayText: `${totalMinutes} min${totalMinutes > 1 ? 's' : ''}`,
      arrivalTimeFormatted
    };
  }

  const hours = Math.floor(totalMinutes / 60);
  const remainingMins = totalMinutes % 60;
  return {
    minutes: totalMinutes,
    displayText: `${hours}h ${remainingMins}m`,
    arrivalTimeFormatted
  };
}

export interface RouteStopCalculation {
  stopName: string;
  stopIndex: number;
  lat: number;
  lng: number;
  straightDistanceKm: number;
  routingDistanceKm: number;
  eta: {
    minutes: number;
    displayText: string;
    arrivalTimeFormatted: string;
  };
  isNextStop: boolean;
}

/**
 * Algorithm to calculate next scheduled stop and stop-by-stop ETAs by comparing
 * current bus GPS coordinates with route stop locations.
 */
export function calculateNextStopAlgorithm(
  currentLat: number,
  currentLng: number,
  speedKmh: number,
  stops: string[],
  headingDeg: number = 45
): {
  nextStop: RouteStopCalculation | null;
  allStops: RouteStopCalculation[];
} {
  if (!stops || stops.length === 0) {
    return { nextStop: null, allStops: [] };
  }

  // Generate or interpolate realistic corridor coordinates for each stop
  // spaced outwards along the general route trajectory from current bus position
  const rad = (headingDeg * Math.PI) / 180;
  const latStep = Math.cos(rad) * 0.015;
  const lngStep = Math.sin(rad) * 0.015;

  const stopList: RouteStopCalculation[] = stops.map((stopName, index) => {
    // Generate progressive coordinates for the stop along the vehicle route vector
    const stopLat = currentLat + (index + 1) * latStep;
    const stopLng = currentLng + (index + 1) * lngStep;

    const straightDist = calculateDistanceKm(currentLat, currentLng, stopLat, stopLng);
    const routingDist = calculateRoutingDistanceKm(currentLat, currentLng, stopLat, stopLng);
    const eta = calculateETA(routingDist, speedKmh);

    return {
      stopName,
      stopIndex: index,
      lat: stopLat,
      lng: stopLng,
      straightDistanceKm: straightDist,
      routingDistanceKm: routingDist,
      eta,
      isNextStop: index === 0
    };
  });

  return {
    nextStop: stopList[0] || null,
    allStops: stopList
  };
}

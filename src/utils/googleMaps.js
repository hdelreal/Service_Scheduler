import { getAppointmentService } from './services';

const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
export const MAPS_ENABLED = Boolean(API_KEY);

// Used when Google can't answer: no API key, a failed request, or a booking without a
// Google address
export const DEFAULT_TRAVEL_MINUTES = 30;

const TIMEOUT_MS = 15000;

async function post(url, fieldMask, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': API_KEY,
        'X-Goog-FieldMask': fieldMask,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Google Maps request failed (${response.status})`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

// A place is { address, placeId }; placeId is null for addresses typed by hand.
export async function searchPlaces(input) {
  const data = await post(
    'https://places.googleapis.com/v1/places:autocomplete',
    'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text',
    { input }
  );
  return (data.suggestions ?? [])
    .filter((s) => s.placePrediction)
    .map(({ placePrediction }) => ({
      address: placePrediction.text.text,
      placeId: placePrediction.placeId,
    }));
}

async function getTravelMinutes(from, to, departure) {
  try {
    return await askTravelMinutes(from, to, departure);
  } catch (e) {
    console.warn('Google travel time failed, using the default', e);
    return DEFAULT_TRAVEL_MINUTES;
  }
}

async function askTravelMinutes(from, to, departure) {
  if (!from || !to) return DEFAULT_TRAVEL_MINUTES;
  if (from.placeId ? from.placeId === to.placeId : from.address === to.address) return 0;
  if (!MAPS_ENABLED || !from.placeId || !to.placeId) return DEFAULT_TRAVEL_MINUTES;

  const data = await post(
    'https://routes.googleapis.com/directions/v2:computeRoutes',
    'routes.duration',
    {
      origin: { placeId: from.placeId },
      destination: { placeId: to.placeId },
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE',
      // Google rejects past departures; without one it uses the current traffic.
      ...(departure > new Date() ? { departureTime: departure.toISOString() } : {}),
    }
  );
  const duration = data.routes?.[0]?.duration; // e.g. "1260s"
  // No drivable route: the two bookings can't share a day.
  return duration ? Math.ceil(parseFloat(duration) / 60) : Infinity;
}

function toDate(dateStr, minutes) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 0, minutes);
}

// Driving minutes between a new booking's place and each of the day's appointments:
// { [appointmentId]: { fromAppointment, toAppointment } }
export async function getTravelTimes(place, dayAppointments) {
  const entries = await Promise.all(
    dayAppointments.map(async (appt) => {
      const start = appt.startHour * 60 + appt.startMin;
      const end = start + getAppointmentService(appt).duration;
      const [fromAppointment, toAppointment] = await Promise.all([
        getTravelMinutes(appt.place, place, toDate(appt.date, end)),
        // The trip there happens shortly before it starts.
        getTravelMinutes(place, appt.place, toDate(appt.date, start - DEFAULT_TRAVEL_MINUTES)),
      ]);
      return [appt.id, { fromAppointment, toAppointment }];
    })
  );
  return Object.fromEntries(entries);
}

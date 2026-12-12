import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTravelTimes } from './googleMaps';

// Travel times between `place` and the appointments on `date`.
// `travel` is null until they are known, so times are never offered too early.
export function useTravelTimes(place, date, appointments) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const request = useMemo(
    () =>
      place && date
        ? { place, attempt, appointments: appointments.filter((a) => a.date === date) }
        : null,
    [place, date, appointments, attempt]
  );

  useEffect(() => {
    if (!request) return undefined;
    let cancelled = false;
    getTravelTimes(request.place, request.appointments).then(
      (travel) => !cancelled && setResult({ request, travel }),
      (error) => {
        console.warn('Failed to get travel times', error);
        if (!cancelled) setResult({ request, failed: true });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [request]);

  const current = result && result.request === request ? result : null;
  return {
    travel: current?.travel ?? null,
    travelFailed: Boolean(current?.failed),
    retryTravel: useCallback(() => setAttempt((n) => n + 1), []),
  };
}

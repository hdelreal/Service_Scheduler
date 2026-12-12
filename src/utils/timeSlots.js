import { getAppointmentService, getPeriodsForDate, isDateOpen } from './services';

export const SLOT_STEP = 30; // minutes
export const DAY_MINUTES = 24 * 60;

// Local calendar date as YYYY-MM-DD (toISOString would give the UTC date).
export function toDateStr(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatTime(hour, min) {
  const h = hour % 24;
  const period = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${min.toString().padStart(2, '0')} ${period}`;
}

export function formatMinutes(total) {
  return formatTime(Math.floor(total / 60), total % 60);
}

// Start times on a date. A period's end is the last time a service can start, so
// the service may finish after it, but never after midnight.
export function generateTimeSlots(service, dateStr) {
  const starts = new Set(); // back-to-back periods share a start time
  getPeriodsForDate(service, dateStr).forEach(({ start, end }) => {
    const lastStart = Math.min(end, DAY_MINUTES - service.duration);
    for (let t = start; t <= lastStart; t += SLOT_STEP) starts.add(t);
  });
  return [...starts]
    .sort((a, b) => a - b)
    .map((t) => ({ hour: Math.floor(t / 60), min: t % 60, label: formatMinutes(t) }));
}

// Check if a proposed appointment conflicts with existing ones on the same date,
// including the drive between them (see getTravelTimes). Without `travel`, only
// the appointments themselves are compared.
export function hasConflict(
  existingAppointments,
  date,
  startHour,
  startMin,
  durationMinutes,
  travel = {}
) {
  const proposedStart = startHour * 60 + startMin;
  const proposedEnd = proposedStart + durationMinutes;

  return existingAppointments.some((appt) => {
    if (appt.date !== date) return false;
    const apptStart = appt.startHour * 60 + appt.startMin;
    const apptEnd = apptStart + getAppointmentService(appt).duration;
    const { fromAppointment = 0, toAppointment = 0 } = travel[appt.id] ?? {};
    return proposedStart < apptEnd + fromAppointment && proposedEnd + toAppointment > apptStart;
  });
}

export function isSlotAvailable(service, appointments, dateStr, slot, travel) {
  const now = new Date();
  const today = toDateStr(now);
  if (dateStr < today || !isDateOpen(service, dateStr)) return false;
  if (
    dateStr === today &&
    slot.hour * 60 + slot.min <= now.getHours() * 60 + now.getMinutes()
  ) {
    return false;
  }
  return !hasConflict(appointments, dateStr, slot.hour, slot.min, service.duration, travel);
}

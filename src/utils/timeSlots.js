export const MASSAGE_TYPES = {
  relaxing: {
    id: 'relaxing',
    name: 'Relaxing Massage',
    duration: 90, // minutes
    color: '#7C3AED',
    emoji: '🧘',
    description: 'A gentle, soothing massage to relieve stress and promote relaxation.',
  },
  full: {
    id: 'full',
    name: 'Full Body Massage',
    duration: 120, // minutes
    color: '#2563EB',
    emoji: '💆',
    description: 'A comprehensive deep-tissue massage covering the entire body.',
  },
};

// Generate time slots from 8:00 AM to 8:00 PM in 30-min increments
export function generateTimeSlots() {
  const slots = [];
  for (let hour = 8; hour <= 20; hour++) {
    for (let min = 0; min < 60; min += 30) {
      if (hour === 20 && min > 0) break;
      const label = formatTime(hour, min);
      slots.push({ hour, min, label });
    }
  }
  return slots;
}

export function formatTime(hour, min) {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${displayHour}:${min.toString().padStart(2, '0')} ${period}`;
}

// Check if a proposed appointment conflicts with existing ones on the same date
export function hasConflict(existingAppointments, date, startHour, startMin, durationMinutes) {
  const proposedStart = startHour * 60 + startMin;
  const proposedEnd = proposedStart + durationMinutes;

  return existingAppointments.some((appt) => {
    if (appt.date !== date) return false;
    const apptStart = appt.startHour * 60 + appt.startMin;
    const apptEnd = apptStart + MASSAGE_TYPES[appt.type].duration;
    return proposedStart < apptEnd && proposedEnd > apptStart;
  });
}

// Get unavailable slots for a given date
export function getUnavailableSlots(existingAppointments, date) {
  const unavailable = new Set();
  const dayAppointments = existingAppointments.filter((a) => a.date === date);

  dayAppointments.forEach((appt) => {
    const start = appt.startHour * 60 + appt.startMin;
    const end = start + MASSAGE_TYPES[appt.type].duration;
    // Mark every 30-min slot that overlaps
    for (let t = start; t < end; t += 30) {
      unavailable.add(`${Math.floor(t / 60)}:${t % 60}`);
    }
  });

  return unavailable;
}

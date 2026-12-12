// A service:
// {
//   id, name, description, emoji, color,
//   duration,        minutes
//   cost,            number, or null when no price has been set
//   upfrontPercent,  part of the cost to pay once a booking is accepted (0 = none)
//   periods,         [{ days, start, end }] weekly bookable hours: weekdays
//                    (0 = Sunday) and times in minutes from midnight;
//                    end is the last time a booking can start
//   blockedDates,    ['YYYY-MM-DD'] single days closed despite the periods
// }

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DEFAULT_PERIODS = [
  { days: [1, 2, 3, 4, 5], start: 10 * 60, end: 20 * 60 },
  { days: [6], start: 10 * 60, end: 14 * 60 },
];

export const DEFAULT_SERVICES = [
  {
    id: 'relaxing',
    name: 'Relaxing Massage',
    duration: 90,
    cost: null,
    color: '#7C3AED',
    emoji: '🧘',
    description: 'A gentle, soothing massage to relieve stress and promote relaxation.',
    blockedDates: [],
    periods: DEFAULT_PERIODS,
  },
  {
    id: 'full',
    name: 'Full Body Massage',
    duration: 120,
    cost: null,
    color: '#2563EB',
    emoji: '💆',
    description: 'A comprehensive deep-tissue massage covering the entire body.',
    blockedDates: [],
    periods: DEFAULT_PERIODS,
  },
];

export const SERVICE_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DB2777', '#0891B2'];

// Bookings keep a copy of the service as it was when booked, so editing or
// removing a service never changes existing bookings.
export function snapshotService({ name, emoji, color, duration, cost, upfrontPercent }) {
  return { name, emoji, color, duration, cost, upfrontPercent };
}

export const DEFAULT_UPFRONT_PERCENT = 50;

export function getUpfrontPercent({ upfrontPercent }) {
  return upfrontPercent ?? DEFAULT_UPFRONT_PERCENT;
}

export function describeUpfront(service) {
  const percent = getUpfrontPercent(service);
  if (service.cost == null) return `${percent}% of the price. Ask the massager for the amount.`;
  const amount = Math.round(service.cost * percent) / 100;
  return `${formatCost(amount)} (${percent}% of ${formatCost(service.cost)})`;
}

export function getAppointmentService(appointment) {
  return (
    appointment.service ||
    // Bookings made before services were editable only stored the type id.
    DEFAULT_SERVICES.find((s) => s.id === appointment.type) || {
      name: 'Massage',
      emoji: '💆',
      color: '#6B7280',
      duration: 60,
      cost: null,
    }
  );
}

export function getWeekday(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).getDay();
}

export function getPeriodsForDate({ periods }, dateStr) {
  const weekday = getWeekday(dateStr);
  return periods.filter((p) => p.days.includes(weekday));
}

export function isDateOpen(service, dateStr) {
  return (
    !service.blockedDates.includes(dateStr) && getPeriodsForDate(service, dateStr).length > 0
  );
}

// Services saved before periods had days applied every period to all open weekdays.
export function migrateService(service) {
  if (service.blockedDates) return service;
  const { closedWeekdays = [], dateOverrides = {}, ...rest } = service;
  const days = WEEKDAYS.map((_, i) => i).filter((d) => !closedWeekdays.includes(d));
  return {
    ...rest,
    periods: service.periods.map((p) => ({ ...p, days })),
    blockedDates: Object.keys(dateOverrides).filter((date) => !dateOverrides[date]),
  };
}

// [1, 2, 3, 4, 5] -> 'Mon – Fri', [1, 3] -> 'Mon, Wed'
export function formatDays(days) {
  const runs = [];
  [1, 2, 3, 4, 5, 6, 0].forEach((day, position) => {
    if (!days.includes(day)) return;
    const run = runs[runs.length - 1];
    if (run && run.lastPosition === position - 1) {
      run.names.push(WEEKDAYS[day]);
      run.lastPosition = position;
    } else {
      runs.push({ names: [WEEKDAYS[day]], lastPosition: position });
    }
  });
  return runs
    .map(({ names }) =>
      names.length > 2 ? `${names[0]} – ${names[names.length - 1]}` : names.join(', ')
    )
    .join(', ');
}

export function formatCost(cost) {
  if (cost == null) return 'Price not set';
  return `$${Number.isInteger(cost) ? cost : cost.toFixed(2)}`;
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} h` : '', rest ? `${rest} min` : ''].filter(Boolean).join(' ');
}

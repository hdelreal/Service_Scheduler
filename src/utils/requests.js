import { getAppointmentService } from './services';
import { formatTime } from './timeSlots';

// appointment.status is 'pending', 'accepted' or 'declined'. Bookings made before
// staff had to accept them have no status and count as accepted.
export const isBookingPending = (appointment) => appointment.status === 'pending';
export const isBookingDeclined = (appointment) => appointment.status === 'declined';
export const isBookingAccepted = (appointment) =>
  !isBookingPending(appointment) && !isBookingDeclined(appointment);

// A client's request on an accepted booking, stored as appointment.request:
// {
//   type,     'change' | 'remove'
//   status,   'pending' | 'declined' (approved requests are applied and cleared)
//   changes,  new booking fields, for 'change' only
// }

export function isRequestPending(appointment) {
  return appointment.request?.status === 'pending';
}

// Whether staff have something to answer on this booking
export function needsAnswer(appointment) {
  return isBookingPending(appointment) || isRequestPending(appointment);
}

// Short status shown on cards and panels, or '' when there is nothing to say
export function getStatusLabel(appointment) {
  if (isBookingPending(appointment)) return '⏳ Waiting for acceptance';
  if (isBookingDeclined(appointment)) return 'Booking declined';
  if (!appointment.request) return appointment.status === 'accepted' ? '✅ Accepted' : '';
  const { type, status } = appointment.request;
  const name = type === 'remove' ? 'Removal' : 'Change';
  return status === 'pending' ? `⏳ ${name} requested` : `${name} declined`;
}

export function describeBooking(booking) {
  return `${getAppointmentService(booking).name}, ${booking.date} at ${formatTime(
    booking.startHour,
    booking.startMin
  )}`;
}

// Every booking that occupies time, including the new times asked for in pending
// change requests: they are held so that approving one can't cause a conflict.
export function getBusyAppointments(appointments) {
  return appointments.filter((a) => !isBookingDeclined(a)).flatMap((a) =>
    isRequestPending(a) && a.request.type === 'change'
      ? [a, { ...a, ...a.request.changes, id: `${a.id}:requested` }]
      : [a]
  );
}

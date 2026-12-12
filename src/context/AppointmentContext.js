import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { deleteProof, saveProof } from '../utils/proofStorage';
import { describeBooking, isBookingPending, isRequestPending } from '../utils/requests';
import { loadAppointments, saveAppointments } from '../utils/storage';
import { STAFF, useNotifications } from './NotificationsContext';

const AppointmentContext = createContext();

const PROOF_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

// Deleting an old file must never undo the action that made it unnecessary.
async function discardProof(proof) {
  if (!proof) return;
  try {
    await deleteProof(proof.key);
  } catch (e) {
    console.warn('Failed to delete payment proof', e);
  }
}

export function AppointmentProvider({ children }) {
  const { notify } = useNotifications();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  // Always the newest list, so slow actions (uploads) don't overwrite newer changes
  const latest = useRef([]);

  useEffect(() => {
    loadAppointments().then((data) => {
      latest.current = data;
      setAppointments(data);
      setLoading(false);
    });
  }, []);

  const actions = useMemo(() => {
    const find = (id) => latest.current.find((a) => a.id === id);

    const persist = async (updated) => {
      latest.current = updated;
      setAppointments(updated);
      await saveAppointments(updated);
    };

    const updateAppointment = (id, changes) =>
      persist(latest.current.map((a) => (a.id === id ? { ...a, ...changes } : a)));

    const remove = async (appointment) => {
      await persist(latest.current.filter((a) => a.id !== appointment.id));
      await discardProof(appointment.proof);
    };

    return {
      updateAppointment,

      // New bookings wait for staff to accept or decline them.
      addAppointment: async (appointment) => {
        await persist([...latest.current, { ...appointment, status: 'pending' }]);
        await notify(
          STAFF,
          `${appointment.clientName} booked ${describeBooking(appointment)}.`,
          appointment.id
        );
      },

      acceptBooking: async (id) => {
        const appointment = find(id);
        if (!appointment || !isBookingPending(appointment)) return;
        await updateAppointment(id, { status: 'accepted' });
        await notify(
          appointment.clientId,
          `Your booking was accepted: ${describeBooking(appointment)}.`,
          id
        );
      },

      declineBooking: async (id) => {
        const appointment = find(id);
        if (!appointment || !isBookingPending(appointment)) return;
        await updateAppointment(id, { status: 'declined' });
        await notify(
          appointment.clientId,
          `Your booking was declined: ${describeBooking(appointment)}.`,
          id
        );
      },

      // Staff cancel any booking directly.
      cancelByStaff: async (id) => {
        const appointment = find(id);
        if (!appointment) return;
        await remove(appointment);
        await notify(
          appointment.clientId,
          `The massager cancelled ${describeBooking(appointment)}.`,
          id
        );
      },

      // Clients can drop a booking themselves only while it isn't accepted.
      withdrawBooking: async (id) => {
        const appointment = find(id);
        if (!appointment) return;
        await remove(appointment);
        if (isBookingPending(appointment)) {
          await notify(
            STAFF,
            `${appointment.clientName} withdrew ${describeBooking(appointment)}.`,
            id
          );
        }
      },

      // Once accepted, clients ask for changes and removals.
      requestRemoval: async (id) => {
        const appointment = find(id);
        if (!appointment) return;
        await updateAppointment(id, { request: { type: 'remove', status: 'pending' } });
        await notify(
          STAFF,
          `${appointment.clientName} asked to remove ${describeBooking(appointment)}.`,
          id
        );
      },

      requestChange: async (id, changes) => {
        const appointment = find(id);
        if (!appointment) return;
        await updateAppointment(id, { request: { type: 'change', status: 'pending', changes } });
        await notify(
          STAFF,
          `${appointment.clientName} asked to change ${describeBooking(appointment)}.`,
          id
        );
      },

      withdrawRequest: (id) => updateAppointment(id, { request: null }),

      declineRequest: async (id) => {
        const appointment = find(id);
        if (!appointment || !isRequestPending(appointment)) return;
        const { request } = appointment;
        await updateAppointment(id, { request: { ...request, status: 'declined' } });
        await notify(
          appointment.clientId,
          `Your ${request.type === 'remove' ? 'removal' : 'change'} request was declined. Still booked: ${describeBooking(appointment)}.`,
          id
        );
      },

      approveRequest: async (id) => {
        const appointment = find(id);
        if (!appointment || !isRequestPending(appointment)) return;
        const { request } = appointment;
        if (request.type === 'remove') {
          await remove(appointment);
          await notify(
            appointment.clientId,
            `Your removal was approved: ${describeBooking(appointment)}.`,
            id
          );
        } else {
          await updateAppointment(id, { ...request.changes, request: null });
          await notify(
            appointment.clientId,
            `Your change was approved: ${describeBooking(find(id))}.`,
            id
          );
        }
      },

      // Rejects if the file can't be stored, leaving any previous proof in place.
      attachProof: async (id, asset) => {
        const key = `proof-${id}-${Date.now()}.${PROOF_EXTENSIONS[asset.mimeType]}`;
        await saveProof(key, asset);
        const appointment = find(id);
        if (!appointment) {
          await discardProof({ key });
          throw new Error('This booking is no longer available.');
        }
        await updateAppointment(id, {
          proof: { key, name: asset.name, mimeType: asset.mimeType },
        });
        await discardProof(appointment.proof);
        await notify(
          STAFF,
          `${appointment.clientName} sent a payment proof for ${describeBooking(appointment)}.`,
          id
        );
      },
    };
  }, [notify]);

  return (
    <AppointmentContext.Provider value={{ appointments, loading, ...actions }}>
      {children}
    </AppointmentContext.Provider>
  );
}

export function useAppointments() {
  const context = useContext(AppointmentContext);
  if (!context) {
    throw new Error('useAppointments must be used within AppointmentProvider');
  }
  return context;
}

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { loadNotifications, saveNotifications } from '../utils/storage';
import { useAuth } from './AuthContext';

// In-app notifications, shown on the home screen until dismissed:
// { id, to, text, appointmentId }, where `to` is a user id or STAFF.
// They stay on this device: reaching someone else's phone needs a backend.

export const STAFF = 'staff';

const NotificationsContext = createContext();

export function NotificationsProvider({ children }) {
  const { user, isStaff } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const latest = useRef([]);

  const update = useCallback((updated) => {
    latest.current = updated;
    setNotifications(updated);
  }, []);

  useEffect(() => {
    loadNotifications().then((stored) => update([...latest.current, ...stored]));
  }, [update]);

  const notify = useCallback(async (to, text, appointmentId) => {
    if (!to) return; // bookings made before accounts have no client
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    update([{ id, to, text, appointmentId }, ...latest.current]);
    await saveNotifications(latest.current);
  }, [update]);

  const dismiss = useCallback(async (id) => {
    update(latest.current.filter((n) => n.id !== id));
    await saveNotifications(latest.current);
  }, [update]);

  const recipient = isStaff ? STAFF : user?.id;

  return (
    <NotificationsContext.Provider
      value={{
        notifications: recipient ? notifications.filter((n) => n.to === recipient) : [],
        notify,
        dismiss,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return context;
}

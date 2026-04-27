import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loadAppointments, saveAppointments } from '../utils/storage';

const AppointmentContext = createContext();

export function AppointmentProvider({ children }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAppointments().then((data) => {
      setAppointments(data);
      setLoading(false);
    });
  }, []);

  const persist = useCallback(async (updated) => {
    setAppointments(updated);
    await saveAppointments(updated);
  }, []);

  const addAppointment = useCallback(async (appointment) => {
    const updated = [...appointments, appointment];
    await persist(updated);
  }, [appointments, persist]);

  const removeAppointment = useCallback(async (id) => {
    const updated = appointments.filter((a) => a.id !== id);
    await persist(updated);
  }, [appointments, persist]);

  const updateAppointment = useCallback(async (id, changes) => {
    const updated = appointments.map((a) =>
      a.id === id ? { ...a, ...changes } : a
    );
    await persist(updated);
  }, [appointments, persist]);

  return (
    <AppointmentContext.Provider
      value={{
        appointments,
        loading,
        addAppointment,
        removeAppointment,
        updateAppointment,
      }}
    >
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

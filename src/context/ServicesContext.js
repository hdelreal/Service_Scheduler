import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as storage from '../utils/storage';
import { DEFAULT_SERVICES, migrateService } from '../utils/services';

const ServicesContext = createContext();

export function ServicesProvider({ children }) {
  const [services, setServices] = useState([]);
  const [paymentDetails, setPaymentDetails] = useState('');
  const [servicesLoading, setServicesLoading] = useState(true);

  useEffect(() => {
    storage.loadPaymentDetails().then(setPaymentDetails);
    storage.loadServices().then((data) => {
      // null means never saved; an empty list means every service was removed.
      setServices(data ? data.map(migrateService) : DEFAULT_SERVICES);
      setServicesLoading(false);
    });
  }, []);

  const persist = useCallback(async (updated) => {
    setServices(updated);
    await storage.saveServices(updated);
  }, []);

  // Adds the service, or replaces the existing one with the same id
  const saveService = useCallback(async (service) => {
    const exists = services.some((s) => s.id === service.id);
    await persist(
      exists
        ? services.map((s) => (s.id === service.id ? service : s))
        : [...services, service]
    );
  }, [services, persist]);

  const removeService = useCallback(async (id) => {
    await persist(services.filter((s) => s.id !== id));
  }, [services, persist]);

  const savePaymentDetails = useCallback(async (details) => {
    setPaymentDetails(details);
    await storage.savePaymentDetails(details);
  }, []);

  return (
    <ServicesContext.Provider
      value={{
        services,
        servicesLoading,
        saveService,
        removeService,
        paymentDetails,
        savePaymentDetails,
      }}
    >
      {children}
    </ServicesContext.Provider>
  );
}

export function useServices() {
  const context = useContext(ServicesContext);
  if (!context) {
    throw new Error('useServices must be used within ServicesProvider');
  }
  return context;
}

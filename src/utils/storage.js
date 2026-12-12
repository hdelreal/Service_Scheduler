import AsyncStorage from '@react-native-async-storage/async-storage';

const APPOINTMENTS_KEY = '@massage_appointments';
const SERVICES_KEY = '@massage_services';
const PAYMENT_DETAILS_KEY = '@massage_payment_details';
const NOTIFICATIONS_KEY = '@massage_notifications';

async function load(key, fallback) {
  try {
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : fallback;
  } catch (e) {
    console.error(`Failed to load ${key}`, e);
    return fallback;
  }
}

async function save(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to save ${key}`, e);
  }
}

export const loadAppointments = () => load(APPOINTMENTS_KEY, []);
export const saveAppointments = (appointments) => save(APPOINTMENTS_KEY, appointments);

// Resolves to null when services have never been saved
export const loadServices = () => load(SERVICES_KEY, null);
export const saveServices = (services) => save(SERVICES_KEY, services);

export const loadPaymentDetails = () => load(PAYMENT_DETAILS_KEY, '');
export const savePaymentDetails = (details) => save(PAYMENT_DETAILS_KEY, details);

export const loadNotifications = () => load(NOTIFICATIONS_KEY, []);
export const saveNotifications = (notifications) => save(NOTIFICATIONS_KEY, notifications);

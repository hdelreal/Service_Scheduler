import AsyncStorage from '@react-native-async-storage/async-storage';

const APPOINTMENTS_KEY = '@massage_appointments';

export async function loadAppointments() {
  try {
    const json = await AsyncStorage.getItem(APPOINTMENTS_KEY);
    return json ? JSON.parse(json) : [];
  } catch (e) {
    console.error('Failed to load appointments', e);
    return [];
  }
}

export async function saveAppointments(appointments) {
  try {
    await AsyncStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(appointments));
  } catch (e) {
    console.error('Failed to save appointments', e);
  }
}

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppointmentProvider } from './src/context/AppointmentContext';
import HomeScreen from './src/screens/HomeScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import AppointmentDetailScreen from './src/screens/AppointmentDetailScreen';

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: '#7C3AED' },
  headerTintColor: '#FFF',
  headerTitleStyle: { fontWeight: '700' },
  contentStyle: { backgroundColor: '#F8F7FF' },
};

export default function App() {
  return (
    <AppointmentProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <Stack.Navigator screenOptions={screenOptions}>
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ title: '💆 My Massages' }}
          />
          <Stack.Screen
            name="Schedule"
            component={ScheduleScreen}
            options={{ title: 'Book a Massage' }}
          />
          <Stack.Screen
            name="AppointmentDetail"
            component={AppointmentDetailScreen}
            options={{ title: 'Appointment Details' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </AppointmentProvider>
  );
}

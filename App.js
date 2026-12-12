import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppointmentProvider } from './src/context/AppointmentContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { NotificationsProvider } from './src/context/NotificationsContext';
import { ServicesProvider } from './src/context/ServicesContext';
import SignInModal from './src/components/SignInModal';
import HomeScreen from './src/screens/HomeScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import AppointmentDetailScreen from './src/screens/AppointmentDetailScreen';
import ServicesScreen from './src/screens/ServicesScreen';
import ServiceFormScreen from './src/screens/ServiceFormScreen';

const Stack = createNativeStackNavigator();

function TopMenu() {
  const { isLoggedIn, authLoading, openSignIn, logout } = useAuth();

  if (authLoading) return null;

  return (
    <TouchableOpacity
      style={styles.headerButton}
      onPress={isLoggedIn ? logout : openSignIn}
      activeOpacity={0.8}
      accessibilityRole="button"
    >
      <Text style={styles.headerButtonText}>{isLoggedIn ? 'Logout' : 'Sign in'}</Text>
    </TouchableOpacity>
  );
}

const screenOptions = {
  headerStyle: { backgroundColor: '#7C3AED' },
  headerTintColor: '#FFF',
  headerTitleStyle: { fontWeight: '700' },
  contentStyle: { backgroundColor: '#F8F7FF' },
};

export default function App() {
  return (
    <AuthProvider>
      <ServicesProvider>
        <NotificationsProvider>
          <AppointmentProvider>
            <NavigationContainer>
              <StatusBar style="light" />
              <Stack.Navigator
                screenOptions={{
                  ...screenOptions,
                  headerRight: () => <TopMenu />,
                }}
              >
                <Stack.Screen
                  name="Home"
                  component={HomeScreen}
                  options={{ title: '💆 My Massages' }}
                />
                <Stack.Screen
                  name="Schedule"
                  component={ScheduleScreen}
                  options={({ route }) => ({
                  title: route.params?.changeId ? 'Change Service' : 'Book a Massage',
                })}
                />
                <Stack.Screen
                  name="AppointmentDetail"
                  component={AppointmentDetailScreen}
                  options={{ title: 'Appointment Details' }}
                />
                <Stack.Screen
                  name="Services"
                  component={ServicesScreen}
                  options={{ title: 'Services' }}
                />
                <Stack.Screen
                  name="ServiceForm"
                  component={ServiceFormScreen}
                  options={({ route }) => ({
                    title: route.params?.id ? 'Edit Service' : 'Add Service',
                  })}
                />
              </Stack.Navigator>
            </NavigationContainer>
            <SignInModal />
          </AppointmentProvider>
        </NotificationsProvider>
      </ServicesProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  headerButton: {
    backgroundColor: '#FFF',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 10,
  },
  headerButtonText: {
    color: '#7C3AED',
    fontSize: 12,
    fontWeight: '700',
  },
});

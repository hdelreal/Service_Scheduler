import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useAppointments } from '../context/AppointmentContext';
import { useAuth } from '../context/AuthContext';
import { useServices } from '../context/ServicesContext';
import AddressPicker from '../components/AddressPicker';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import { describeBooking, getBusyAppointments } from '../utils/requests';
import { formatCost, formatDuration, snapshotService } from '../utils/services';
import { generateTimeSlots, isSlotAvailable } from '../utils/timeSlots';
import { useTravelTimes } from '../utils/useTravelTimes';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export default function ScheduleScreen({ route, navigation }) {
  const { appointments, addAppointment, requestChange } = useAppointments();
  const { user, isClient, isStaff } = useAuth();

  const { services, servicesLoading } = useServices();

  // Set when the client is asking to change one of their bookings
  const changeId = route.params?.changeId;
  const changing = appointments.find((a) => a.id === changeId && a.clientId === user?.id);

  // The booking being changed doesn't block its own new time
  const busy = useMemo(
    () => getBusyAppointments(appointments.filter((a) => a.id !== changeId)),
    [appointments, changeId]
  );

  const [selectedId, setSelectedId] = useState(changing?.type ?? null);
  const [place, setPlace] = useState(changing?.place ?? null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const service = services.find((s) => s.id === selectedId);
  const timeSlots = useMemo(
    () => (service && selectedDate ? generateTimeSlots(service, selectedDate) : []),
    [service, selectedDate]
  );

  const { travel, travelFailed, retryTravel } = useTravelTimes(place, selectedDate, busy);
  const availableSlots = travel
    ? timeSlots.filter((slot) =>
        isSlotAvailable(service, busy, selectedDate, slot, travel)
      )
    : [];

  // Travel is only looked up for the chosen day, so the calendar ignores it.
  const isDayAvailable = (dateStr) =>
    generateTimeSlots(service, dateStr).some((slot) =>
      isSlotAvailable(service, busy, dateStr, slot)
    );

  const handleConfirm = async () => {
    if (!travel || !isSlotAvailable(service, busy, selectedDate, selectedSlot, travel)) {
      setSelectedSlot(null);
      Alert.alert('Time unavailable', 'That time is no longer available. Please pick another.');
      return;
    }

    const booking = {
      type: service.id,
      service: snapshotService(service),
      date: selectedDate,
      startHour: selectedSlot.hour,
      startMin: selectedSlot.min,
      place,
      location: place.address,
    };

    if (changing) {
      await requestChange(changing.id, booking);
      Alert.alert('Request sent', 'Your booking will change once the massager approves it.');
    } else {
      await addAppointment({
        id: generateId(),
        clientId: user.id,
        clientName: user.name,
        ...booking,
        details: '',
        paymentMethod: '',
        createdAt: new Date().toISOString(),
      });
      Alert.alert(
        'Booking sent',
        `${describeBooking(booking)}\nWe will let you know when the massager answers.`
      );
    }
    navigation.goBack();
  };

  if (!isClient) {
    return (
      <View style={styles.lockedContainer}>
        <Text style={styles.lockedEmoji}>🔒</Text>
        <Text style={styles.lockedTitle}>
          {isStaff ? 'Booking is for clients' : 'Sign in to book a massage'}
        </Text>
        <Text style={styles.lockedText}>
          {isStaff
            ? 'Go back to see the bookings your clients have made.'
            : 'New appointments are unavailable until you sign in.'}
        </Text>
      </View>
    );
  }

  if (changeId && !changing) {
    return (
      <View style={styles.lockedContainer}>
        <Text style={styles.lockedText}>This booking is no longer available.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {changing ? (
        <Text style={styles.travelNote}>
          Current booking: {describeBooking(changing)}. It stays as it is until the massager
          approves the change.
        </Text>
      ) : null}

      {/* Step 1: Massage Type */}
      <Text style={styles.stepLabel}>1. Choose massage type</Text>
      <View style={styles.typeRow}>
        {services.map((type) => {
          const active = selectedId === type.id;
          return (
            <TouchableOpacity
              key={type.id}
              style={[
                styles.typeCard,
                active && { borderColor: type.color, backgroundColor: type.color + '10' },
              ]}
              onPress={() => {
                setSelectedId(type.id);
                setSelectedDate(null);
                setSelectedSlot(null);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.typeEmoji}>{type.emoji}</Text>
              <Text style={[styles.typeName, active && { color: type.color }]}>
                {type.name}
              </Text>
              <Text style={styles.typeDuration}>
                {formatDuration(type.duration)} · {formatCost(type.cost)}
              </Text>
              <Text style={styles.typeDesc} numberOfLines={2}>
                {type.description}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {!servicesLoading && services.length === 0 ? (
        <Text style={styles.lockedText}>No services are available right now.</Text>
      ) : null}

      {/* Step 2: Address */}
      {service ? (
        <>
          <Text style={styles.stepLabel}>2. Where should we go?</Text>
          <AddressPicker
            place={place}
            onChange={(newPlace) => {
              setPlace(newPlace);
              setSelectedSlot(null);
            }}
          />
        </>
      ) : null}

      {/* Step 3: Date */}
      {service && place ? (
        <>
          <Text style={styles.stepLabel}>3. Pick a date</Text>
          <AvailabilityCalendar
            key={service.id}
            isAvailable={isDayAvailable}
            selectedDate={selectedDate}
            onPressDay={(dateStr) => {
              setSelectedDate(dateStr);
              setSelectedSlot(null);
            }}
          />
        </>
      ) : null}

      {/* Step 4: Time */}
      {service && place && selectedDate ? (
        <>
          <Text style={styles.stepLabel}>4. Select a time</Text>
          {travelFailed ? (
            <TouchableOpacity onPress={retryTravel} accessibilityRole="button">
              <Text style={styles.travelError}>Could not check travel times. Tap to try again.</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.travelNote}>
              {!travel
                ? 'Checking travel times…'
                : availableSlots.length === 0
                ? 'No times left for this address on this day. Please pick another date.'
                : 'Times allow for the drive between appointments.'}
            </Text>
          )}
          <View style={styles.slotGrid}>
            {(travel ? timeSlots : []).map((slot) => {
              const available = availableSlots.includes(slot);
              const active =
                selectedSlot &&
                selectedSlot.hour === slot.hour &&
                selectedSlot.min === slot.min;
              return (
                <TouchableOpacity
                  key={slot.label}
                  style={[
                    styles.slotChip,
                    !available && styles.slotUnavailable,
                    active && styles.slotActive,
                  ]}
                  disabled={!available}
                  onPress={() => setSelectedSlot(slot)}
                >
                  <Text
                    style={[
                      styles.slotText,
                      !available && styles.slotTextUnavailable,
                      active && styles.slotTextActive,
                    ]}
                  >
                    {slot.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : null}

      {/* Confirm */}
      {service && place && selectedDate && selectedSlot ? (
        <View style={styles.summaryBox}>
          <Text style={styles.summaryTitle}>Your Selection</Text>
          <Text style={styles.summaryText}>
            {service.emoji} {service.name}
          </Text>
          <Text style={styles.summaryText}>
            📍 {place.address}
          </Text>
          <Text style={styles.summaryText}>
            📅 {selectedDate} at {selectedSlot.label}
          </Text>
          <Text style={styles.summaryText}>
            ⏱ {formatDuration(service.duration)}
          </Text>
          <Text style={styles.summaryText}>💰 {formatCost(service.cost)}</Text>
          <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
            <Text style={styles.confirmText}>
              {changing ? 'Send Change Request' : 'Confirm Booking'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { padding: 16 },
  stepLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E1B4B',
    marginTop: 20,
    marginBottom: 12,
  },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  typeCard: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  typeEmoji: { fontSize: 36, marginBottom: 8 },
  typeName: { fontSize: 14, fontWeight: '700', color: '#1E1B4B', textAlign: 'center' },
  typeDuration: { fontSize: 12, color: '#7C3AED', fontWeight: '600', marginTop: 4 },
  typeDesc: { fontSize: 11, color: '#9CA3AF', textAlign: 'center', marginTop: 6 },
  travelNote: { fontSize: 13, color: '#6B7280', marginBottom: 12 },
  travelError: { fontSize: 13, color: '#DC2626', fontWeight: '600', marginBottom: 12 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  slotUnavailable: { backgroundColor: '#FEE2E2', borderColor: '#FECACA' },
  slotActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  slotText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  slotTextUnavailable: { color: '#D1D5DB', textDecorationLine: 'line-through' },
  slotTextActive: { color: '#FFF' },
  summaryBox: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    marginTop: 24,
    borderWidth: 2,
    borderColor: '#7C3AED',
  },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: '#7C3AED', marginBottom: 10 },
  summaryText: { fontSize: 14, color: '#374151', marginBottom: 4 },
  lockedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8F7FF',
  },
  lockedEmoji: { fontSize: 56, marginBottom: 12 },
  lockedTitle: { fontSize: 20, fontWeight: '800', color: '#1E1B4B', marginBottom: 8 },
  lockedText: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20 },
  confirmBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  confirmText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});

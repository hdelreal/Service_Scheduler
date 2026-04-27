import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { useAppointments } from '../context/AppointmentContext';
import {
  MASSAGE_TYPES,
  generateTimeSlots,
  hasConflict,
  getUnavailableSlots,
  formatTime,
} from '../utils/timeSlots';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function getNextDays(count) {
  const days = [];
  const today = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      dateStr: d.toISOString().split('T')[0],
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      monthName: d.toLocaleDateString('en-US', { month: 'short' }),
      isToday: i === 0,
    });
  }
  return days;
}

export default function ScheduleScreen({ navigation }) {
  const { appointments, addAppointment } = useAppointments();

  const [selectedType, setSelectedType] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const days = useMemo(() => getNextDays(14), []);
  const timeSlots = useMemo(() => generateTimeSlots(), []);

  const unavailableSlots = useMemo(() => {
    if (!selectedDate) return new Set();
    return getUnavailableSlots(appointments, selectedDate);
  }, [appointments, selectedDate]);

  const isSlotAvailable = (slot) => {
    if (!selectedType || !selectedDate) return true;
    const key = `${slot.hour}:${slot.min}`;
    if (unavailableSlots.has(key)) return false;
    return !hasConflict(
      appointments,
      selectedDate,
      slot.hour,
      slot.min,
      MASSAGE_TYPES[selectedType].duration
    );
  };

  const handleConfirm = async () => {
    if (!selectedType || !selectedDate || !selectedSlot) {
      Alert.alert('Missing Info', 'Please select a massage type, date, and time.');
      return;
    }

    const appointment = {
      id: generateId(),
      type: selectedType,
      date: selectedDate,
      startHour: selectedSlot.hour,
      startMin: selectedSlot.min,
      details: '',
      location: '',
      paymentMethod: '',
      createdAt: new Date().toISOString(),
    };

    await addAppointment(appointment);
    Alert.alert(
      'Booked! 🎉',
      `${MASSAGE_TYPES[selectedType].name}\n${selectedDate} at ${selectedSlot.label}`,
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Step 1: Massage Type */}
      <Text style={styles.stepLabel}>1. Choose massage type</Text>
      <View style={styles.typeRow}>
        {Object.values(MASSAGE_TYPES).map((type) => {
          const active = selectedType === type.id;
          return (
            <TouchableOpacity
              key={type.id}
              style={[
                styles.typeCard,
                active && { borderColor: type.color, backgroundColor: type.color + '10' },
              ]}
              onPress={() => {
                setSelectedType(type.id);
                setSelectedSlot(null);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.typeEmoji}>{type.emoji}</Text>
              <Text style={[styles.typeName, active && { color: type.color }]}>
                {type.name}
              </Text>
              <Text style={styles.typeDuration}>
                {type.duration / 60} {type.duration / 60 === 1 ? 'hour' : 'hours'}{' '}
                {type.duration % 60 > 0 ? `${type.duration % 60} min` : ''}
              </Text>
              <Text style={styles.typeDesc} numberOfLines={2}>
                {type.description}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Step 2: Date */}
      <Text style={styles.stepLabel}>2. Pick a date</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dateRow}
      >
        {days.map((day) => {
          const active = selectedDate === day.dateStr;
          return (
            <TouchableOpacity
              key={day.dateStr}
              style={[styles.dateChip, active && styles.dateChipActive]}
              onPress={() => {
                setSelectedDate(day.dateStr);
                setSelectedSlot(null);
              }}
            >
              <Text style={[styles.dateDayName, active && styles.dateTextActive]}>
                {day.isToday ? 'Today' : day.dayName}
              </Text>
              <Text style={[styles.dateDayNum, active && styles.dateTextActive]}>
                {day.dayNum}
              </Text>
              <Text style={[styles.dateMonth, active && styles.dateTextActive]}>
                {day.monthName}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Step 3: Time */}
      {selectedDate && selectedType ? (
        <>
          <Text style={styles.stepLabel}>3. Select a time</Text>
          <View style={styles.slotGrid}>
            {timeSlots.map((slot) => {
              const available = isSlotAvailable(slot);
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
      {selectedType && selectedDate && selectedSlot ? (
        <View style={styles.summaryBox}>
          <Text style={styles.summaryTitle}>Your Selection</Text>
          <Text style={styles.summaryText}>
            {MASSAGE_TYPES[selectedType].emoji} {MASSAGE_TYPES[selectedType].name}
          </Text>
          <Text style={styles.summaryText}>
            📅 {selectedDate} at {selectedSlot.label}
          </Text>
          <Text style={styles.summaryText}>
            ⏱ {MASSAGE_TYPES[selectedType].duration} minutes
          </Text>
          <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
            <Text style={styles.confirmText}>Confirm Booking</Text>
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
  typeRow: { flexDirection: 'row', gap: 12 },
  typeCard: {
    flex: 1,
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
  dateRow: { paddingVertical: 4, gap: 8 },
  dateChip: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    minWidth: 68,
  },
  dateChipActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  dateDayName: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
  dateDayNum: { fontSize: 20, fontWeight: '800', color: '#1E1B4B', marginVertical: 2 },
  dateMonth: { fontSize: 11, color: '#9CA3AF' },
  dateTextActive: { color: '#FFF' },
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
  confirmBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  confirmText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});

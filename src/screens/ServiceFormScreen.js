import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import { useAuth } from '../context/AuthContext';
import { useServices } from '../context/ServicesContext';
import {
  DEFAULT_PERIODS,
  SERVICE_COLORS,
  WEEKDAYS,
  formatDays,
  DEFAULT_UPFRONT_PERCENT,
  getUpfrontPercent,
  getPeriodsForDate,
  isDateOpen,
} from '../utils/services';
import { DAY_MINUTES, SLOT_STEP, formatMinutes } from '../utils/timeSlots';

function validate({ name, description, duration, cost, upfrontPercent, periods }) {
  if (!name) return 'Enter the kind of service.';
  if (!description) return 'Enter a description.';
  if (!Number.isInteger(duration) || duration <= 0) {
    return 'Enter the time spent as a whole number of minutes.';
  }
  if (!Number.isFinite(cost) || cost < 0) return 'Enter a valid cost.';
  if (!Number.isInteger(upfrontPercent) || upfrontPercent < 0 || upfrontPercent > 100) {
    return 'Enter the upfront payment as a whole number from 0 to 100.';
  }
  if (periods.length === 0) return 'Add at least one period of available hours.';
  if (periods.some((p) => p.days.length === 0)) return 'Choose the days for every period.';
  if (periods.some((p) => p.start + duration > DAY_MINUTES)) {
    return 'The service must be able to finish before midnight in every period.';
  }
  for (let i = 0; i < periods.length; i++) {
    for (let j = i + 1; j < periods.length; j++) {
      const a = periods[i];
      const b = periods[j];
      const sharedDays = a.days.filter((d) => b.days.includes(d));
      if (sharedDays.length && a.start < b.end && b.start < a.end) {
        return `Two periods overlap on ${formatDays(sharedDays)}.`;
      }
    }
  }
  return '';
}

function TimeStepper({ label, value, min, max, onChange }) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperRow}>
        <TouchableOpacity
          style={styles.stepBtn}
          disabled={value - SLOT_STEP < min}
          onPress={() => onChange(value - SLOT_STEP)}
          accessibilityRole="button"
          accessibilityLabel={`${label} earlier`}
        >
          <Text style={styles.stepText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.stepValue}>{formatMinutes(value)}</Text>
        <TouchableOpacity
          style={styles.stepBtn}
          disabled={value + SLOT_STEP > max}
          onPress={() => onChange(value + SLOT_STEP)}
          accessibilityRole="button"
          accessibilityLabel={`${label} later`}
        >
          <Text style={styles.stepText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ServiceFormScreen({ route, navigation }) {
  const { isStaff } = useAuth();
  const { services, saveService } = useServices();
  const existing = services.find((s) => s.id === route.params?.id);

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [duration, setDuration] = useState(existing ? String(existing.duration) : '');
  const [cost, setCost] = useState(existing?.cost != null ? String(existing.cost) : '');
  const [upfront, setUpfront] = useState(
    String(existing ? getUpfrontPercent(existing) : DEFAULT_UPFRONT_PERCENT)
  );
  const [periods, setPeriods] = useState(existing?.periods ?? DEFAULT_PERIODS);
  const [blockedDates, setBlockedDates] = useState(existing?.blockedDates ?? []);
  const [error, setError] = useState('');

  if (!isStaff) {
    return (
      <View style={styles.center}>
        <Text style={styles.hint}>Sign in as a massager or admin to manage services.</Text>
      </View>
    );
  }

  const toggleDate = (dateStr) =>
    setBlockedDates(
      blockedDates.includes(dateStr)
        ? blockedDates.filter((d) => d !== dateStr)
        : [...blockedDates, dateStr]
    );

  const updatePeriod = (index, changes) =>
    setPeriods(periods.map((p, i) => (i === index ? { ...p, ...changes } : p)));

  const togglePeriodDay = (index, day) => {
    const { days } = periods[index];
    updatePeriod(index, {
      days: days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    });
  };

  // A new period starts with the days that have no hours yet
  const addPeriod = () =>
    setPeriods([
      ...periods,
      {
        days: WEEKDAYS.map((_, day) => day).filter(
          (day) => !periods.some((p) => p.days.includes(day))
        ),
        start: 10 * 60,
        end: 20 * 60,
      },
    ]);

  const handleSave = async () => {
    const values = {
      name: name.trim(),
      description: description.trim(),
      duration: Number(duration),
      cost: cost.trim() ? Number(cost.trim().replace(',', '.')) : NaN,
      upfrontPercent: upfront.trim() ? Number(upfront) : NaN,
      periods,
    };
    const problem = validate(values);
    setError(problem);
    if (problem) return;

    await saveService({
      id: existing?.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
      emoji: existing?.emoji ?? '💆',
      color: existing?.color ?? SERVICE_COLORS[services.length % SERVICE_COLORS.length],
      blockedDates,
      ...values,
    });
    navigation.goBack();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Kind of service</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        accessibilityLabel="Kind of service"
        placeholder="e.g. Hot Stone Massage"
        placeholderTextColor="#9CA3AF"
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={description}
        onChangeText={setDescription}
        accessibilityLabel="Description"
        placeholder="What the service includes"
        placeholderTextColor="#9CA3AF"
        multiline
        textAlignVertical="top"
      />

      <View style={styles.row}>
        <View style={styles.column}>
          <Text style={styles.label}>Time spent (min)</Text>
          <TextInput
            style={styles.input}
            value={duration}
            onChangeText={setDuration}
            accessibilityLabel="Time spent"
            placeholder="60"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
          />
        </View>
        <View style={styles.column}>
          <Text style={styles.label}>Cost ($)</Text>
          <TextInput
            style={styles.input}
            value={cost}
            onChangeText={setCost}
            accessibilityLabel="Cost"
            placeholder="0.00"
            placeholderTextColor="#9CA3AF"
            keyboardType="decimal-pad"
          />
        </View>
      </View>

      <Text style={styles.label}>Upfront payment (% of cost)</Text>
      <TextInput
        style={styles.input}
        value={upfront}
        onChangeText={setUpfront}
        accessibilityLabel="Upfront payment"
        placeholder="0 for none"
        placeholderTextColor="#9CA3AF"
        keyboardType="number-pad"
      />

      <Text style={styles.label}>Working hours</Text>
      <Text style={styles.hint}>Choose the days each period applies to. The last booking is the latest time a client can
        start, so the service may finish after it.</Text>
      {periods.map((period, index) => (
        <View key={index} style={styles.period}>
          <View style={styles.days}>
            {WEEKDAYS.map((name, day) => {
              const active = period.days.includes(day);
              return (
                <TouchableOpacity
                  key={name}
                  style={[styles.dayChip, active && styles.dayChipActive]}
                  onPress={() => togglePeriodDay(index, day)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  aria-checked={active}
                  accessibilityLabel={`Period ${index + 1} ${name}`}
                >
                  <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                    {name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.periodTimes}>
            <TimeStepper
              label="First booking"
              value={period.start}
              min={0}
              max={period.end - SLOT_STEP}
              onChange={(start) => updatePeriod(index, { start })}
            />
            <TimeStepper
              label="Last booking"
              value={period.end}
              min={period.start + SLOT_STEP}
              max={DAY_MINUTES}
              onChange={(end) => updatePeriod(index, { end })}
            />
            <TouchableOpacity
              onPress={() => setPeriods(periods.filter((_, i) => i !== index))}
              accessibilityRole="button"
              accessibilityLabel={`Remove period ${index + 1}`}
              hitSlop={10}
            >
              <Text style={styles.removePeriod}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
      <TouchableOpacity style={styles.addPeriod} onPress={addPeriod} accessibilityRole="button">
        <Text style={styles.addPeriodText}>+ Add period</Text>
      </TouchableOpacity>

      <Text style={[styles.label, styles.calendarLabel]}>Calendar</Text>
      <Text style={styles.hint}>
        Open days follow the working hours above. Tap one to close it, for example for a holiday.
      </Text>
      <AvailabilityCalendar
        isAvailable={(dateStr) => isDateOpen({ periods, blockedDates }, dateStr)}
        isPressable={(dateStr) => getPeriodsForDate({ periods }, dateStr).length > 0}
        onPressDay={toggleDate}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity style={styles.saveBtn} onPress={handleSave} accessibilityRole="button">
        <Text style={styles.saveText}>Save Service</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { padding: 16, paddingBottom: 48 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  label: { fontSize: 15, fontWeight: '700', color: '#1E1B4B', marginBottom: 8 },
  calendarLabel: { marginTop: 20 },
  hint: { fontSize: 13, color: '#6B7280', marginBottom: 10 },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1E1B4B',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  textArea: { minHeight: 80 },
  row: { flexDirection: 'row', gap: 12 },
  column: { flex: 1, minWidth: 0 },
  period: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    padding: 10,
    marginBottom: 10,
  },
  periodTimes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  days: { flexDirection: 'row', gap: 4, marginBottom: 12 },
  dayChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  dayChipActive: { backgroundColor: '#7C3AED' },
  dayChipText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  dayChipTextActive: { color: '#FFF' },
  stepper: { alignItems: 'center' },
  stepperLabel: { fontSize: 12, color: '#6B7280', marginBottom: 4 },
  stepperRow: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 18, fontWeight: '700', color: '#7C3AED' },
  stepValue: {
    width: 72,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: '#1E1B4B',
  },
  removePeriod: { fontSize: 16, color: '#DC2626', paddingHorizontal: 4 },
  addPeriod: { alignSelf: 'flex-start', paddingVertical: 8 },
  addPeriodText: { color: '#7C3AED', fontWeight: '700', fontSize: 14 },
  error: { color: '#DC2626', fontSize: 14, marginTop: 12 },
  saveBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  saveText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});

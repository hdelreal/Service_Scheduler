import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { WEEKDAYS } from '../utils/services';
import { toDateStr } from '../utils/timeSlots';

// Month calendar showing available and unavailable days.
// Only available days can be pressed, unless `isPressable` says otherwise.
export default function AvailabilityCalendar({
  isAvailable,
  onPressDay,
  selectedDate,
  isPressable = isAvailable,
}) {
  const today = new Date();
  const todayStr = toDateStr(today);
  const [monthOffset, setMonthOffset] = useState(0);

  const first = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  const dayCount = new Date(year, month + 1, 0).getDate();
  const cells = [
    ...Array(first.getDay()).fill(null),
    ...Array.from({ length: dayCount }, (_, i) => i + 1),
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => setMonthOffset(monthOffset - 1)}
          disabled={monthOffset === 0}
          style={[styles.nav, monthOffset === 0 && styles.navDisabled]}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
        >
          <Text style={styles.navText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthTitle}>
          {first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity
          onPress={() => setMonthOffset(monthOffset + 1)}
          style={styles.nav}
          accessibilityRole="button"
          accessibilityLabel="Next month"
        >
          <Text style={styles.navText}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.grid}>
        {WEEKDAYS.map((name) => (
          <View key={name} style={styles.cell}>
            <Text style={styles.weekday}>{name}</Text>
          </View>
        ))}
        {cells.map((day, index) => {
          if (!day) return <View key={`blank-${index}`} style={styles.cell} />;
          const dateStr = toDateStr(new Date(year, month, day));
          const past = dateStr < todayStr;
          const available = !past && isAvailable(dateStr);
          const selected = dateStr === selectedDate;
          return (
            <TouchableOpacity
              key={dateStr}
              style={styles.cell}
              disabled={past || !isPressable(dateStr)}
              onPress={() => onPressDay(dateStr)}
              accessibilityRole="button"
              accessibilityLabel={`${dateStr} ${available ? 'available' : 'unavailable'}`}
            >
              <View
                style={[
                  styles.day,
                  !past && (available ? styles.dayAvailable : styles.dayUnavailable),
                  selected && styles.daySelected,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    past && styles.dayTextPast,
                    !past && !available && styles.dayTextUnavailable,
                    selected && styles.dayTextSelected,
                  ]}
                >
                  {day}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.legend}>
        <View style={[styles.legendDot, styles.dayAvailable]} />
        <Text style={styles.legendText}>Available</Text>
        <View style={[styles.legendDot, styles.dayUnavailable]} />
        <Text style={styles.legendText}>Unavailable</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  nav: { paddingHorizontal: 16, paddingVertical: 4 },
  navDisabled: { opacity: 0.25 },
  navText: { fontSize: 26, color: '#7C3AED', fontWeight: '700' },
  monthTitle: { fontSize: 16, fontWeight: '700', color: '#1E1B4B' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  weekday: { fontSize: 12, fontWeight: '600', color: '#6B7280', paddingVertical: 4 },
  day: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayAvailable: { backgroundColor: '#D1FAE5' },
  dayUnavailable: { backgroundColor: '#FEE2E2' },
  daySelected: { backgroundColor: '#7C3AED' },
  dayText: { fontSize: 14, fontWeight: '600', color: '#065F46' },
  dayTextPast: { color: '#D1D5DB' },
  dayTextUnavailable: { color: '#B91C1C', textDecorationLine: 'line-through' },
  dayTextSelected: { color: '#FFF' },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  legendDot: { width: 12, height: 12, borderRadius: 6, marginRight: 6, marginLeft: 12 },
  legendText: { fontSize: 12, color: '#6B7280' },
});

import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAppointments } from '../context/AppointmentContext';
import { MASSAGE_TYPES, formatTime } from '../utils/timeSlots';

export default function HomeScreen({ navigation }) {
  const { appointments, loading, removeAppointment } = useAppointments();

  const sortedAppointments = [...appointments].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin);
  });

  const handleDelete = (appt) => {
    Alert.alert(
      'Cancel Appointment',
      `Remove ${MASSAGE_TYPES[appt.type].name} on ${appt.date} at ${formatTime(appt.startHour, appt.startMin)}?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeAppointment(appt.id),
        },
      ]
    );
  };

  const formatDate = (dateStr) => {
    const [year, month, day] = dateStr.split('-');
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderAppointment = ({ item }) => {
    const massageType = MASSAGE_TYPES[item.type];
    const isPast = item.date < new Date().toISOString().split('T')[0];

    return (
      <TouchableOpacity
        style={[styles.card, isPast && styles.cardPast]}
        onPress={() => navigation.navigate('AppointmentDetail', { id: item.id })}
        activeOpacity={0.7}
      >
        <View style={[styles.cardAccent, { backgroundColor: massageType.color }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardEmoji}>{massageType.emoji}</Text>
            <View style={styles.cardTitleArea}>
              <Text style={styles.cardTitle}>{massageType.name}</Text>
              <Text style={styles.cardSubtitle}>
                {formatDate(item.date)} • {formatTime(item.startHour, item.startMin)}
              </Text>
            </View>
          </View>

          <View style={styles.cardMeta}>
            {item.location ? (
              <View style={styles.metaTag}>
                <Text style={styles.metaText}>📍 {item.location}</Text>
              </View>
            ) : null}
            {item.paymentMethod ? (
              <View style={styles.metaTag}>
                <Text style={styles.metaText}>💳 {item.paymentMethod}</Text>
              </View>
            ) : null}
            <View style={[styles.metaTag, { backgroundColor: massageType.color + '20' }]}>
              <Text style={[styles.metaText, { color: massageType.color }]}>
                {massageType.duration} min
              </Text>
            </View>
          </View>

          {item.details ? (
            <Text style={styles.cardDetails} numberOfLines={2}>
              {item.details}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
          <Text style={styles.deleteBtnText}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {sortedAppointments.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>💆</Text>
          <Text style={styles.emptyTitle}>No Appointments Yet</Text>
          <Text style={styles.emptySubtitle}>
            Schedule your first massage and start relaxing!
          </Text>
        </View>
      ) : (
        <FlatList
          data={sortedAppointments}
          keyExtractor={(item) => item.id}
          renderItem={renderAppointment}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('Schedule')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+ Book Massage</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, paddingBottom: 100 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 16,
    marginBottom: 14,
    overflow: 'hidden',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardPast: { opacity: 0.5 },
  cardAccent: { width: 5 },
  cardBody: { flex: 1, padding: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  cardEmoji: { fontSize: 32, marginRight: 12 },
  cardTitleArea: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1E1B4B' },
  cardSubtitle: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  cardMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  metaTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  metaText: { fontSize: 12, color: '#6B7280' },
  cardDetails: { fontSize: 13, color: '#9CA3AF', marginTop: 4 },
  deleteBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  deleteBtnText: { fontSize: 18, color: '#EF4444', fontWeight: '600' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: '#1E1B4B', marginBottom: 8 },
  emptySubtitle: { fontSize: 15, color: '#9CA3AF', textAlign: 'center' },
  fab: {
    position: 'absolute',
    bottom: 28,
    left: 20,
    right: 20,
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});

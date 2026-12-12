import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useAppointments } from '../context/AppointmentContext';
import NotificationList from '../components/NotificationList';
import ProofPreview from '../components/ProofPreview';
import { useAuth } from '../context/AuthContext';
import { confirm } from '../utils/confirm';
import {
  describeBooking,
  getStatusLabel,
  isBookingAccepted,
  isBookingDeclined,
  isRequestPending,
  needsAnswer,
} from '../utils/requests';
import { ROLE_LABELS } from '../utils/authService';
import { getAppointmentService } from '../utils/services';
import { formatTime, toDateStr } from '../utils/timeSlots';

export default function HomeScreen({ navigation }) {
  const { appointments, loading, cancelByStaff, withdrawBooking, requestRemoval } = useAppointments();
  const { user, authLoading, isLoggedIn, isClient, isStaff, openSignIn } = useAuth();

  // Clients see their own bookings; staff and signed-out visitors see the whole
  // calendar without declined bookings (visitors without personal details or actions).
  const visibleAppointments = isClient
    ? appointments.filter((a) => a.clientId === user.id)
    : appointments.filter((a) => !isBookingDeclined(a));

  const sortedAppointments = [...visibleAppointments].sort((a, b) => {
    // Staff see bookings waiting for approval first
    if (isStaff && needsAnswer(a) !== needsAnswer(b)) return needsAnswer(a) ? -1 : 1;
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin);
  });

  const pendingCount = isStaff ? appointments.filter(needsAnswer).length : 0;

  const handleDelete = (appt) => {
    const booking = describeBooking(appt);
    if (isStaff) {
      confirm({
        title: 'Cancel Appointment',
        message: `Remove ${booking}?`,
        confirmText: 'Remove',
        onConfirm: () => cancelByStaff(appt.id),
      });
    } else if (!isBookingAccepted(appt)) {
      confirm({
        title: 'Remove Booking',
        message: `Remove ${booking} from your list?`,
        confirmText: 'Remove',
        onConfirm: () => withdrawBooking(appt.id),
      });
    } else {
      confirm({
        title: 'Request Removal',
        message: `Ask the massager to remove ${booking}? It stays booked until they approve.`,
        confirmText: 'Send Request',
        onConfirm: () => requestRemoval(appt.id),
      });
    }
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
    const service = getAppointmentService(item);
    const isPast = item.date < toDateStr(new Date());

    return (
      <TouchableOpacity
        style={[styles.card, isPast && styles.cardPast]}
        onPress={() => navigation.navigate('AppointmentDetail', { id: item.id })}
        activeOpacity={0.7}
        disabled={!isLoggedIn}
      >
        <View style={[styles.cardAccent, { backgroundColor: service.color }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardEmoji}>{service.emoji}</Text>
            <View style={styles.cardTitleArea}>
              <Text style={styles.cardTitle}>{service.name}</Text>
              <Text style={styles.cardSubtitle}>
                {formatDate(item.date)} • {formatTime(item.startHour, item.startMin)}
              </Text>
            </View>
          </View>

          {isLoggedIn && getStatusLabel(item) ? (
            <Text style={styles.requestLabel}>{getStatusLabel(item)}</Text>
          ) : null}

          <View style={styles.cardMeta}>
            {isStaff ? (
              <View style={styles.metaTag}>
                <Text style={styles.metaText}>👤 {item.clientName || 'Unknown client'}</Text>
              </View>
            ) : null}
            {isLoggedIn && item.location ? (
              <View style={styles.metaTag}>
                <Text style={styles.metaText}>📍 {item.location}</Text>
              </View>
            ) : null}
            {isLoggedIn && item.paymentMethod ? (
              <View style={styles.metaTag}>
                <Text style={styles.metaText}>💳 {item.paymentMethod}</Text>
              </View>
            ) : null}
            <View style={[styles.metaTag, { backgroundColor: service.color + '20' }]}>
              <Text style={[styles.metaText, { color: service.color }]}>
                {service.duration} min
              </Text>
            </View>
          </View>

          {isLoggedIn && item.details ? (
            <Text style={styles.cardDetails} numberOfLines={2}>
              {item.details}
            </Text>
          ) : null}

          {isLoggedIn && item.proof ? <ProofPreview proof={item.proof} /> : null}
        </View>

        {isStaff || (isClient && !isRequestPending(item)) ? (
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDelete(item)}
            accessibilityRole="button"
            accessibilityLabel={isClient && isBookingAccepted(item) ? 'Request removal' : 'Remove booking'}
          >
            <Text style={styles.deleteBtnText}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>
    );
  };

  if (loading || authLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {isLoggedIn ? (
        <Text style={styles.userLabel}>
          {user.name} · {ROLE_LABELS[user.role]}
        </Text>
      ) : null}

      <NotificationList
        onOpen={(id) => {
          // Removed bookings have nothing left to open
          if (appointments.some((a) => a.id === id)) {
            navigation.navigate('AppointmentDetail', { id });
          }
        }}
      />

      {pendingCount ? (
        <Text style={styles.pendingBanner}>
          {pendingCount === 1
            ? '1 booking is waiting for your answer'
            : `${pendingCount} bookings are waiting for your answer`}
        </Text>
      ) : null}

      {sortedAppointments.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>💆</Text>
          <Text style={styles.emptyTitle}>No Appointments Yet</Text>
          <Text style={styles.emptySubtitle}>
            {isStaff
              ? 'Client bookings will appear here.'
              : 'Schedule your first massage and start relaxing!'}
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

      {!isLoggedIn ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            You can review the current calendar here, but booking is available after you sign in.
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={styles.fab}
        onPress={
          isLoggedIn
            ? () => navigation.navigate(isStaff ? 'Services' : 'Schedule')
            : openSignIn
        }
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>
          {isStaff ? 'Manage Services' : isClient ? '+ Book Massage' : 'Sign in to Book'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  userLabel: {
    paddingHorizontal: 16,
    paddingTop: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#5B21B6',
  },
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
  requestLabel: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 8 },
  pendingBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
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
  noticeBox: {
    marginHorizontal: 16,
    marginBottom: 100, // clear the floating button
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  noticeText: { color: '#5B21B6', fontSize: 13, textAlign: 'center' },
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

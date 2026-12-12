import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAppointments } from '../context/AppointmentContext';
import { useAuth } from '../context/AuthContext';
import { describeBooking, getStatusLabel, isBookingAccepted, needsAnswer } from '../utils/requests';

// Shows a new booking or a request, with the actions for whoever is looking at it
export default function RequestPanel({ appointment, onRemoved }) {
  const { isStaff } = useAuth();
  const {
    acceptBooking,
    declineBooking,
    withdrawBooking,
    approveRequest,
    declineRequest,
    withdrawRequest,
  } = useAppointments();
  const { id, request } = appointment;
  const isBooking = !isBookingAccepted(appointment);

  if (!isBooking && !request) return null;

  const handleApprove = async () => {
    if (isBooking) {
      await acceptBooking(id);
      return;
    }
    await approveRequest(id);
    if (request.type === 'remove') onRemoved();
  };

  const handleWithdraw = async () => {
    if (!isBooking) {
      await withdrawRequest(id);
      return;
    }
    await withdrawBooking(id);
    onRemoved();
  };

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{getStatusLabel(appointment)}</Text>
      {!isBooking && request.type === 'change' ? (
        <>
          <Text style={styles.text}>Current: {describeBooking(appointment)}</Text>
          <Text style={styles.text}>
            Requested: {describeBooking({ ...appointment, ...request.changes })}
          </Text>
          <Text style={styles.text}>📍 {request.changes.location}</Text>
        </>
      ) : null}

      {!needsAnswer(appointment) ? (
        <Text style={styles.text}>
          {isBooking ? 'You can book another time.' : 'The booking stays as it was.'}
        </Text>
      ) : isStaff ? (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, styles.approve]}
            onPress={handleApprove}
            accessibilityRole="button"
          >
            <Text style={styles.approveText}>{isBooking ? 'Accept' : 'Approve'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            onPress={() => (isBooking ? declineBooking(id) : declineRequest(id))}
            accessibilityRole="button"
          >
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text style={styles.text}>
            Waiting for the massager to {isBooking ? 'accept' : 'approve'} it.
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.button}
              onPress={handleWithdraw}
              accessibilityRole="button"
            >
              <Text style={styles.withdrawText}>
                {isBooking ? 'Withdraw booking' : 'Withdraw request'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FCD34D',
    padding: 16,
    marginBottom: 24,
  },
  title: { fontSize: 16, fontWeight: '700', color: '#92400E', marginBottom: 6 },
  text: { fontSize: 14, color: '#374151', marginBottom: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFF',
  },
  approve: { backgroundColor: '#047857', borderColor: '#047857' },
  approveText: { color: '#FFF', fontWeight: '700' },
  declineText: { color: '#DC2626', fontWeight: '700' },
  withdrawText: { color: '#7C3AED', fontWeight: '700' },
});

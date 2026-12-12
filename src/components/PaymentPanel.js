import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import ProofPreview from './ProofPreview';
import { useAppointments } from '../context/AppointmentContext';
import { useAuth } from '../context/AuthContext';
import { useServices } from '../context/ServicesContext';
import { pickProofFile, pickProofImage } from '../utils/pickProof';
import { isBookingAccepted } from '../utils/requests';
import { describeUpfront, getAppointmentService, getUpfrontPercent } from '../utils/services';

// Upfront payment of an accepted booking: clients send the proof, staff see it
export default function PaymentPanel({ appointment }) {
  const { isClient } = useAuth();
  const { attachProof } = useAppointments();
  const { paymentDetails } = useServices();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { proof } = appointment;
  const service = getAppointmentService(appointment);
  if (!isBookingAccepted(appointment)) return null;
  if (!proof && getUpfrontPercent(service) === 0) return null;

  const send = async (pick) => {
    setError('');
    setBusy(true);
    try {
      const asset = await pick();
      if (asset) await attachProof(appointment.id, asset);
    } catch (e) {
      console.warn('Failed to send payment proof', e);
      setError(e.message || 'Could not send the proof. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>💰 Upfront payment</Text>
      <Text style={styles.text}>{describeUpfront(service)}</Text>

      {isClient ? (
        <View style={styles.details}>
          <Text style={styles.detailsTitle}>Where to send it</Text>
          <Text style={styles.text} selectable>
            {paymentDetails || 'Ask the massager where to send the payment.'}
          </Text>
        </View>
      ) : null}

      {proof ? (
        <ProofPreview proof={proof} large />
      ) : (
        <Text style={styles.text}>
          {isClient
            ? 'After paying, send a photo or file as proof.'
            : 'The client has not sent a payment proof yet.'}
        </Text>
      )}

      {isClient ? (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, busy && styles.disabled]}
            disabled={busy}
            onPress={() => send(pickProofImage)}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>{proof ? 'Replace with image' : 'Send image'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, busy && styles.disabled]}
            disabled={busy}
            onPress={() => send(pickProofFile)}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>{proof ? 'Replace with file' : 'Send file'}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 24,
  },
  title: { fontSize: 16, fontWeight: '700', color: '#1E1B4B', marginBottom: 6 },
  text: { fontSize: 14, color: '#374151', marginBottom: 6 },
  details: { backgroundColor: '#F8F7FF', borderRadius: 12, padding: 12, marginBottom: 8 },
  detailsTitle: { fontSize: 13, fontWeight: '700', color: '#5B21B6', marginBottom: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#7C3AED',
  },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#7C3AED', fontWeight: '700', fontSize: 13 },
  error: { color: '#DC2626', fontSize: 13, marginTop: 10 },
});

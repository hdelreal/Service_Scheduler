import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useAppointments } from '../context/AppointmentContext';
import { useAuth } from '../context/AuthContext';
import PaymentPanel from '../components/PaymentPanel';
import RequestPanel from '../components/RequestPanel';
import { confirm } from '../utils/confirm';
import { isBookingAccepted, isRequestPending } from '../utils/requests';
import { formatCost, getAppointmentService } from '../utils/services';
import { formatTime } from '../utils/timeSlots';

const PAYMENT_METHODS = [
  { id: 'cash', label: 'Cash', emoji: '💵' },
  { id: 'credit', label: 'Credit Card', emoji: '💳' },
  { id: 'debit', label: 'Debit Card', emoji: '🏧' },
  { id: 'paypal', label: 'PayPal', emoji: '🅿️' },
  { id: 'apple_pay', label: 'Apple Pay', emoji: '🍎' },
  { id: 'google_pay', label: 'Google Pay', emoji: '🟢' },
];

export default function AppointmentDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { appointments, updateAppointment, cancelByStaff, requestRemoval } =
    useAppointments();
  const { user, isStaff } = useAuth();

  // Staff can open any booking; clients only their own.
  const appointment = appointments.find(
    (a) => a.id === id && (isStaff || (user && a.clientId === user.id))
  );

  const [details, setDetails] = useState('');
  const [location, setLocation] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (appointment) {
      setDetails(appointment.details || '');
      setLocation(appointment.location || '');
      setPaymentMethod(appointment.paymentMethod || '');
    }
    // Not the whole appointment: a request must not discard unsaved edits.
  }, [appointment?.id, appointment?.details, appointment?.location, appointment?.paymentMethod]);

  if (!appointment) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Appointment not found.</Text>
      </View>
    );
  }

  const service = getAppointmentService(appointment);
  const endMin = appointment.startHour * 60 + appointment.startMin + service.duration;
  const endHour = Math.floor(endMin / 60);
  const endMinRemainder = endMin % 60;

  const handleSave = async () => {
    await updateAppointment(id, { details, location, paymentMethod });
    setHasChanges(false);
    Alert.alert('Saved! ✅', 'Your appointment details have been updated.');
  };

  const handleDelete = () =>
    confirm({
      title: 'Cancel Appointment',
      message: 'Are you sure you want to cancel this appointment?',
      confirmText: 'Cancel Appointment',
      onConfirm: async () => {
        await cancelByStaff(id);
        navigation.goBack();
      },
    });

  const handleRequestRemoval = () =>
    confirm({
      title: 'Request Removal',
      message: 'Ask the massager to remove this service? It stays booked until they approve.',
      confirmText: 'Send Request',
      onConfirm: () => requestRemoval(id),
    });

  const updateField = (setter) => (value) => {
    setter(value);
    setHasChanges(true);
  };

  const formatDate = (dateStr) => {
    const [year, month, day] = dateStr.split('-');
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Card */}
      <View style={[styles.headerCard, { borderLeftColor: service.color }]}>
        <Text style={styles.headerEmoji}>{service.emoji}</Text>
        <Text style={styles.headerTitle}>{service.name}</Text>
        <View style={styles.headerRow}>
          <Text style={styles.headerInfo}>📅 {formatDate(appointment.date)}</Text>
        </View>
        <View style={styles.headerRow}>
          <Text style={styles.headerInfo}>
            🕐 {formatTime(appointment.startHour, appointment.startMin)} –{' '}
            {formatTime(endHour, endMinRemainder)}
          </Text>
        </View>
        <View style={styles.headerRow}>
          <Text style={styles.headerInfo}>⏱ {service.duration} minutes</Text>
        </View>
        <View style={styles.headerRow}>
          <Text style={styles.headerInfo}>💰 {formatCost(service.cost)}</Text>
        </View>
        {isStaff ? (
          <View style={styles.headerRow}>
            <Text style={styles.headerInfo}>👤 {appointment.clientName || 'Unknown client'}</Text>
          </View>
        ) : null}
      </View>

      <RequestPanel appointment={appointment} onRemoved={() => navigation.goBack()} />
      <PaymentPanel appointment={appointment} />

      {/* Details */}
      <Text style={styles.sectionLabel}>📝 Notes & Details</Text>
      <TextInput
        style={styles.textArea}
        value={details}
        onChangeText={updateField(setDetails)}
        placeholder="Add any preferences, allergies, focus areas..."
        placeholderTextColor="#C4B5FD"
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      {/* Location */}
      <Text style={styles.sectionLabel}>📍 Location</Text>
      {appointment.place ? (
        // Travel times were worked out for this address, so it can't be edited here.
        <View style={styles.input}>
          <Text style={styles.addressText}>{location}</Text>
          <Text style={styles.addressHint}>
            {isStaff
              ? 'Only the client can ask to change the address.'
              : 'Once accepted, use Change Service to change the address.'}
          </Text>
        </View>
      ) : (
        <TextInput
          style={styles.input}
          value={location}
          onChangeText={updateField(setLocation)}
          placeholder="e.g. Serenity Spa, 123 Main St"
          placeholderTextColor="#C4B5FD"
        />
      )}

      {/* Payment Method */}
      <Text style={styles.sectionLabel}>💳 Payment Method</Text>
      <View style={styles.paymentGrid}>
        {PAYMENT_METHODS.map((pm) => {
          const active = paymentMethod === pm.id;
          return (
            <TouchableOpacity
              key={pm.id}
              style={[styles.paymentChip, active && styles.paymentChipActive]}
              onPress={() => updateField(setPaymentMethod)(pm.id)}
            >
              <Text style={styles.paymentEmoji}>{pm.emoji}</Text>
              <Text style={[styles.paymentLabel, active && styles.paymentLabelActive]}>
                {pm.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Save Button */}
      {hasChanges ? (
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save Changes</Text>
        </TouchableOpacity>
      ) : null}

      {/* Staff cancel directly; clients need approval */}
      {isStaff ? (
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>Cancel This Appointment</Text>
        </TouchableOpacity>
      ) : isBookingAccepted(appointment) && !isRequestPending(appointment) ? (
        <>
          <TouchableOpacity
            style={styles.changeBtn}
            onPress={() => navigation.navigate('Schedule', { changeId: id })}
            accessibilityRole="button"
          >
            <Text style={styles.changeBtnText}>Change Service</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={handleRequestRemoval}
            accessibilityRole="button"
          >
            <Text style={styles.deleteBtnText}>Remove Service</Text>
          </TouchableOpacity>
        </>
      ) : null}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 16, color: '#EF4444' },
  headerCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 5,
    marginBottom: 24,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  headerEmoji: { fontSize: 40, marginBottom: 8 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#1E1B4B', marginBottom: 12 },
  headerRow: { marginBottom: 4 },
  headerInfo: { fontSize: 15, color: '#4B5563' },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E1B4B',
    marginBottom: 8,
    marginTop: 8,
  },
  textArea: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#1E1B4B',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    minHeight: 100,
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#1E1B4B',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  addressText: { fontSize: 15, color: '#1E1B4B' },
  addressHint: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  paymentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  paymentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  paymentChipActive: {
    borderColor: '#7C3AED',
    backgroundColor: '#7C3AED10',
  },
  paymentEmoji: { fontSize: 18, marginRight: 6 },
  paymentLabel: { fontSize: 13, fontWeight: '600', color: '#374151' },
  paymentLabelActive: { color: '#7C3AED' },
  saveBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  changeBtn: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    marginBottom: 12,
  },
  changeBtnText: { color: '#7C3AED', fontSize: 15, fontWeight: '600' },
  deleteBtn: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
  },
  deleteBtnText: { color: '#EF4444', fontSize: 15, fontWeight: '600' },
});

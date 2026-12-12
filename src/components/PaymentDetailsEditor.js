import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useServices } from '../context/ServicesContext';

// Where staff write how clients should send the upfront payment
export default function PaymentDetailsEditor() {
  const { paymentDetails, savePaymentDetails } = useServices();
  const [draft, setDraft] = useState(null); // null when not editing
  const editing = draft !== null;

  const handleSave = async () => {
    await savePaymentDetails(draft.trim());
    setDraft(null);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>🏦 Payment details</Text>
      <Text style={styles.hint}>Clients see this once their booking is accepted.</Text>
      {editing ? (
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          accessibilityLabel="Payment details"
          placeholder={'Bank, account holder, account number,\nreference to include…'}
          placeholderTextColor="#9CA3AF"
          multiline
          textAlignVertical="top"
        />
      ) : (
        <Text style={paymentDetails ? styles.details : styles.missing}>
          {paymentDetails || 'Not set yet. Clients won’t know where to send the money.'}
        </Text>
      )}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.button}
          onPress={editing ? handleSave : () => setDraft(paymentDetails)}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {editing ? 'Save details' : paymentDetails ? 'Edit details' : 'Add details'}
          </Text>
        </TouchableOpacity>
        {editing ? (
          <TouchableOpacity
            style={styles.button}
            onPress={() => setDraft(null)}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>Discard</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 20,
  },
  title: { fontSize: 16, fontWeight: '700', color: '#1E1B4B' },
  hint: { fontSize: 13, color: '#6B7280', marginTop: 4, marginBottom: 10 },
  details: { fontSize: 14, color: '#374151', lineHeight: 20 },
  missing: { fontSize: 14, color: '#92400E' },
  input: {
    minHeight: 100,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: '#1E1B4B',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  buttonText: { color: '#7C3AED', fontWeight: '600' },
  cancelText: { color: '#6B7280', fontWeight: '600' },
});

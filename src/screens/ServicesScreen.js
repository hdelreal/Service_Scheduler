import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import PaymentDetailsEditor from '../components/PaymentDetailsEditor';
import { useAuth } from '../context/AuthContext';
import { useServices } from '../context/ServicesContext';
import { confirm } from '../utils/confirm';
import { formatCost, formatDays, formatDuration } from '../utils/services';
import { formatMinutes } from '../utils/timeSlots';

export default function ServicesScreen({ navigation }) {
  const { isStaff } = useAuth();
  const { services, removeService } = useServices();

  if (!isStaff) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Sign in as a massager or admin to manage services.</Text>
      </View>
    );
  }

  const handleRemove = (service) =>
    confirm({
      title: 'Remove Service',
      message: `Remove ${service.name}? Clients can no longer book it. Existing bookings are kept.`,
      confirmText: 'Remove',
      onConfirm: () => removeService(service.id),
    });

  const renderService = ({ item }) => (
    <View style={[styles.card, { borderLeftColor: item.color }]}>
      <Text style={styles.name}>
        {item.emoji} {item.name}
      </Text>
      <Text style={styles.description}>{item.description}</Text>
      <Text style={styles.meta}>
        ⏱ {formatDuration(item.duration)} · 💰 {formatCost(item.cost)}
      </Text>
      {item.periods.map((p, index) => (
        <Text key={index} style={styles.meta}>
          🕐 {formatDays(p.days)}: {formatMinutes(p.start)} – {formatMinutes(p.end)}
        </Text>
      ))}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.action}
          onPress={() => navigation.navigate('ServiceForm', { id: item.id })}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${item.name}`}
        >
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.action}
          onPress={() => handleRemove(item)}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${item.name}`}
        >
          <Text style={styles.removeText}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={services}
        keyExtractor={(item) => item.id}
        renderItem={renderService}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<PaymentDetailsEditor />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No services yet. Add one so clients can book.</Text>
        }
      />
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => navigation.navigate('ServiceForm')}
        accessibilityRole="button"
      >
        <Text style={styles.addText}>+ Add Service</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  list: { padding: 16 },
  emptyText: { fontSize: 15, color: '#6B7280', textAlign: 'center', marginVertical: 24 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderLeftWidth: 5,
    padding: 16,
    marginBottom: 14,
  },
  name: { fontSize: 16, fontWeight: '700', color: '#1E1B4B', marginBottom: 4 },
  description: { fontSize: 13, color: '#6B7280', marginBottom: 8 },
  meta: { fontSize: 13, color: '#374151', marginBottom: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  editText: { color: '#7C3AED', fontWeight: '600' },
  removeText: { color: '#DC2626', fontWeight: '600' },
  addBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 28,
  },
  addText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});

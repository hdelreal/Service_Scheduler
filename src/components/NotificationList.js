import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNotifications } from '../context/NotificationsContext';

const MAX_SHOWN = 3;

export default function NotificationList({ onOpen }) {
  const { notifications, dismiss } = useNotifications();
  const hidden = notifications.length - MAX_SHOWN;

  return (
    <View>
      {notifications.slice(0, MAX_SHOWN).map((notification) => (
        <View key={notification.id} style={styles.item}>
          <TouchableOpacity
            style={styles.textArea}
            onPress={() => {
              dismiss(notification.id);
              onOpen(notification.appointmentId);
            }}
            accessibilityRole="button"
          >
            <Text style={styles.text}>🔔 {notification.text}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => dismiss(notification.id)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
            hitSlop={10}
          >
            <Text style={styles.dismiss}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}
      {hidden > 0 ? <Text style={styles.more}>and {hidden} more</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  textArea: { flex: 1 },
  text: { fontSize: 13, color: '#1E1B4B', lineHeight: 18 },
  dismiss: { fontSize: 14, color: '#6B7280' },
  more: { fontSize: 12, color: '#6B7280', textAlign: 'center', marginTop: 6 },
});

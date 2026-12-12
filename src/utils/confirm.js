import { Alert, Platform } from 'react-native';

// Alert.alert does nothing in react-native-web, so use the browser dialog there.
export function confirm({ title, message, confirmText, onConfirm }) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Keep', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

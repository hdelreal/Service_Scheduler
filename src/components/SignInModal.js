import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function SignInForm() {
  const { signIn, requestPasswordReset, closeSignIn } = useAuth();

  const [isReset, setIsReset] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleMode = () => {
    setIsReset(!isReset);
    setPassword('');
    setError('');
    setMessage('');
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setError('');
    setMessage('');
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isReset && !password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (isReset) {
        setMessage(await requestPasswordReset(email));
      } else {
        await signIn(email, password);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{isReset ? 'Reset password' : 'Sign in'}</Text>
        <TouchableOpacity
          onPress={closeSignIn}
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={12}
        >
          <Text style={styles.close}>✕</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        accessibilityLabel="Email"
        placeholder="you@example.com"
        placeholderTextColor="#9CA3AF"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        onSubmitEditing={isReset ? handleSubmit : undefined}
      />

      {!isReset ? (
        <>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            accessibilityLabel="Password"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            onSubmitEditing={handleSubmit}
          />
        </>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}

      <TouchableOpacity
        style={[styles.submit, submitting && styles.submitDisabled]}
        onPress={handleSubmit}
        disabled={submitting}
        accessibilityRole="button"
      >
        <Text style={styles.submitText}>{isReset ? 'Send reset request' : 'Sign in'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.link} onPress={toggleMode} accessibilityRole="button">
        <Text style={styles.linkText}>{isReset ? 'Back to sign in' : 'Forgot password?'}</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function SignInModal() {
  const { signInVisible, closeSignIn } = useAuth();

  return (
    <Modal visible={signInVisible} transparent animationType="fade" onRequestClose={closeSignIn}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SignInForm />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(30,27,75,0.5)',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '800', color: '#1E1B4B' },
  close: { fontSize: 18, color: '#6B7280' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1E1B4B',
    marginBottom: 14,
  },
  error: { color: '#DC2626', fontSize: 13, marginBottom: 12 },
  message: { color: '#5B21B6', fontSize: 13, marginBottom: 12 },
  submit: {
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  link: { alignItems: 'center', paddingTop: 16 },
  linkText: { color: '#7C3AED', fontSize: 14, fontWeight: '600' },
});

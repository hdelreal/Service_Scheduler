import AsyncStorage from '@react-native-async-storage/async-storage';

// DEMO ONLY: there is no backend yet, so accounts live in the app bundle.
// Before releasing, replace the bodies of these functions with calls to a real
// auth provider. The rest of the app only depends on their signatures.

const SESSION_KEY = '@massage_session';

export const ROLES = {
  CLIENT: 'client',
  MASSAGER: 'massager',
  ADMIN: 'admin',
};

export const ROLE_LABELS = {
  [ROLES.CLIENT]: 'Client',
  [ROLES.MASSAGER]: 'Massager',
  [ROLES.ADMIN]: 'Admin',
};

const DEMO_ACCOUNTS = [
  {
    id: 'demo-client',
    name: 'Demo Client',
    email: 'client@example.com',
    password: 'client123',
    role: ROLES.CLIENT,
  },
  {
    id: 'demo-massager',
    name: 'Demo Massager',
    email: 'massager@example.com',
    password: 'massager123',
    role: ROLES.MASSAGER,
  },
  {
    id: 'demo-admin',
    name: 'Demo Admin',
    email: 'admin@example.com',
    password: 'admin123',
    role: ROLES.ADMIN,
  },
];

const toUser = ({ password, ...user }) => user;

// Resolves to the signed-in user, or throws an Error with a displayable message.
export async function signIn(email, password) {
  const normalized = email.trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find(
    (a) => a.email === normalized && a.password === password
  );
  if (!account) throw new Error('Incorrect email or password.');

  try {
    await AsyncStorage.setItem(SESSION_KEY, account.id);
  } catch (e) {
    console.error('Failed to save session', e);
  }
  return toUser(account);
}

export async function signOut() {
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch (e) {
    console.error('Failed to clear session', e);
  }
}

export async function restoreSession() {
  try {
    const id = await AsyncStorage.getItem(SESSION_KEY);
    const account = DEMO_ACCOUNTS.find((a) => a.id === id);
    return account ? toUser(account) : null;
  } catch (e) {
    console.error('Failed to restore session', e);
    return null;
  }
}

// Resolves to the message to display. It must not reveal whether the account exists.
export async function requestPasswordReset(email) {
  return `Reset requested for ${email.trim()}. Demo mode: no email is sent until an auth provider is connected.`;
}

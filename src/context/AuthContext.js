import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authService from '../utils/authService';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [signInVisible, setSignInVisible] = useState(false);

  useEffect(() => {
    authService.restoreSession().then((restored) => {
      setUser(restored);
      setAuthLoading(false);
    });
  }, []);

  const openSignIn = useCallback(() => setSignInVisible(true), []);
  const closeSignIn = useCallback(() => setSignInVisible(false), []);

  const signIn = useCallback(async (email, password) => {
    setUser(await authService.signIn(email, password));
    setSignInVisible(false);
  }, []);

  const logout = useCallback(async () => {
    await authService.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isLoggedIn: user !== null,
        isClient: user?.role === authService.ROLES.CLIENT,
        // Massagers and admins manage services and every booking
        isStaff:
          user?.role === authService.ROLES.MASSAGER || user?.role === authService.ROLES.ADMIN,
        signInVisible,
        openSignIn,
        closeSignIn,
        signIn,
        logout,
        requestPasswordReset: authService.requestPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

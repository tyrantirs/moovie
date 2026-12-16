'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getSessionUser,
  signInUser,
  signOutUser,
  signUpUser,
  type AuthUser,
} from '@/lib/auth';

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  signIn: (input: { email: string; password: string }) => Promise<AuthUser>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<AuthUser>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(getSessionUser());
    setReady(true);
  }, []);

  const signIn = useCallback(async (input: { email: string; password: string }) => {
    const nextUser = await signInUser(input);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signUp = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const nextUser = await signUpUser(input);
      setUser(nextUser);
      return nextUser;
    },
    []
  );

  const signOut = useCallback(() => {
    signOutUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

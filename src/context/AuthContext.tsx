'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  refreshSessionUser,
  signInUser,
  signOutUser,
  signUpUser,
  type AuthUser,
  type SignUpResult,
} from '@/lib/auth';

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  signIn: (input: { username: string; pin: string }) => Promise<AuthUser>;
  signUp: (input: { username: string }) => Promise<SignUpResult>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void refreshSessionUser().then((nextUser) => {
      if (!mounted) return;
      setUser(nextUser);
      setReady(true);
    });
    return () => { mounted = false; };
  }, []);

  const signIn = useCallback(async (input: { username: string; pin: string }) => {
    const nextUser = await signInUser(input);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signUp = useCallback(async (input: { username: string }) => {
    const result = await signUpUser(input);
    setUser(result.user);
    return result;
  }, []);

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

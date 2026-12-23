'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Button, PinInput } from '@/components/primitives';
import {
  refreshSessionUser,
  setAccountPin,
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
  signUp: (input: { username: string; pin: string }) => Promise<SignUpResult>;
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

  const signUp = useCallback(async (input: { username: string; pin: string }) => {
    const result = await signUpUser(input);
    setUser(result.user);
    return result;
  }, []);

  const signOut = useCallback(() => {
    signOutUser();
    setUser(null);
  }, []);

  const completePinReset = useCallback(() => {
    setUser((current) => current ? { ...current, requiresPinReset: false } : current);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, signIn, signUp, signOut }}>
      {children}
      {user?.requiresPinReset && <PinMigrationGate onComplete={completePinReset} />}
    </AuthContext.Provider>
  );
}

function PinMigrationGate({ onComplete }: { onComplete: () => void }) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const savePin = async () => {
    setError('');
    if (!/^\d{4}$/.test(pin)) {
      setError('Choose a 4-digit PIN.');
      return;
    }
    if (pin !== confirmPin) {
      setError('The PINs do not match.');
      return;
    }
    setSaving(true);
    try {
      await setAccountPin(pin);
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your PIN. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pin-migration" role="presentation">
      <section className="pin-migration__card" role="dialog" aria-modal="true" aria-labelledby="pin-migration-title">
        <p className="eyebrow">Account update</p>
        <h2 id="pin-migration-title">Choose your new PIN</h2>
        <p>We updated how Moovie protects account PINs. Set a new 4-digit PIN to continue. It will be stored securely as a hash.</p>
        <label className="pin-migration__field">
          <span>New 4-digit PIN</span>
          <PinInput value={pin} onChange={setPin} autoFocus />
        </label>
        <label className="pin-migration__field">
          <span>Confirm PIN</span>
          <PinInput value={confirmPin} onChange={setConfirmPin} ariaLabel="Confirm 4-digit PIN" />
        </label>
        {error && <p className="pin-migration__error" role="alert">{error}</p>}
        <Button type="button" variant="primary" size="lg" block loading={saving} onClick={() => void savePin()}>
          Save new PIN
        </Button>
      </section>
    </div>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

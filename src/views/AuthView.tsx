'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { Button, PinInput } from '@/components/primitives';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isAdminName } from '@/lib/auth';

interface AuthViewProps {
  mode: 'sign-in' | 'sign-up';
}

export function AuthView({ mode }: AuthViewProps) {
  const isSignUp = mode === 'sign-up';
  const router = useRouter();
  const { user, ready, signIn, signUp, signOut } = useAuth();
  const { addToast } = useToast();

  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [createdPin, setCreatedPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getRedirectTarget = () => {
    if (typeof window === 'undefined') return '/';
    const raw = new URLSearchParams(window.location.search).get('redirect');
    if (raw && raw.startsWith('/') && !raw.startsWith('//')) return raw;
    return '/';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSignUp && !/^\d{4}$/.test(pin)) {
      setError('Enter your 4-digit PIN.');
      return;
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        const { user: authed, pin: generatedPin } = await signUp({ username: username.trim() });
        setCreatedPin(generatedPin);
        addToast(`Welcome to moovie, ${authed.name}.`, 'success');
      } else {
        const authed = await signIn({ username: username.trim(), pin });
        addToast(`Welcome back, ${authed.name}.`, 'success');
        router.push(getRedirectTarget());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = () => {
    signOut();
    addToast('Signed out.', 'info');
  };

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-lm auth-page">
        <div className="auth-card">
          <div className="auth-card__head">
            <p className="eyebrow auth-card__eyebrow">
              {isSignUp ? 'New Membership' : 'Member Access'}
            </p>
            <h1 className="auth-card__title display">
              {isSignUp ? 'Create account' : 'Sign in'}
            </h1>
            <p className="auth-card__sub">
              {isSignUp
                ? "Pick a lowercase username. We'll give you a 4-digit PIN to remember."
                : 'Enter your username and PIN to return to your screening room.'}
            </p>
          </div>

          {createdPin ? (
            <div className="auth-pin">
              <p className="auth-pin__label">Your 4-digit PIN</p>
              <div className="auth-pin__code" aria-label={`Your PIN is ${createdPin}`}>
                {createdPin.split('').map((digit, index) => (
                  <span key={index}>{digit}</span>
                ))}
              </div>
              <p className="auth-pin__warning">
                Remember this PIN. You won&apos;t be able to reset it.
              </p>
              <Button
                variant="primary"
                size="lg"
                block
                onClick={() => router.push(getRedirectTarget())}
              >
                I&apos;ve saved it — Continue
              </Button>
            </div>
          ) : ready && user ? (
            <div className="auth-session">
              <div className="auth-session__badge">
                {!isAdminName(user.name) && (
                  <span className="auth-session__avatar" aria-hidden="true">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div>
                  <p className="auth-session__name">{user.name}</p>
                  <p className="auth-session__email">PIN-protected account</p>
                </div>
              </div>
              <div className="auth-session__actions">
                <Button variant="primary" size="lg" block to="/">
                  Continue to Moovie
                </Button>
                <Button variant="outline" size="md" block onClick={handleSignOut}>
                  Sign out
                </Button>
              </div>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {error && (
                <div className="auth-form__error" role="alert">
                  {error}
                </div>
              )}

              <div className="auth-field">
                <label className="auth-field__label" htmlFor="auth-username">
                  Username
                </label>
                <input
                  id="auth-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={24}
                  placeholder={isSignUp ? 'Choose a lowercase username' : 'Enter your username'}
                  className="auth-field__input"
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z]/g, '')
                        .slice(0, 24)
                    )
                  }
                />
              </div>

              {!isSignUp && (
                <div className="auth-field">
                  <span className="auth-field__label">4-digit PIN</span>
                  <PinInput value={pin} onChange={setPin} ariaLabel="4-digit PIN" />
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                block
                loading={submitting}
                className="auth-form__submit"
              >
                {isSignUp ? 'Create account' : 'Sign in'}
              </Button>
            </form>
          )}

          <p className="auth-card__switch">
            {isSignUp ? (
              <>
                Already have an account?{' '}
                <Link href="/sign-in" className="auth-card__link">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to moovie?{' '}
                <Link href="/sign-up" className="auth-card__link">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

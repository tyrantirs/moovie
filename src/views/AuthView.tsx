'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { Button, PinInput } from '@/components/primitives';
import { useAuth } from '@/context/AuthContext';

interface AuthViewProps {
  mode: 'sign-in' | 'sign-up';
}

export function AuthView({ mode }: AuthViewProps) {
  const [isSignUp, setIsSignUp] = useState(mode === 'sign-up');
  const [step, setStep] = useState<'username' | 'pin'>('username');
  const router = useRouter();
  const { user, ready, signIn, signUp, signOut } = useAuth();

  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getRedirectTarget = () => {
    if (typeof window === 'undefined') return '/';
    const raw = new URLSearchParams(window.location.search).get('redirect');
    if (raw && raw.startsWith('/') && !raw.startsWith('//')) return raw;
    return '/';
  };

  const switchMode = (nextIsSignUp: boolean) => {
    setIsSignUp(nextIsSignUp);
    setStep('username');
    setPin('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (step === 'username') {
      const normalizedUsername = username.trim();
      if (!normalizedUsername) {
        setError('Enter your username.');
        return;
      }
      if (isSignUp && normalizedUsername.length < 2) {
        setError('Username must be at least 2 characters.');
        return;
      }
      setStep('pin');
      return;
    }

    if (isSignUp && !/^\d{4}$/.test(pin)) {
      setError('Choose a 4-digit PIN.');
      return;
    }
    if (!isSignUp && !/^\d{4}$/.test(pin)) {
      setError('Enter your 4-digit PIN.');
      return;
    }
    setSubmitting(true);
    try {
      if (isSignUp) {
        await signUp({ username: username.trim(), pin });
        router.push(getRedirectTarget());
      } else {
        await signIn({ username: username.trim(), pin });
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
              {step === 'username'
                ? 'Enter your username to continue.'
                : isSignUp
                  ? 'Choose a 4-digit PIN for signing in.'
                  : 'Enter your 4-digit PIN to continue.'}
            </p>
          </div>

          {!(ready && user) && (
            <div className="auth-mode-switch" role="tablist" aria-label="Account access">
              <button type="button" role="tab" aria-selected={!isSignUp} className={!isSignUp ? 'is-active' : ''} onClick={() => switchMode(false)}>Sign in</button>
              <button type="button" role="tab" aria-selected={isSignUp} className={isSignUp ? 'is-active' : ''} onClick={() => switchMode(true)}>Create account</button>
            </div>
          )}

          {ready && user ? (
            <div className="auth-session">
              <div className="auth-session__badge">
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

              {step === 'username' ? (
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
                    autoFocus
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
              ) : isSignUp ? (
                <>
                  <div className="auth-field">
                    <span className="auth-field__label">Choose a 4-digit PIN</span>
                    <PinInput value={pin} onChange={setPin} ariaLabel="Choose a 4-digit PIN" autoFocus />
                  </div>
                </>
              ) : (
                <div className="auth-field">
                  <span className="auth-field__label">4-digit PIN</span>
                  <PinInput value={pin} onChange={setPin} ariaLabel="4-digit PIN" autoFocus />
                </div>
              )}

              {step === 'pin' && (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  block
                  onClick={() => { setStep('username'); setError(null); }}
                >
                  Back to username
                </Button>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                block
                loading={submitting}
                className="auth-form__submit"
              >
                {step === 'username' ? 'Continue' : isSignUp ? 'Create account' : 'Sign in'}
              </Button>
            </form>
          )}

        </div>
      </main>
      <SiteFooter />
    </>
  );
}

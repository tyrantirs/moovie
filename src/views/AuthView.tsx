'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { Button } from '@/components/primitives';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface AuthViewProps {
  mode: 'sign-in' | 'sign-up';
}

export function AuthView({ mode }: AuthViewProps) {
  const isSignUp = mode === 'sign-up';
  const router = useRouter();
  const { user, ready, signIn, signUp, signOut } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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

    if (isSignUp && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const authed = isSignUp
        ? await signUp({ name, email, password })
        : await signIn({ email, password });

      addToast(
        isSignUp ? `Welcome to moovie, ${authed.name}.` : `Welcome back, ${authed.name}.`,
        'success'
      );
      router.push(getRedirectTarget());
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
                ? 'Set up a local profile to keep your cinema journal personal.'
                : 'Enter your credentials to return to your screening room.'}
            </p>
          </div>

          {ready && user ? (
            <div className="auth-session">
              <div className="auth-session__badge">
                <span className="auth-session__avatar" aria-hidden="true">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <p className="auth-session__name">{user.name}</p>
                  <p className="auth-session__email">{user.email}</p>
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

              {isSignUp && (
                <div className="auth-field">
                  <label className="auth-field__label" htmlFor="auth-name">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder="Jane Doe"
                    className="auth-field__input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              <div className="auth-field">
                <label className="auth-field__label" htmlFor="auth-email">
                  Email address
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  className="auth-field__input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="auth-field">
                <label className="auth-field__label" htmlFor="auth-password">
                  Password
                </label>
                <div className="auth-field__password">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
                    className="auth-field__input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="auth-field__toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {isSignUp && (
                <div className="auth-field">
                  <label className="auth-field__label" htmlFor="auth-confirm-password">
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    placeholder="Re-enter your password"
                    className="auth-field__input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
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

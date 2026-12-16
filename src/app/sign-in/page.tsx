import type { Metadata } from 'next';
import { AuthView } from '@/views/AuthView';

export const metadata: Metadata = {
  title: 'Sign In',
};

export default function SignInPage() {
  return <AuthView mode="sign-in" />;
}

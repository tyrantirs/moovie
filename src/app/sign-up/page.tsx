import type { Metadata } from 'next';
import { AuthView } from '@/views/AuthView';

export const metadata: Metadata = {
  title: 'Sign Up',
};

export default function SignUpPage() {
  return <AuthView mode="sign-up" />;
}

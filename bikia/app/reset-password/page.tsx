import type { Metadata } from 'next';
import AuthShell from '@/components/auth/AuthShell';
import ResetPasswordForm from '@/components/auth/ResetPasswordForm';

// The URL carries a secret token: never send it onward as a Referer and keep the page out of search indexes.
export const metadata: Metadata = { title: 'Reset password · Bikia', referrer: 'no-referrer', robots: { index: false, follow: false } };
export default function Page() { return <AuthShell><ResetPasswordForm /></AuthShell>; }

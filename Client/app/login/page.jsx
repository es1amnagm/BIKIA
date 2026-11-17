import { redirect } from 'next/navigation';
import LoginExperience from '@/components/auth/LoginExperience';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';

// Rendered per request: depends on the session cookie.
export const dynamic = 'force-dynamic';

/** Only same-site paths go through; anything else falls back to the dashboard. */
const safeNext = (value) => (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && !value.startsWith('/login') && !value.startsWith('/register') ? value : '/dashboard');

export async function generateMetadata() {
  const t = await getT();
  return { title: t('login.docTitle') };
}

export default async function Page({ searchParams }) {
  const next = safeNext((await searchParams)?.next);
  // A valid session skips the form.
  // An invalid, expired or unreadable cookie counts as signed out.
  let session = null;
  try { session = await getSession(); } catch { session = null; }
  if (session) redirect(next);
  return <LoginExperience nextPath={next} />;
}

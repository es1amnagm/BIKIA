import { redirect } from 'next/navigation';
import LoginExperience from '@/components/auth/LoginExperience';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

const safeNext = (value) => {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/dashboard';
  if (value.startsWith('//') || value.includes('\\')) return '/dashboard';
  if (value.startsWith('/login') || value.startsWith('/register')) return '/dashboard';
  return value;
};

export async function generateMetadata() {
  const t = await getT();
  return { title: t('login.docTitle') };
}

export default async function Page({ searchParams }) {
  const next = safeNext((await searchParams)?.next);

  let session = null;

  try {
    session = await getSession();
  } catch {
    session = null;
  }

  if (session) redirect(next);
  return <LoginExperience nextPath={next} />;
}

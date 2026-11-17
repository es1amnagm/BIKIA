import { redirect } from 'next/navigation';
import ListingWizard from '@/components/marketplace/create/ListingWizard';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';

// The page depends on the session cookie.
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getT();
  return { title: t('listings.new.docTitle') };
}

export default async function Page() {
  // Signing in is required to publish; the server decides, not the browser.
  const session = await getSession().catch(() => null);
  if (!session) redirect('/login?next=/listings/new');
  return <ListingWizard />;
}

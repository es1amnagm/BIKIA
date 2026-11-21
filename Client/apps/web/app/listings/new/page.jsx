import { redirect } from 'next/navigation';
import ListingWizard from '@/components/marketplace/listings/create/ListingWizard';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getT();
  return { title: t('listings.new.docTitle') };
}

export default async function Page() {

  const session = await getSession().catch(() => null);
  if (!session) redirect('/login?next=/listings/new');
  return <ListingWizard />;
}

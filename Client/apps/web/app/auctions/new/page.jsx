import { redirect } from 'next/navigation';
import AuctionWizard from '@/components/marketplace/auctions/create/AuctionWizard';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getT();
  return { title: t('auc.form.docTitle') };
}

export default async function Page() {
  const session = await getSession().catch(() => null);
  if (!session) redirect('/login?next=/auctions/new');
  return <AuctionWizard creatorId={session.sub} />;
}

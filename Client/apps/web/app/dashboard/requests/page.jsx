import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';
import { listSellerRequests } from '@/lib/orders/backend';
import RequestList from '@/components/orders/RequestList';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getT();
  return { title: t('orders.sellerTitle') };
}

export default async function SellerRequestsPage() {
  const session = await getSession().catch(() => null);
  if (!session) redirect('/login?next=/dashboard/requests');

  const [t, result] = await Promise.all([getT(), listSellerRequests(session.sub)]);
  return (
    <main className="dash">
      <h1>{t('orders.sellerTitle')}</h1>
      <p className="dash-sub">{t('orders.sellerSub')}</p>
      {result.ok ? <RequestList requests={result.requests} view="seller" /> : <p>{t('orders.loadError')}</p>}
    </main>
  );
}

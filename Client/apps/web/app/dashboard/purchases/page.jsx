import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';
import { listBuyerRequests } from '@/lib/orders/backend';
import RequestList from '@/components/orders/RequestList';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getT();
  return { title: t('orders.buyerTitle') };
}

export default async function PurchasesPage() {
  const session = await getSession().catch(() => null);
  if (!session) redirect('/login?next=/dashboard/purchases');

  const [t, result] = await Promise.all([getT(), listBuyerRequests(session.sub)]);
  return (
    <main className="dash">
      <h1>{t('orders.buyerTitle')}</h1>
      <p className="dash-sub">{t('orders.buyerSub')}</p>
      {result.ok ? <RequestList requests={result.requests} view="buyer" /> : <p>{t('orders.loadError')}</p>}
    </main>
  );
}

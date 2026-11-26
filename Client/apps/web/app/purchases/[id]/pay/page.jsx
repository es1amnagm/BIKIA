import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';
import { getPurchaseRequest } from '@/lib/orders/backend';
import PayPanel from '@/components/orders/PayPanel';
import styles from '@/components/orders/orders.module.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getT();
  return { title: t('orders.payTitle') };
}

export default async function PayPage({ params }) {
  const [{ id }, session] = await Promise.all([params, getSession().catch(() => null)]);
  if (!session) redirect(`/login?next=${encodeURIComponent(`/purchases/${id}/pay`)}`);

  const [t, result] = await Promise.all([getT(), getPurchaseRequest(id)]);
  if (!result.ok) notFound();
  if (result.request.buyerId !== session.sub) notFound();

  return (
    <main className="dash">
      <Link href="/dashboard/purchases" className={styles.backLink}>
        ← {t('orders.backToPurchases')}
      </Link>
      <h1>{t('orders.payTitle')}</h1>
      <p className="dash-sub">{t('orders.paySub')}</p>
      <PayPanel request={result.request} />
    </main>
  );
}

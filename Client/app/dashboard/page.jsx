import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';
import DashboardTabs from '@/components/marketplace/DashboardTabs';

// Rendered per request: what it shows depends on the session cookie.
export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  // Checked on the server: no valid session, no page.
  const session = await getSession();
  if (!session) redirect('/login');

  const t = await getT();
  return (
    <main className="dash">
      <h1>{t('dash.title')}</h1>
      <p className="dash-sub">{t('dash.sub')}</p>
      <DashboardTabs labels={{
        title: t('dash.title'), overview: t('dash.overview'), favorites: t('dash.favorites'), empty: t('dash.favoritesEmpty'),
        stats: ['dash.t1', 'dash.t2', 'dash.t3'].map((key) => [t(key), '—']),
        card: { favorite: t('listings.favorite'), removeFavorite: t('listings.removeFavorite'), noImage: t('listings.noImage'), noRatings: t('listings.noRatings'), viewDetails: t('listings.viewDetails') },
      }} />
    </main>
  );
}

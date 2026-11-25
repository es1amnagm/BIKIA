import { notFound } from 'next/navigation';
import { getListingById } from '@/lib/listings/backend';
import ListingDetails from '@/components/marketplace/listings/details/ListingDetails';
import { getSession } from '@/lib/auth/server/guard';
import { getT } from '@/lib/i18n/server';
import { getInspection } from '@/lib/inspections/backend';

export default async function ListingDetailsPage({ params }) {
  const [{ id }, t, session] = await Promise.all([
    params,
    getT(),
    getSession().catch(() => null),
  ]);
  const listing = await getListingById(id);
  if (!listing) notFound();

  const viewerInspection = getInspection(id, session?.sub ?? null);
  return <ListingDetails listing={listing} t={t} viewerInspection={viewerInspection} />;
}

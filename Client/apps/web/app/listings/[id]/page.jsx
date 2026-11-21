import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT } from '@/lib/i18n/server';
import { getListingById } from '@bikia/catalog/listings';
import styles from '@/components/marketplace/listings/listings.module.css';

export default async function ListingDetailsPage({ params }) {
  const [{ id }, t] = await Promise.all([params, getT()]);
  const listing = await getListingById(id);
  if (!listing) notFound();

  const rating = Math.max(0, Math.min(5, Math.round(listing.rating || 0)));
  const details = [
    [t('listings.category'), listing.category],
    [t('listings.filter.location'), listing.location],
    [t('listings.quantity'), listing.quantity],
    [t('listings.filter.condition'), listing.condition],
    [t('listings.filter.type'), listing.type && t(`listings.type.${listing.type}`)],
  ].filter(([, value]) => value);

  return (
    <main className={styles.page}>
      <Link href="/listings" className={styles.detailsBack}>← {t('listings.title')}</Link>
      <article className={styles.detailCard}>
        <div className={styles.detailMedia}>
          {listing.images?.length ? listing.images.map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${listing.title} ${index + 1}`} />) : <div className={styles.cardImagePlaceholder}>{t('listings.noImage')}</div>}
        </div>
        <div className={styles.detailBody}>
          {listing.category && <span className={styles.cardCat}>{listing.category}</span>}
          <h1 className={styles.title}>{listing.title}</h1>
          <div className={styles.cardPrice}><b>{listing.price} EGP</b><span>/ {listing.unit}</span></div>
          <div className={styles.rating} aria-label={`${rating} / 5`}><span aria-hidden="true">{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span><span className={styles.ratingCount}>{listing.ratingCount ? `${listing.rating} · ${listing.ratingCount} ${t('listings.reviews')}` : t('listings.noRatings')}</span></div>
          {listing.description && <section className={styles.detailSection}><h2>{t('listings.description')}</h2><p>{listing.description}</p></section>}
          {details.length > 0 && <dl className={styles.detailFacts}>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
        </div>
      </article>
    </main>
  );
}

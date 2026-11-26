import Link from 'next/link';
import ListingActions from './ListingActions';
import sharedStyles from '../listings.module.css';
import styles from './ListingDetails.module.css';

const SHIPPING_PARTIES = ['seller', 'buyer', 'platform'];
const QUANTITY_MODES = ['fixed', 'dynamic'];
const CONDITIONS = ['new', 'used', 'scrap'];

function yesNoLabel(t, value) {
  if (value === true || value === 'yes') return t('listings.new.yes');
  if (value === false || value === 'no') return t('listings.new.no');
  return '';
}

function buildDetails(t, listing) {
  const conditionLabel = CONDITIONS.includes(listing.condition) ? t(`listings.cond.${listing.condition}`) : listing.condition;
  const quantityMode = listing.quantityMode ?? listing.type;
  const quantityModeLabel = QUANTITY_MODES.includes(quantityMode) ? t(`listings.new.qm.${quantityMode}`) : '';
  const shippingLabel = SHIPPING_PARTIES.includes(listing.shippingResponsibility) ? t(`listings.new.ship.${listing.shippingResponsibility}`) : '';
  const rows = [
    [t('listings.category'), listing.category],
    [t('listings.filter.location'), listing.location],
    [t('listings.filter.condition'), conditionLabel],
    [t('listings.new.f.quantityMode'), quantityModeLabel],
    [t('listings.quantity'), listing.quantity],
    [t('listings.new.f.minQty'), listing.minimumOrder ? `${listing.minimumOrder} ${listing.unit ?? ''}` : ''],
    [t('listings.new.f.negotiable'), yesNoLabel(t, listing.negotiable)],
    [t('listings.new.f.shippingIncluded'), yesNoLabel(t, listing.shippingIncluded)],
    [t('listings.new.f.shippingResponsibility'), shippingLabel],
    [t('listings.new.f.country'), listing.country],
    [t('listings.new.f.city'), listing.city],
  ];
  return rows.filter(([, value]) => value);
}

export default function ListingDetails({ listing, t, viewerInspection }) {
  const rating = Math.max(0, Math.min(5, Math.round(listing.rating || 0)));
  const details = buildDetails(t, listing);
  const videos = Array.isArray(listing.videos) ? listing.videos.filter((video) => typeof video === 'string') : [];

  return (
    <main className={sharedStyles.page}>
      <Link href="/listings" className={styles.detailsBack}>
        ← {t('listings.title')}
      </Link>
      <article className={styles.detailCard}>
        <div className={styles.detailMedia}>
          {listing.images?.length ? listing.images.map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${listing.title} ${index + 1}`} />) : <div className={sharedStyles.cardImagePlaceholder}>{t('listings.noImage')}</div>}
          {videos.map((video, index) => (
            <video key={`${video}-${index}`} src={video} controls preload="metadata" className={styles.detailVideo} />
          ))}
        </div>
        <div className={styles.detailBody}>
          {listing.category && <span className={sharedStyles.cardCat}>{listing.category}</span>}
          <h1 className={sharedStyles.title}>{listing.title}</h1>
          <div className={sharedStyles.cardPrice}>
            <b>{listing.price} EGP</b>
            <span>/ {listing.unit}</span>
          </div>
          <div className={sharedStyles.rating} aria-label={`${rating} / 5`}>
            <span aria-hidden="true">
              {'★'.repeat(rating)}
              {'☆'.repeat(5 - rating)}
            </span>
            <span className={sharedStyles.ratingCount}>{listing.ratingCount ? `${listing.rating} · ${listing.ratingCount} ${t('listings.reviews')}` : t('listings.noRatings')}</span>
          </div>
          {listing.description && (
            <section className={styles.detailSection}>
              <h2>{t('listings.description')}</h2>
              <p>{listing.description}</p>
            </section>
          )}
          {listing.specification && (
            <section className={styles.detailSection}>
              <h2>{t('listings.new.f.specification')}</h2>
              <p>{listing.specification}</p>
            </section>
          )}
          {listing.quantityNotes && (
            <section className={styles.detailSection}>
              <h2>{t('listings.notes')}</h2>
              <p>{listing.quantityNotes}</p>
            </section>
          )}
          {details.length > 0 && (
            <dl className={styles.detailFacts}>
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <ListingActions listing={listing} viewerInspection={viewerInspection} />
        </div>
      </article>
    </main>
  );
}

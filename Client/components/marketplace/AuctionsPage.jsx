import { getT } from '@/lib/i18n/server';
import styles from './Marketplace.module.css';

/** Auctions page: no auctions backend yet, so it shows an empty state (no fake auctions). */
export default async function AuctionsPage() {
  const t = await getT();
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t('auctions.title').split(' ').map((word, index) => (
        index === 0 ? word + ' ' : (
          <span key={index} className={styles.highlight}>
            {word}
          </span>
        )
      ))}</h1>

      <p className={styles.sub}>{t('auctions.sub')}</p>
      <div className={styles.empty} role="status">
        <h2>{t('auctions.empty')}</h2>
        <p>{t('auctions.emptyText')}</p>
      </div>
    </main>
  );
}

import Link from 'next/link';
import { getLang, getT } from '@/lib/i18n/server';
import {
  DEFAULT_SORT,
  PRICE_MIN,
  PRICE_MAX,
  getFilterOptions,
  isFiltered,
  parseFilters,
  searchListings,
} from '@/lib/listings/listings';
import PriceRange from './filter-search/PriceRange';
import FilterPanel from './filter-search/FilterPanel';
import ActiveFilters from './filter-search/ActiveFilters';
import SearchForm from './filter-search/SearchForm';
import ListingCard from './ListingCard';
import filterStyles from './filter-search/filter.module.css';
import styles from './Marketplace.module.css';

const toHref = (f, ceiling = PRICE_MAX) => {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.category) p.set('category', f.category);
  if (f.type) p.set('type', f.type);
  if (f.minPrice > PRICE_MIN) p.set('minPrice', f.minPrice);
  if (f.maxPrice < ceiling) p.set('maxPrice', f.maxPrice);
  if (f.country) p.set('country', f.country);
  if (f.city) p.set('city', f.city);
  if (f.condition) p.set('condition', f.condition);
  if (f.sort !== DEFAULT_SORT) p.set('sort', f.sort);
  const qs = p.toString();
  return qs ? `/listings?${qs}` : '/listings';
};

export default async function ListingsPage({ params }) {
  const t = await getT();
  const lang = await getLang();
  const f = parseFilters(params);
  const [options, results] = await Promise.all([getFilterOptions(), searchListings(f)]);
  const ceiling = options.priceMax || PRICE_MAX;
  const maxActive = f.maxPrice < ceiling;
  const filtered = isFiltered(f, ceiling);
  const num = (n) => Number(n).toLocaleString(lang);

  const activeFilters = [];
  if (f.q) {
    activeFilters.push({ label: `${t('listings.search')}: ${f.q}`, href: toHref({ ...f, q: '' }, ceiling) });
  }
  if (f.category) {
    const name = options.categories.find((c) => c.id === f.category)?.name;
    activeFilters.push({ label: name ?? t('listings.category'), href: toHref({ ...f, category: '' }, ceiling) });
  }
  if (f.type) {
    activeFilters.push({ label: t(`listings.type.${f.type}`), href: toHref({ ...f, type: '' }, ceiling) });
  }
  if (f.minPrice > PRICE_MIN) {
    activeFilters.push({
      label: `${t('listings.filter.minPrice')}: ${num(f.minPrice)}`,
      href: toHref({ ...f, minPrice: PRICE_MIN }, ceiling),
    });
  }
  if (maxActive) {
    activeFilters.push({
      label: `${t('listings.filter.maxPrice')}: ${num(f.maxPrice)}`,
      href: toHref({ ...f, maxPrice: ceiling }, ceiling),
    });
  }
  if (f.country) {
    activeFilters.push({
      label: `${t('listings.filter.country')}: ${f.country}`,
      href: toHref({ ...f, country: '' }, ceiling),
    });
  }
  if (f.city) {
    activeFilters.push({ label: `${t('listings.filter.city')}: ${f.city}`, href: toHref({ ...f, city: '' }, ceiling) });
  }
  if (f.condition) {
    activeFilters.push({ label: f.condition, href: toHref({ ...f, condition: '' }, ceiling) });
  }
  if (f.sort !== DEFAULT_SORT) {
    activeFilters.push({ label: t(`listings.sort.${f.sort}`), href: toHref({ ...f, sort: DEFAULT_SORT }, ceiling) });
  }

  return (
    <main className={`${styles.page} ${styles.pageFlush}`}>
      <div className={styles.layout}>
        <header className={styles.head}>
          <h1 className={styles.title}>{t('listings.title').split(' ').map((word, index) => (
            index === 0 ? word + ' ' : (
              <span key={index} className={styles.highlight}>
                {word}
              </span>
            )
          ))}</h1>
          <p className={styles.sub}>{t('listings.sub')}</p>

          <div className={filterStyles.searchRow}>
            <SearchForm t={t} f={f} ceiling={ceiling} />
            <input type="checkbox" id="filters-toggle" className={filterStyles.toggleInput} defaultChecked />
            <label htmlFor="filters-toggle" className={filterStyles.toggleBtn}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 5h18l-7 8v5l-4 2v-7z" /></svg>
              {t('listings.filters')}
            </label>
          </div>
        </header>

        <FilterPanel t={t} f={f} options={options} ceiling={ceiling} />

        <div className={styles.results}>
          {activeFilters.length > 0 && <ActiveFilters activeFilters={activeFilters} label={t('listings.filter.active')} />}

          {results.length > 0 ? (
            <ul className={styles.grid}>
              {results.map((l) => <ListingCard key={l.id} listing={l} labels={{ favorite: t('listings.favorite'), removeFavorite: t('listings.removeFavorite'), noImage: t('listings.noImage'), noRatings: t('listings.noRatings'), viewDetails: t('listings.viewDetails') }} />)}
            </ul>
          ) : (
            <div className={styles.empty} role="status">
              <h2>{filtered ? t('listings.emptyMatch') : t('listings.emptyNone')}</h2>
              <p>{filtered ? t('listings.emptyMatchText') : t('listings.emptyNoneText')}</p>
              {filtered && <Link href="/listings" className={styles.clear}>{t('listings.clear')}</Link>}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

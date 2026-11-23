'use client';

import { useEffect, useState } from 'react';
import { nextBid, reserveNotMet } from '@bikia/catalog/auctions';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import styles from './auctions.module.css';

const pad = (n) => String(n).padStart(2, '0');

function remaining(ms, t) {
  const d = Math.floor(ms / 86400000);
  const h = Math.floor(ms / 3600000) % 24;
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  if (d > 0) return `${d}${t('auc.d')} ${h}${t('auc.h')}`;
  if (h > 0) return `${h}${t('auc.h')} ${pad(m)}${t('auc.m')}`;
  return `${m}${t('auc.m')} ${pad(s)}${t('auc.s')}`;
}

export default function AuctionCard({ auction, state, endsOn }) {
  const { t, lang } = usePreferences();
  const [left, setLeft] = useState(null);

  useEffect(() => {
    const target = state === 'upcoming' ? Date.parse(auction.startAt) : Date.parse(auction.endAt);
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [auction.startAt, auction.endAt, state]);

  const money = (value) => Number(value).toLocaleString(lang);
  const timer = state === 'ended'
    ? `${t('auc.state.ended')} · ${endsOn}`
    : `${t(state === 'upcoming' ? 'auc.startsIn' : 'auc.endsIn')} ${left === null ? endsOn : remaining(left, t)}`;

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {auction.image ? <img src={auction.image} alt={auction.title} loading="lazy" /> : <span className={styles.noImage}>{t('auc.noImage')}</span>}
        <span className={`${styles.badge} ${styles[state]}`}>{t(`auc.state.${state}`)}</span>
        {reserveNotMet(auction) && state !== 'upcoming' && <span className={styles.reserve}>{t('auc.reserveNotMet')}</span>}
      </div>

      <div className={styles.body}>
        <span className={styles.cat}>{auction.category}</span>
        <h3> {auction.title} </h3>
        <p className={styles.meta}>{auction.location} · {auction.quantity} {auction.unit}</p>

        <div className={styles.priceRow}>
          <span>{t('auc.currentBid')}</span>
          <b>{money(auction.currentBid)} {t('auc.unit.egp')}</b>
        </div>


        <div className={styles.bidRow}>
          <span>{auction.bids} {t('auc.bids')}</span>
          <span>{t('auc.minBid')}: {money(nextBid(auction))}</span>
        </div>
        <p className={styles.timer}>{timer}</p>

      </div>
    </article>
  );
}

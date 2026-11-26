'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AUCTION_SELLER_ACTIONS } from '@bikia/catalog/auctions';
import FlairButton from '@bikia/ui/FlairButton';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { buildConvertedListing, buildRelaunchedAuction } from '@/lib/auctions/demo';
import { writeDemoRecord } from '@/lib/demo/client';
import styles from './AuctionSellerChoices.module.css';

export default function AuctionSellerChoices({ auction, decision, canChoose }) {
  const { t } = usePreferences();
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [completedDecision, setCompletedDecision] = useState(null);
  const currentDecision = decision ?? completedDecision;

  const choose = (action) => {
    if (busy || !canChoose || !auction) return;
    setBusy(action);
    setError('');
    const now = Date.now();
    try {
      let sellerDecision = { action, decidedAt: new Date(now).toISOString() };
      if (action === AUCTION_SELLER_ACTIONS.RELAUNCH) {
        const relaunched = buildRelaunchedAuction(auction, now);
        writeDemoRecord('auction', relaunched.id, relaunched);
        sellerDecision = { ...sellerDecision, relaunchedAuctionId: relaunched.id };
      } else if (action === AUCTION_SELLER_ACTIONS.CONVERT) {
        const listing = buildConvertedListing(auction, auction.creatorId, now);
        writeDemoRecord('listing', listing.id, listing);
        sellerDecision = { ...sellerDecision, listingId: listing.id };
      }
      writeDemoRecord('auction-patch', auction.id, { id: auction.id, sellerDecision });
      setCompletedDecision(sellerDecision);
      router.refresh();
    } catch {
      setError('unavailable');
    } finally {
      setBusy('');
    }
  };

  const targetHref = currentDecision?.relaunchedAuctionId ? `/auctions/${currentDecision.relaunchedAuctionId}` : currentDecision?.listingId ? `/listings/${currentDecision.listingId}` : '';

  return (
    <section className={styles.panel} aria-labelledby="auction-seller-choice-title">
      <div className={styles.copy}>
        <span className={styles.eyebrow}>{t('auc.seller.eyebrow')}</span>
        <h2 id="auction-seller-choice-title">{t(currentDecision ? 'auc.seller.doneTitle' : 'auc.seller.title')}</h2>
        <p>{t(currentDecision ? `auc.seller.done.${currentDecision.action}` : 'auc.seller.text')}</p>
      </div>
      {canChoose && !currentDecision && (
        <div className={styles.actions}>
          <FlairButton type="button" className={styles.action} disabled={Boolean(busy)} onClick={() => choose(AUCTION_SELLER_ACTIONS.RELAUNCH)}>
            {busy === AUCTION_SELLER_ACTIONS.RELAUNCH ? t('auc.seller.busy') : t('auc.seller.relaunch')}
          </FlairButton>
          <FlairButton type="button" className={styles.action} disabled={Boolean(busy)} onClick={() => choose(AUCTION_SELLER_ACTIONS.CONVERT)}>
            {busy === AUCTION_SELLER_ACTIONS.CONVERT ? t('auc.seller.busy') : t('auc.seller.convert')}
          </FlairButton>
          <FlairButton type="button" className={styles.action} disabled={Boolean(busy)} onClick={() => choose(AUCTION_SELLER_ACTIONS.DO_NOT_RELIST)}>
            {busy === AUCTION_SELLER_ACTIONS.DO_NOT_RELIST ? t('auc.seller.busy') : t('auc.seller.doNotRelist')}
          </FlairButton>
        </div>
      )}
      {targetHref && (
        <Link href={targetHref} className={styles.link}>
          {t(currentDecision.action === AUCTION_SELLER_ACTIONS.CONVERT ? 'auc.seller.viewListing' : 'auc.seller.viewAuction')}
        </Link>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {t(`auc.seller.err.${error}`)}
        </p>
      )}
    </section>
  );
}

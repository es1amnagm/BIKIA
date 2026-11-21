'use client';

import { useEffect, useState } from 'react';
import { useLoginGate } from '@/components/auth/LoginGate';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { logAction } from '@/lib/log';
import FlairButton from '@bikia/ui/FlairButton';
import styles from './listings.module.css';

const INSPECTION_FEE_CAP = 200;
const INSPECTION_FEE_SHARE = 3;

function toNumber(value) {
  const number = Number(String(value ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(number) ? number : 0;
}

function clampQuantity(value, minimum, maximum) {
  const wanted = toNumber(value) || minimum;
  if (wanted < minimum) return minimum;
  if (maximum > 0 && wanted > maximum) return maximum;
  return wanted;
}

function inspectionFee(price) {
  return Math.min(INSPECTION_FEE_CAP, Math.round(toNumber(price) / INSPECTION_FEE_SHARE));
}

export default function ListingActions({ listing }) {
  const { t } = usePreferences();
  const gate = useLoginGate();
  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectSent, setInspectSent] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [buyState, setBuyState] = useState('idle');
  const [buyError, setBuyError] = useState('');
  const minimumOrder = toNumber(listing.minimumOrder) || 1;
  const availableQuantity = toNumber(listing.quantity);
  const [quantity, setQuantity] = useState(String(minimumOrder));
  const [note, setNote] = useState('');

  const requestedQuantity = clampQuantity(quantity, minimumOrder, availableQuantity);
  const estimatedTotal = toNumber(listing.price) * requestedQuantity;
  const fee = inspectionFee(listing.price);

  const closeOverlays = () => {
    setInspectOpen(false);
    setBuyOpen(false);
  };

  const openInspect = () => {
    if (!gate || !gate.requireLogin('inspect')) return;
    setInspectSent(false);
    setInspectOpen(true);
  };

  const openBuy = () => {
    if (!gate || !gate.requireLogin('buy')) return;
    setQuantity(String(minimumOrder));
    setNote('');
    setBuyError('');
    setBuyState('idle');
    setBuyOpen(true);
  };

  const confirmInspect = () => {
    logAction('listings.inspectionRequest', { id: String(listing.id), fee });
    setInspectSent(true);
  };

  const confirmBuy = async (event) => {
    event.preventDefault();
    setBuyState('sending');
    setBuyError('');
    try {
      const response = await fetch('/api/purchase-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: String(listing.id), quantity: requestedQuantity, noteToSeller: note }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setBuyError(payload.code ?? 'unavailableService');
        setBuyState('idle');
        return;
      }
      logAction('listings.purchaseRequest', { id: String(listing.id), quantity: requestedQuantity });
      setBuyState('sent');
    } catch {
      setBuyError('unavailableService');
      setBuyState('idle');
    }
  };

  useEffect(() => {
    if (!inspectOpen && !buyOpen) return undefined;
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setInspectOpen(false);
      setBuyOpen(false);
    };
    const body = document.body.style;
    const overflow = body.overflow;
    body.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      body.overflow = overflow;
    };
  }, [inspectOpen, buyOpen]);

  return (
    <div className={styles.actionRow}>
      <FlairButton type="button" className={styles.inspectBtn} onClick={openInspect}>{t('listings.preview')}</FlairButton>
      <FlairButton type="button" className={styles.buyBtn} onClick={openBuy}>{t('listings.buy')}</FlairButton>
      {inspectOpen && (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="inspect-title" onMouseDown={(event) => { if (event.target === event.currentTarget) closeOverlays(); }}>
          <div className={styles.buyPanel}>
            <h2 id="inspect-title">{t('listings.inspect.title')}</h2>
            <p className={styles.buyItem}>{listing.title}</p>
            {inspectSent ? (
              <p className={styles.buyDone}>{t('listings.inspect.done')}</p>
            ) : (
              <p className={styles.buyTotal}>{t('listings.inspect.fee')}: <b>{fee.toLocaleString('en-US')} EGP</b></p>
            )}
            <div className={styles.buyActions}>
              {!inspectSent && <FlairButton type="button" className={styles.buyBtn} onClick={confirmInspect}>{t('listings.inspect.send')}</FlairButton>}
              <FlairButton type="button" className={styles.inspectBtn} onClick={closeOverlays}>{inspectSent ? t('listings.close') : t('listings.buy.cancel')}</FlairButton>
            </div>
          </div>
        </div>
      )}
      {buyOpen && (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="buy-title" onMouseDown={(event) => { if (event.target === event.currentTarget) closeOverlays(); }}>
          <form className={styles.buyPanel} onSubmit={confirmBuy}>
            <h2 id="buy-title">{t('listings.buy.title')}</h2>
            <p className={styles.buyItem}>{listing.title}</p>
            {buyState === 'sent' ? (
              <p className={styles.buyDone}>{t('orders.requestSent')}</p>
            ) : (
              <>
                <label className={styles.buyField}>
                  <span>{t('listings.buy.qty')}</span>
                  <input type="number" min={minimumOrder} max={availableQuantity || undefined} step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
                </label>
                <label className={styles.buyField}>
                  <span>{t('orders.noteLabel')}</span>
                  <textarea maxLength={500} rows={3} placeholder={t('orders.notePlaceholder')} value={note} onChange={(event) => setNote(event.target.value)} />
                </label>
                <p className={styles.buyTotal}>{t('listings.buy.total')}: <b>{estimatedTotal.toLocaleString('en-US', { maximumFractionDigits: 2 })} EGP</b></p>
                {buyError && <p className={styles.buyError}>{t(`orders.err.${buyError}`)}</p>}
              </>
            )}
            <div className={styles.buyActions}>
              {buyState !== 'sent' && <FlairButton type="submit" className={styles.buyBtn} disabled={buyState === 'sending'}>{buyState === 'sending' ? t('orders.sending') : t('listings.buy.send')}</FlairButton>}
              <FlairButton type="button" className={styles.inspectBtn} onClick={closeOverlays}>{buyState === 'sent' ? t('listings.close') : t('listings.buy.cancel')}</FlairButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MIN_INCREMENT, MIN_STARTING_PRICE } from '@bikia/catalog/auctions';
import { getAuctionProducts } from '@/lib/auctions/mock';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import FlairButton from '@bikia/ui/FlairButton';
import Loader from '@bikia/ui/Loader';
import { logAction } from '@/lib/log';
import styles from '../auctions.module.css';

const EMPTY = { productId: '', startPrice: '', increment: '', reserve: '', startAt: '', endAt: '' };
const SAVE_MS = 700;

export default function CreateAuctionForm() {
  const { t } = usePreferences();
  const products = getAuctionProducts();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const product = products.find((item) => item.id === form.productId);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const price = Number(form.startPrice);
    const increment = Number(form.increment);
    const start = Date.parse(form.startAt);
    const end = Date.parse(form.endAt);
    const found = {};

    if (!product) found.product = t('auc.err.product');
    if (!Number.isFinite(price) || price < MIN_STARTING_PRICE) found.startPrice = t('auc.err.startPrice');
    if (!Number.isFinite(increment) || increment < MIN_INCREMENT) found.increment = t('auc.err.increment');
    if (form.reserve !== '' && Number(form.reserve) < price) found.reserve = t('auc.err.reserve');
    if (!start) found.startAt = t('auc.err.startAt');
    if (!end || end <= start) found.endAt = t('auc.err.endAt');

    setErrors(found);
    if (Object.keys(found).length) return;

    logAction('auctions.create', {
      productId: form.productId,
      startPrice: price,
      increment,
      reserve: form.reserve,
      startAt: form.startAt,
      endAt: form.endAt,
    });
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setDone(true);
    }, SAVE_MS);
  };

  const reset = () => {
    setForm(EMPTY);
    setErrors({});
    setDone(false);
  };

  return (
    <main className={`${styles.page} ${styles.formPage}`}>
      <Link href="/auctions" className={styles.back}>
        ← {t('auctions.title')}
      </Link>
      <h1 className={styles.formTitle}>
        {t('auc.form.title')
          .split(' ')
          .map((word, i, words) =>
            i === 0 ? (
              word + ' '
            ) : (
              <span key={i} className={styles.highlight}>
                {i === words.length - 1 ? word : word + ' '}
              </span>
            ),
          )}
      </h1>
      <p className={styles.sub}>{t('auc.form.sub')}</p>

      {done ? (
        <div className={styles.success} role="status">
          <h2>{t('auc.ok.title')}</h2>
          <p>{t('auc.ok.text')}</p>
          <div className={styles.formActions}>
            <FlairButton type="button" className={styles.applyBtn} onClick={reset}>
              {t('auc.ok.again')}
            </FlairButton>
            <Link href="/auctions" className={styles.cancel}>
              {t('auc.form.cancel')}
            </Link>
          </div>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit} noValidate>
          <div className={styles.fGroup}>
            <label className={styles.fLabel} htmlFor="auc-product">
              {t('auc.form.product')}
            </label>
            <div className={styles.selectWrap}>
              <select id="auc-product" className={styles.field} value={form.productId} onChange={set('productId')} aria-invalid={Boolean(errors.product)}>
                <option value="">{t('auc.form.productPh')}</option>
                {products.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
              <svg className={styles.caret} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
            {errors.product && <span className={styles.err}>{errors.product}</span>}
          </div>

          {product && (
            <div className={styles.details}>
              <h2>{t('auc.form.details')}</h2>
              <dl>
                <div>
                  <dt>{t('auc.form.category')}</dt>
                  <dd>{product.category}</dd>
                </div>
                <div>
                  <dt>{t('auc.form.condition')}</dt>
                  <dd>{t(`listings.cond.${product.condition}`)}</dd>
                </div>
                <div>
                  <dt>{t('auc.form.quantity')}</dt>
                  <dd>
                    {product.quantity} {product.unit}
                  </dd>
                </div>
                <div>
                  <dt>{t('auc.form.location')}</dt>
                  <dd>{product.location}</dd>
                </div>
              </dl>
            </div>
          )}

          <div className={styles.fGroup}>
            <label className={styles.fLabel} htmlFor="auc-price">
              {t('auc.form.startPrice')}
            </label>
            <input id="auc-price" className={styles.field} type="number" inputMode="numeric" min={MIN_STARTING_PRICE} step="50" value={form.startPrice} onChange={set('startPrice')} aria-invalid={Boolean(errors.startPrice)} />
            <span className={styles.hint}>{t('auc.form.startPriceHint')}</span>
            {errors.startPrice && <span className={styles.err}>{errors.startPrice}</span>}
          </div>

          <div className={styles.fGroup}>
            <label className={styles.fLabel} htmlFor="auc-increment">
              {t('auc.form.increment')}
            </label>
            <input id="auc-increment" className={styles.field} type="number" inputMode="numeric" min={MIN_INCREMENT} step="10" value={form.increment} onChange={set('increment')} aria-invalid={Boolean(errors.increment)} />
            <span className={styles.hint}>{t('auc.form.incrementHint')}</span>
            {errors.increment && <span className={styles.err}>{errors.increment}</span>}
          </div>

          <div className={styles.fGroup}>
            <label className={styles.fLabel} htmlFor="auc-reserve">
              {t('auc.form.reserve')}
            </label>
            <input id="auc-reserve" className={styles.field} type="number" inputMode="numeric" min="0" step="50" value={form.reserve} onChange={set('reserve')} aria-invalid={Boolean(errors.reserve)} />
            <span className={styles.hint}>{t('auc.form.reserveHint')}</span>
            {errors.reserve && <span className={styles.err}>{errors.reserve}</span>}
          </div>

          <div className={styles.fGroup}>
            <label className={styles.fLabel} htmlFor="auc-start">
              {t('auc.form.startAt')}
            </label>
            <input id="auc-start" className={styles.field} type="datetime-local" value={form.startAt} onChange={set('startAt')} aria-invalid={Boolean(errors.startAt)} />
            {errors.startAt && <span className={styles.err}>{errors.startAt}</span>}
          </div>

          <div className={styles.fGroup}>
            <label className={styles.fLabel} htmlFor="auc-end">
              {t('auc.form.endAt')}
            </label>
            <input id="auc-end" className={styles.field} type="datetime-local" value={form.endAt} onChange={set('endAt')} aria-invalid={Boolean(errors.endAt)} />
            {errors.endAt && <span className={styles.err}>{errors.endAt}</span>}
          </div>

          <div className={styles.formActions}>
            <FlairButton type="submit" className={styles.applyBtn} disabled={saving}>
              {saving ? <Loader size="0.6px" /> : t('auc.form.submit')}
            </FlairButton>
            <Link href="/auctions" className={styles.cancel}>
              {t('auc.form.cancel')}
            </Link>
          </div>
        </form>
      )}
    </main>
  );
}

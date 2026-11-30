import { useCallback, useState } from 'react';
import { Modal, Toast } from '../Orders/components/Feedback';
import { useStrings } from '../Orders/useStrings';
import PageIntro from '../AdminShared/PageIntro';
import '../AdminShared/admin-sections.css';
import { FAV_STRINGS, MOCK_FAVORITES } from './strings';

function HeartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z" />
    </svg>
  );
}

// Favorites page. Mock data + local state only (no backend yet).
export default function AdminFavorites({ lang = 'en' }) {
  const { s, dir } = useStrings(FAV_STRINGS, lang);
  const money = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(n);
  const L = lang === 'ar' ? 'ar' : 'en';
  const [items, setItems] = useState(MOCK_FAVORITES);
  const [cart, setCart] = useState([]);
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);
  const say = (text) => setToast({ text, k: Date.now() });
  const num = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(n);

  const remove = (item) => {
    setItems((list) => list.filter((x) => x.id !== item.id));
    setDetail(null);
    say(s('removedToast', { name: item.name[L] }));
  };
  const addToCart = (item) => {
    setCart((c) => (c.includes(item.id) ? c : [...c, item.id]));
    say(s('cartToast', { name: item.name[L] }));
  };

  return (
    <div className="ux-root" dir={dir}>
      <PageIntro title={s('title')} subtitle={s('subtitle')} badge={s('count', { n: num(items.length) })} extra={cart.length ? s('cartCount', { n: num(cart.length) }) : null} />

      {items.length === 0 ? (
        <div className="so-empty">
          <strong>{s('emptyTitle')}</strong>
          <span>{s('emptyDesc')}</span>
        </div>
      ) : (
        <ul className="fav-grid">
          {items.map((item) => {
            const inCart = cart.includes(item.id);
            return (
              <li key={item.id} className="fav-card">
                <div className={`fav-media fav-tone${item.tone}`} aria-hidden="true">
                  <span className="fav-initial">{item.name[L].slice(0, 1)}</span>
                  <span className="fav-heart"><HeartIcon /></span>
                </div>
                <div className="fav-body">
                  <span className="fav-cat">{item.category[L]}</span>
                  <h3 className="fav-name">{item.name[L]}</h3>
                  <p className="fav-price">
                    <strong>{money(item.price)}</strong> <span>{s('perUnit', { unit: item.unit[L] })}</span>
                  </p>
                  <dl className="fav-meta">
                    <div><dt>{s('available')}</dt><dd>{num(item.qty)} {item.unit[L]}</dd></div>
                    <div><dt>{s('seller')}</dt><dd>{item.seller}</dd></div>
                  </dl>
                </div>
                <div className="fav-actions">
                  <button type="button" className="ux-btn ux-btnPrimary" onClick={() => addToCart(item)} disabled={inCart}>{inCart ? s('inCart') : s('addToCart')}</button>
                  <button type="button" className="ux-btn" onClick={() => setDetail(item)}>{s('viewDetails')}</button>
                  <button type="button" className="ux-btn ux-btnDanger" onClick={() => remove(item)}>{s('remove')}</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {detail && (
        <Modal
          title={s('detailsTitle')}
          closeLabel={s('close')}
          onClose={() => setDetail(null)}
          footer={
            <>
              <button type="button" className="so-btn" onClick={() => setDetail(null)}>{s('close')}</button>
              <button type="button" className="so-btn so-primary" onClick={() => { addToCart(detail); setDetail(null); }}>{s('addToCart')}</button>
            </>
          }
        >
          <h3 className="ux-modalTitle">{detail.name[L]}</h3>
          <dl className="ux-detail">
            <div><dt>{s('price')}</dt><dd>{money(detail.price)} {s('perUnit', { unit: detail.unit[L] })}</dd></div>
            <div><dt>{s('available')}</dt><dd>{num(detail.qty)} {detail.unit[L]}</dd></div>
            <div><dt>{s('seller')}</dt><dd>{detail.seller}</dd></div>
            <div><dt>{s('category')}</dt><dd>{detail.category[L]}</dd></div>
            <div><dt>{s('location')}</dt><dd>{detail.location[L]}</dd></div>
          </dl>
        </Modal>
      )}
      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}

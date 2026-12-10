'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import FlairButton from '@bikia/ui/FlairButton';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import styles from './BackToTop.module.css';

const HIDE_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'];
const BOT_HIDE_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password'];

export default function BackToTop() {
  const pathname = usePathname();
  const { t, dir } = usePreferences();
  const [visible, setVisible] = useState(false);

  const hidden = HIDE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const aboveAsk = !BOT_HIDE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

  useEffect(() => {
    if (hidden) {
      setVisible(false);
      return undefined;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > 280);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [hidden, pathname]);

  if (hidden) return null;

  const label = t('terms.backToTop');
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  return (
    <div
      className={styles.wrap}
      dir={dir}
      data-visible={visible || undefined}
      data-above-ask={aboveAsk || undefined}
    >
      <FlairButton
        type="button"
        className={styles.btn}
        aria-label={label}
        aria-hidden={!visible || undefined}
        tabIndex={visible ? 0 : -1}
        onClick={scrollToTop}
      >
        <svg
          className={styles.arrow}
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
        <span className={styles.text}>{label}</span>
      </FlairButton>
    </div>
  );
}

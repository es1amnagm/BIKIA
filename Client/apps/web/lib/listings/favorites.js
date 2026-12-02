'use client';

import { getSessionUser } from '@/lib/auth/client';

export const FAVORITES_KEY = 'bikia:favorites';
export const FAVORITES_EVENT = 'bikia:favorites-updated';

function getUserScope() {
  if (typeof window === 'undefined') return 'guest';
  const user = getSessionUser();
  return user?.userId || user?.id || user?.sub || user?.email || 'guest';
}

function getScopedFavoritesKey() {
  const scope = getUserScope();
  return `${FAVORITES_KEY}:${scope}`;
}

export function readFavorites() {
  if (typeof window === 'undefined') return [];
  const scope = getUserScope();
  if (scope === 'guest') return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(getScopedFavoritesKey()) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function writeFavorites(favorites) {
  if (typeof window === 'undefined') return;
  const scope = getUserScope();
  if (scope === 'guest') return;
  window.localStorage.setItem(getScopedFavoritesKey(), JSON.stringify(favorites));
  window.dispatchEvent(new Event(FAVORITES_EVENT));
}

if (typeof window !== 'undefined') {
  window.addEventListener('bikia-auth-change', () => {
    window.dispatchEvent(new Event(FAVORITES_EVENT));
  });
}

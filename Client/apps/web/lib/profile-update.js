'use client';

import { getSessionUser } from '@/lib/auth/client';

export const PROFILE_KEY = 'bikia:profile-update';
export const PROFILE_EVENT = 'bikia:profile-updated';

let cache = null;
let cacheKey = '';

function getScopedProfileKey() {
  if (typeof window === 'undefined') return `${PROFILE_KEY}:guest`;
  const user = getSessionUser();
  const scope = user?.userId || user?.id || user?.sub || user?.email || 'guest';
  return `${PROFILE_KEY}:${scope}`;
}

export function readProfileUpdate() {
  if (typeof window === 'undefined') return {};
  const key = getScopedProfileKey();
  if (key.endsWith(':guest')) return {};
  if (cache && cacheKey === key) return cache;
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    cache = value && typeof value === 'object' ? value : {};
    cacheKey = key;
  } catch {
    cache = {};
    cacheKey = key;
  }
  return cache;
}

export function reloadProfileUpdate() {
  cache = null;
  cacheKey = '';
  return readProfileUpdate();
}

export function writeProfileUpdate(update) {
  const key = getScopedProfileKey();
  if (key.endsWith(':guest')) return {};
  const next = { ...readProfileUpdate(), ...update };
  cache = next;
  cacheKey = key;
  try {
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    cache = next;
  }
  window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail: next }));
  return next;
}

if (typeof window !== 'undefined') {
  window.addEventListener('bikia-auth-change', () => {
    const next = reloadProfileUpdate();
    window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail: next }));
  });
}

export function fileToAvatarDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const source = String(reader.result ?? '');
      const image = new Image();
      image.onload = () => {
        try {
          const size = 128;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const context = canvas.getContext('2d');
          if (!context) {
            resolve(source);
            return;
          }
          const ratio = Math.min(size / (image.width || 1), size / (image.height || 1));
          const width = image.width * ratio;
          const height = image.height * ratio;
          context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } catch {
          resolve(source);
        }
      };
      image.onerror = () => resolve(source);
      image.src = source;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

const MAX_AGE = 30 * 24 * 60 * 60;

function cookieName(kind, id) {
  return `bikia_demo_${kind}_${encodeURIComponent(id)}`;
}

export function writeDemoRecord(kind, id, value) {
  const encoded = encodeURIComponent(JSON.stringify(value));
  if (encoded.length > 3800) throw new Error('Demo record is too large.');
  document.cookie = `${cookieName(kind, id)}=${encoded}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax`;
}

export function readDemoRecord(kind, id) {
  const name = `${cookieName(kind, id)}=`;
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(name));
  if (!cookie) return null;
  try {
    return JSON.parse(decodeURIComponent(cookie.slice(name.length)));
  } catch {
    return null;
  }
}

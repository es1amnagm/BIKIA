import { cookies } from 'next/headers';

const PREFIX = 'bikia_demo_';

function parseRecord(value) {
  if (!value) return null;
  try {
    return JSON.parse(decodeURIComponent(value));
  } catch {
    return null;
  }
}

export async function readDemoRecord(kind, id) {
  const store = await cookies();
  const name = `${PREFIX}${kind}_${encodeURIComponent(id)}`;
  return parseRecord(store.get(name)?.value);
}

export async function readDemoRecords(kind) {
  const store = await cookies();
  const prefix = `${PREFIX}${kind}_`;
  return store
    .getAll()
    .filter((cookie) => cookie.name.startsWith(prefix))
    .map((cookie) => parseRecord(cookie.value))
    .filter(Boolean);
}

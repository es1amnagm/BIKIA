import { randomUUID } from 'node:crypto';

const STORE_KEY = '__bikiaOrdersMockStore';

function state() {
  globalThis[STORE_KEY] ??= { requests: new Map() };
  return globalThis[STORE_KEY];
}

export function allRequests() {
  return [...state().requests.values()];
}

export function findRequest(id) {
  return state().requests.get(id) ?? null;
}

export function insertRequest(request) {
  const stored = { ...request, id: randomUUID() };
  state().requests.set(stored.id, stored);
  return stored;
}

export function updateRequest(id, patch) {
  const current = state().requests.get(id);
  if (!current) return null;
  const next = { ...current, ...patch };
  state().requests.set(id, next);
  return next;
}

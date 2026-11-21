const hits = new Map();
let lastSweep = 0;

export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [entryKey, timestamps] of hits) {
      if (!timestamps.length || now - timestamps[timestamps.length - 1] > 3_600_000) hits.delete(entryKey);
    }
  }
  const recent = (hits.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000)) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true };
}

export function clientIp(request) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  return (forwardedFor ? forwardedFor.split(',')[0].trim() : request.headers.get('x-real-ip')) || 'unknown';
}

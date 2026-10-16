import { NextResponse } from 'next/server';
import type { Limit } from './rate-limit';

const MAX_BODY = 8 * 1024;

/** Parse a small JSON body; null when it is missing, malformed or oversized. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    const text = await req.text();
    return text.length > MAX_BODY ? null : JSON.parse(text);
  } catch { return null; }
}

export function tooMany(l: Extract<Limit, { ok: false }>) {
  return NextResponse.json(
    { error: 'Too many attempts. Please wait a moment and try again.', retryAfter: l.retryAfter },
    { status: 429, headers: { 'Retry-After': String(l.retryAfter) } },
  );
}

/** field -> first message, in the shape the forms render */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    if (!i.path.length) { out.form ??= 'Invalid request.'; continue; } // whole-body problems: never echo parser internals
    out[String(i.path[0])] ??= i.message;
  }
  return out;
}

export const GENERIC_ERROR = 'Something went wrong. Please try again.';

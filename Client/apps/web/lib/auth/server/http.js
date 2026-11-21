import { NextResponse } from 'next/server';

const MAX_BODY = 8 * 1024;

export async function readJson(request) {
  try {
    const text = await request.text();
    return text.length > MAX_BODY ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

export function tooMany(limit) {
  return NextResponse.json(
    { error: 'Too many attempts. Please wait a moment and try again.', retryAfter: limit.retryAfter },
    { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
  );
}

export function fieldErrors(issues) {
  const errors = {};
  for (const issue of issues) {
    if (!issue.path.length) {
      errors.form ??= 'Invalid request.';
      continue;
    }
    errors[String(issue.path[0])] ??= issue.message;
  }
  return errors;
}

export const GENERIC_ERROR = 'Something went wrong. Please try again.';

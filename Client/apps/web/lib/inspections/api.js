import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/server/guard';

const MESSAGES = {
    auth: 'Sign in required.',
    notFound: 'That inspection was not found.',
    notAllowed: 'Only the listing seller can complete this inspection.',
    invalidState: 'This inspection is not available right now.',
    invalidData: 'Choose a listing or auction to inspect.',
    unavailable: 'Inspections are unavailable right now.',
};

export async function currentSubject() {
    const session = await getSession().catch(() => null);
    return session?.sub ?? null;
}

export function unauthorized() {
    return NextResponse.json({ error: MESSAGES.auth, code: 'auth' }, { status: 401 });
}

export function failure(result) {
    const body = { error: MESSAGES[result.code] ?? MESSAGES.unavailable, code: result.code };
    return NextResponse.json(body, { status: result.status });
}

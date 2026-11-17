'use client';

import FlairButton from '@/components/ui/FlairButton';
import { useLoginGate } from '@/components/auth/LoginGate';
import { usePreferences } from '@/components/providers/PreferencesProvider';

/** The "Create listing" link: signed-out visitors get the sign-in popup instead. */
export default function CreateListingButton({ className }) {
  const gate = useLoginGate();
  const { t } = usePreferences();
  const onClick = (e) => { if (gate && !gate.requireLogin('create')) e.preventDefault(); };
  return <FlairButton href="/listings/new" className={className} onClick={onClick}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>{t('listings.create')}</FlairButton>;
}

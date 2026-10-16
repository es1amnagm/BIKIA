'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FlairButton from '@/components/ui/FlairButton';
import { LockIcon } from '@/components/auth/fields';

/**
 * A dashboard tile that needs an account. For guests it opens an explanation with a way to sign in or register.
 * This is only the friendly face: the real protection is server-side (see lib/auth/guard.ts requireUser()).
 */
export default function GuestGate({ label, what }: { label: string; what: string }) {
  const id = useId();
  const dlg = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []); // the dialog is portalled to <body> so dashboard card styles can't leak into it
  return (
    <>
      <button type="button" className="dash-lock" onClick={() => dlg.current?.showModal()} aria-haspopup="dialog">
        <span>{label}</span>
        <b aria-hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg></b>
        <i>Account required</i>
      </button>

      {mounted && createPortal(
      <dialog ref={dlg} className="gate" aria-labelledby={`${id}-t`} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}>
        <div className="gate-body">
          <div className="lf-done-ic"><LockIcon /></div>
          <h2 id={`${id}-t`}>Account required</h2>
          <p>{what} Sign in or create a free account to continue. You can keep browsing as a guest in the meantime.</p>
          <div className="lf-actions">
            {/* signing in from a guest session: clear the guest cookie and return to the sign-in screen */}
            <form action="/api/auth/logout" method="post"><FlairButton type="submit" className="lf-submit">Sign in</FlairButton></form>
            <FlairButton href="/register" className="lf-guest">Create account</FlairButton>
            <button type="button" className="lf-linkbtn" onClick={() => dlg.current?.close()}>Not now</button>
          </div>
        </div>
      </dialog>, document.body)}
    </>
  );
}

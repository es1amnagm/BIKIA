'use client';
import { useState, type MouseEvent, type Ref, type ReactNode } from 'react';
import Link from 'next/link';
import { PASSWORD_RULES } from '@/lib/auth/auth-schema';

/* Field primitives for the account screens. They reuse the login form's markup and classes (.lf-field, .lf-input, .lf-pw, .lf-err) so every screen looks identical. */

const Icon = ({ children }: { children: React.ReactNode }) => (
  <span className="lf-ic" aria-hidden>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  </span>
);

type Common = { id: string; label: string; value: string; onChange: (v: string) => void; onBlur?: () => void; error?: string; disabled?: boolean; inputRef?: Ref<HTMLInputElement>; hint?: string };

export function EmailField({ id, label, value, onChange, onBlur, error, disabled, inputRef, hint }: Common) {
  const desc = [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="lf-field">
      <label htmlFor={id}>{label}</label>
      <div className="lf-input">
        <Icon><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></Icon>
        <input ref={inputRef} id={id} name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
          placeholder="you@company.com" disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}
          aria-invalid={!!error} aria-describedby={desc} />
      </div>
      {hint && !error && <span id={`${id}-hint`} className="lf-hint">{hint}</span>}
      {error && <span id={`${id}-err`} className="lf-err">{error}</span>}
    </div>
  );
}

export function PasswordField({ id, label, value, onChange, onBlur, error, disabled, inputRef, autoComplete, rules }: Common & { autoComplete: 'new-password' | 'current-password'; rules?: boolean }) {
  const [show, setShow] = useState(false);
  const desc = [error && `${id}-err`, rules && `${id}-rules`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="lf-field">
      <label htmlFor={id}>{label}</label>
      <div className="lf-pw">
        <Icon><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></Icon>
        <input ref={inputRef} id={id} name={autoComplete === 'new-password' ? 'new-password' : 'password'} type={show ? 'text' : 'password'} autoComplete={autoComplete}
          placeholder="••••••••" disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}
          aria-invalid={!!error} aria-describedby={desc} />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
      </div>
      {rules && (
        <ul id={`${id}-rules`} className="lf-rules" aria-label="Password requirements">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(value);
            return <li key={r.id} className={ok ? 'ok' : ''}>{r.label}<span className="sr-only">{ok ? ' (met)' : ' (not met)'}</span></li>;
          })}
        </ul>
      )}
      {error && <span id={`${id}-err`} className="lf-err">{error}</span>}
    </div>
  );
}

export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>
);
export const MailIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
);
export const AlertIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
);
export const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
);

/**
 * "Back to sign in". On the account pages it is a normal Next Link. Inside the 3D container (a separate React root with no
 * Next router) `onBack` is supplied and it becomes a plain anchor that calls it instead, so Link/router hooks never run there.
 */
export const backClick = (onBack?: () => void) => onBack
  ? (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); onBack(); }
  : undefined;

export function BackLink({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  return onBack ? <a href="/" onClick={backClick(onBack)}>{children}</a> : <Link href="/">{children}</Link>;
}

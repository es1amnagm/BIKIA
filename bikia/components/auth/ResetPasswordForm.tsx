'use client';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { resetSchema } from '@/lib/auth/auth-schema';
import { resetPassword } from '@/lib/auth/auth-service';
import FlairButton from '@/components/ui/FlairButton';
import { AlertIcon, CheckIcon, PasswordField } from './fields';

type Fields = 'password' | 'confirmPassword';
type Errors = Partial<Record<Fields, string>>;
const ORDER: Fields[] = ['password', 'confirmPassword'];

export default function ResetPasswordForm() {
  const id = useId();
  // token lives only in memory: it is read from the e-mailed link once, then removed from the address bar/history
  const [token, setToken] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [v, setV] = useState({ password: '', confirmPassword: '' });
  const [touched, setTouched] = useState<Partial<Record<Fields, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [server, setServer] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'invalid'>('idle');
  const refs = { password: useRef<HTMLInputElement>(null), confirmPassword: useRef<HTMLInputElement>(null) };
  const doneRef = useRef<HTMLHeadingElement>(null);
  const busy = status === 'loading';

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token');
    if (t) { setToken(t); window.history.replaceState(null, '', window.location.pathname); }
    setChecked(true);
  }, []);

  const local = useMemo<Errors>(() => {
    const r = resetSchema.safeParse({ token: token ?? 'x'.repeat(32), ...v });
    const out: Errors = {};
    if (!r.success) for (const i of r.error.issues) { const k = i.path[0] as Fields; if (ORDER.includes(k)) out[k] ??= i.message; }
    if (!v.confirmPassword && !submitted) delete out.confirmPassword;
    return out;
  }, [v, token, submitted]);

  const shown = (k: Fields) => server[k] ?? (touched[k] || submitted ? local[k] : undefined);
  const set = (k: Fields) => (val: string) => { setV((p) => ({ ...p, [k]: val })); setServer((p) => ({ ...p, [k]: undefined })); setFormError(null); };
  const blur = (k: Fields) => () => setTouched((p) => ({ ...p, [k]: true }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !token) return;
    setSubmitted(true);
    const bad = ORDER.find((k) => local[k]);
    if (bad) { refs[bad].current?.focus(); return; }
    setFormError(null); setStatus('loading');
    const r = await resetPassword({ token, ...v });
    if (r.ok) { setToken(null); setV({ password: '', confirmPassword: '' }); setStatus('done'); setTimeout(() => doneRef.current?.focus(), 0); return; }
    if (r.code === 'INVALID_TOKEN') { setToken(null); setStatus('invalid'); setTimeout(() => doneRef.current?.focus(), 0); return; }
    setStatus('idle');
    const f = (r.fields ?? {}) as Errors;
    setServer(f);
    const first = ORDER.find((k) => f[k]);
    if (first) refs[first].current?.focus(); else setFormError(r.error);
  }

  if (!checked) return <div className="lf lf-done"><div className="lf-wait"><span className="spin" aria-hidden /></div></div>;

  if (status === 'done') {
    return (
      <div className="lf lf-done" role="status">
        <div className="lf-done-ic"><CheckIcon /></div>
        <h2 ref={doneRef} tabIndex={-1}>Password updated</h2>
        <p className="lf-sub">Your password has been changed. Sign in with your new password.</p>
        <div className="lf-actions"><FlairButton href="/?reset=1" className="lf-submit">Back to sign in</FlairButton></div>
      </div>
    );
  }

  if (status === 'invalid' || !token) {
    return (
      <div className="lf lf-done" role="alert">
        <div className="lf-done-ic is-warn"><AlertIcon /></div>
        <h2 ref={doneRef} tabIndex={-1}>Link not valid</h2>
        <p className="lf-sub">This reset link is invalid, has expired, or has already been used. Request a new one to continue. If you opened it from your email, use the link in the message again.</p>
        <div className="lf-actions">
          <FlairButton href="/forgot-password" className="lf-submit">Request a new link</FlairButton>
          <Link href="/" className="lf-linkbtn">Back to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="lf" aria-labelledby={`${id}-h`} aria-busy={busy}>
      <h2 id={`${id}-h`}>Set a new password</h2>
      <p className="lf-sub">Choose a new password for your account.</p>

      <div role="alert" aria-live="assertive" className={formError ? 'lf-alert' : 'sr-only'}>{formError}</div>

      <PasswordField id={`${id}-p`} label="New password" value={v.password} onChange={set('password')} onBlur={blur('password')} error={shown('password')} disabled={busy} inputRef={refs.password} autoComplete="new-password" rules />
      <PasswordField id={`${id}-c`} label="Confirm new password" value={v.confirmPassword} onChange={set('confirmPassword')} onBlur={blur('confirmPassword')} error={shown('confirmPassword')} disabled={busy} inputRef={refs.confirmPassword} autoComplete="new-password" />

      <FlairButton type="submit" className="lf-submit lf-gap" disabled={busy}>
        {busy ? <><span className="spin" aria-hidden /> Updating…</> : 'Update Password'}
      </FlairButton>
    </form>
  );
}

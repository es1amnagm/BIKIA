'use client';
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { registerSchema } from '@/lib/auth/auth-schema';
import { registerAccount } from '@/lib/auth/auth-service';
import FlairButton from '@/components/ui/FlairButton';
import { BackLink, backClick, CheckIcon, EmailField, MailIcon, PasswordField } from './fields';

type Fields = 'email' | 'password' | 'confirmPassword';
type Errors = Partial<Record<Fields, string>>;
const ORDER: Fields[] = ['email', 'password', 'confirmPassword'];

/** The page version: same behaviour as before (Next router for the redirect). */
export default function RegisterForm() {
  const router = useRouter();
  return <RegisterFormBody onDone={() => router.push('/dashboard')} />;
}

/** The form itself. No router hooks and no Link unless `onBack` is absent, so it can also live inside the 3D scene's own React root. */
export function RegisterFormBody({ onDone, onBack }: { onDone: () => void; onBack?: () => void }) {
  const id = useId();
  const [v, setV] = useState({ email: '', password: '', confirmPassword: '' });
  const [touched, setTouched] = useState<Partial<Record<Fields, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [server, setServer] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'created' | 'verify'>('idle');
  const refs = { email: useRef<HTMLInputElement>(null), password: useRef<HTMLInputElement>(null), confirmPassword: useRef<HTMLInputElement>(null) };
  const doneRef = useRef<HTMLHeadingElement>(null);
  const busy = status !== 'idle';

  const local = useMemo<Errors>(() => {
    const r = registerSchema.safeParse(v);
    const out: Errors = {};
    if (!r.success) for (const i of r.error.issues) { const k = i.path[0] as Fields; out[k] ??= i.message; }
    // don't scold about a confirmation the person hasn't started typing yet
    if (!v.confirmPassword && !submitted) delete out.confirmPassword;
    return out;
  }, [v, submitted]);

  const shown = (k: Fields) => server[k] ?? (touched[k] || submitted ? local[k] : undefined);
  const set = (k: Fields) => (val: string) => { setV((p) => ({ ...p, [k]: val })); setServer((p) => ({ ...p, [k]: undefined })); setFormError(null); };
  const blur = (k: Fields) => () => setTouched((p) => ({ ...p, [k]: true }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return; // no double submissions
    setSubmitted(true);
    const bad = ORDER.find((k) => local[k]);
    if (bad) { refs[bad].current?.focus(); return; }

    setFormError(null); setStatus('loading');
    const r = await registerAccount(v);
    if (r.ok) {
      if (r.next === 'verify') { setStatus('verify'); setTimeout(() => doneRef.current?.focus(), 0); return; }
      setStatus('created');
      setTimeout(onDone, 900);
      return;
    }
    setStatus('idle');
    const f = (r.fields ?? {}) as Errors;
    setServer(f);
    const first = ORDER.find((k) => f[k]);
    if (first) refs[first].current?.focus(); else setFormError(r.error);
  }

  if (status === 'created' || status === 'verify') {
    const verify = status === 'verify';
    return (
      <div className="lf lf-done" role="status">
        <div className="lf-done-ic">{verify ? <MailIcon /> : <CheckIcon />}</div>
        <h2 ref={doneRef} tabIndex={-1}>{verify ? 'Check your email' : 'Account created'}</h2>
        <p className="lf-sub">{verify ? <>We created your account and sent a verification message to <b>{v.email}</b>. Confirm your email, then sign in.</> : 'Welcome to Bikia. Taking you to your workspace…'}</p>
        {verify ? <div className="lf-actions"><FlairButton href="/" className="lf-submit" onClick={backClick(onBack)}>Back to sign in</FlairButton></div> : <div className="lf-wait"><span className="spin" aria-hidden /></div>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="lf" aria-labelledby={`${id}-h`} aria-busy={status === 'loading'}>
      <h2 id={`${id}-h`}>Create Account</h2>
      <p className="lf-sub">Join the circular economy marketplace.</p>

      <div role="alert" aria-live="assertive" className={formError ? 'lf-alert' : 'sr-only'}>{formError}</div>

      <EmailField id={`${id}-e`} label="Email" value={v.email} onChange={set('email')} onBlur={blur('email')} error={shown('email')} disabled={busy} inputRef={refs.email} />
      <PasswordField id={`${id}-p`} label="Password" value={v.password} onChange={set('password')} onBlur={blur('password')} error={shown('password')} disabled={busy} inputRef={refs.password} autoComplete="new-password" rules />
      <PasswordField id={`${id}-c`} label="Confirm password" value={v.confirmPassword} onChange={set('confirmPassword')} onBlur={blur('confirmPassword')} error={shown('confirmPassword')} disabled={busy} inputRef={refs.confirmPassword} autoComplete="new-password" />

      <FlairButton type="submit" className="lf-submit lf-gap" disabled={busy}>
        {status === 'loading' ? <><span className="spin" aria-hidden /> Creating account…</> : 'Create Account'}
      </FlairButton>

      <p className="lf-signup">Already have an account? <BackLink onBack={onBack}>Sign in</BackLink></p>
    </form>
  );
}

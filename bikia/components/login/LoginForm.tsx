'use client';
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { loginSchema } from '@/lib/auth/auth-schema';
import { continueAsGuest, signIn } from '@/lib/auth/auth-service';
import { setFocus } from '@/lib/animation/scene-state';
import FlairButton from '@/components/ui/FlairButton';

/* start constants */
type Errors = Partial<Record<'email' | 'password', string>>;
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === 'true';
const EMPTY = { email: '', password: '', remember: false };
/* end constants */

/* start component */
type AccountView = 'register' | 'forgot';
export default function LoginForm({ onAuthenticated, onNavigate }: { onAuthenticated: () => void; onNavigate?: (to: AccountView) => void }) {
  // in the 3D scene these links turn the container instead of loading a page; modified clicks (new tab etc.) still follow the href
  const nav = (to: AccountView) => onNavigate
    ? (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); onNavigate(to); }
    : undefined;
  /* start state */
  const id = useId();
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [via, setVia] = useState<'signin' | 'guest'>('signin'); // which action is in flight, so only that button shows progress
  const [notice, setNotice] = useState<string | null>(null);
  // readOnly until tapped (blocks autofill)
  const [editing, setEditing] = useState<'email' | 'password' | null>(null);
  const emailRef = useRef<HTMLInputElement>(null), passRef = useRef<HTMLInputElement>(null);
  const busy = status !== 'idle';
  /* end state */

  // start blank
  useEffect(() => { setV(EMPTY); }, []);

  // arriving from a completed password reset (/?reset=1): confirm it. The login screen can remount while it picks its layout,
  // so the address bar is only tidied once the person interacts (dismissNotice), not on first read.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('reset') === '1') setNotice('Password updated. Sign in with your new password.');
  }, []);
  const dismissNotice = () => { setNotice(null); if (window.location.search) window.history.replaceState(null, '', window.location.pathname); };

  /* start submit */
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return; // no double submissions
    setVia('signin'); dismissNotice();
    const parsed = loginSchema.safeParse(v);
    if (!parsed.success) {
      const f: Errors = {};
      for (const i of parsed.error.issues) { const k = i.path[0] as keyof Errors; f[k] ??= i.message; }
      setErrors(f); setFormError(null);
      (f.email ? emailRef : passRef).current?.focus();
      return;
    }
    setErrors({}); setFormError(null); setStatus('loading');
    const res = await signIn(parsed.data);
    if (res.ok) { setV(EMPTY); setStatus('success'); onAuthenticated(); } // exit animation trigger
    else { setStatus('idle'); setFormError(res.error); passRef.current?.select(); }
  }
  /* end submit */

  /* start guest */
  async function guest() {
    if (busy) return;
    setErrors({}); setFormError(null); dismissNotice(); setVia('guest'); setStatus('loading');
    const res = await continueAsGuest();
    if (res.ok) { setStatus('success'); onAuthenticated(); } // same exit animation as signing in
    else { setStatus('idle'); setVia('signin'); setFormError(res.error); }
  }
  /* end guest */

  /* start render */
  return (
    <form onSubmit={submit} noValidate className="lf" aria-labelledby={`${id}-h`} aria-busy={status === 'loading'}
      onFocus={() => setFocus(1)} onBlur={() => setFocus(0)}>
      {/* start heading + error */}
      <h2 id={`${id}-h`}>Welcome Back</h2>
      <p className={`lf-sub ${notice ? 'is-ok' : ''} ${formError ? 'has-alert' : ''}`} role={notice ? 'status' : undefined}>{notice ?? 'Sign in to access your marketplace.'}</p>

      <div role="alert" aria-live="assertive" className={formError ? 'lf-alert' : 'sr-only'}>{formError}</div>
      {/* end heading + error */}

      {/* start email */}
      <div className="lf-field">
        <label htmlFor={`${id}-e`}>Email</label>
        <div className="lf-input">
          <span className="lf-ic" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
          </span>
          <input ref={emailRef} id={`${id}-e`} type="email" autoComplete="email" inputMode="email" placeholder="demo@example.com" disabled={busy}
            readOnly={editing !== 'email'} onFocus={() => setEditing('email')}
            value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} aria-invalid={!!errors.email} aria-describedby={errors.email ? `${id}-ee` : undefined} />
        </div>
        {errors.email && <span id={`${id}-ee`} className="lf-err">{errors.email}</span>}
      </div>
      {/* end email */}

      {/* start password */}
      <div className="lf-field">
        <label htmlFor={`${id}-p`}>Password</label>
        <div className="lf-pw">
          <span className="lf-ic" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
          </span>
          <input ref={passRef} id={`${id}-p`} type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" disabled={busy}
            readOnly={editing !== 'password'} onFocus={() => setEditing('password')}
            value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} aria-invalid={!!errors.password} aria-describedby={errors.password ? `${id}-pe` : undefined} />
          <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
        </div>
        {errors.password && <span id={`${id}-pe`} className="lf-err">{errors.password}</span>}
      </div>
      {/* end password */}

      {/* start remember + forgot */}
      <div className="lf-row">
        <label className="lf-check"><input type="checkbox" checked={v.remember} disabled={busy} onChange={(e) => setV({ ...v, remember: e.target.checked })} /> Remember me</label>
        <a href="/forgot-password" onClick={nav('forgot')}>Forgot password?</a>
      </div>
      {/* end remember + forgot */}

      {/* start actions */}
      <FlairButton type="submit" className="lf-submit" disabled={busy}>
        {via === 'signin' && status === 'loading' ? <><span className="spin" aria-hidden /> Signing in…</> : via === 'signin' && status === 'success' ? 'Access granted' : 'Sign In'}
      </FlairButton>

      <p className="lf-signup">New to Bikia? <a href="/register" onClick={nav('register')}>Create Account</a></p>

      {GOOGLE && (
        <FlairButton type="button" className="lf-google" disabled={busy} onClick={() => setFormError('Google sign-in is enabled but its provider route is not implemented yet.')}>
          Continue with Google
        </FlairButton>
      )}

      {/* guest access: browse the public site without an account */}
      <FlairButton type="button" className="lf-guest" disabled={busy} onClick={guest}>
        {via === 'guest' && status === 'loading' ? <><span className="spin" aria-hidden /> Entering…</> : via === 'guest' && status === 'success' ? 'Welcome' : 'Continue as Guest'}
      </FlairButton>
      {/* end actions */}
    </form>
  );
  /* end render */
}
/* end component */

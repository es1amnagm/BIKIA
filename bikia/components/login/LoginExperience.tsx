'use client';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { killTimelines, playExit, playIntro, playToFront, playToSide, resetScene, sceneState, setFinalState, skipIntro } from '@/lib/animation/scene-state';
import FlairButton from '@/components/ui/FlairButton';
import LoginForm from './LoginForm';
import BikiaLogo from './BikiaLogo';
import AuthShell from '@/components/auth/AuthShell';
import RegisterForm from '@/components/auth/RegisterForm';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';

const IndustrialScene = dynamic(() => import('../scene/IndustrialScene'), { ssr: false });
type Phase = 'loading' | 'intro' | 'ready' | 'exiting';

/* start views: which screen the URL is on, and what the 3D container is showing */
export type View = 'login' | 'register' | 'forgot';
type Stage = 'login' | 'toSide' | 'side' | 'toFront';
const PATH: Record<View, string> = { login: '/', register: '/register', forgot: '/forgot-password' };
const TITLE: Record<View, string> = { login: 'Bikia', register: 'Create account · Bikia', forgot: 'Forgot password · Bikia' };
const viewFromPath = (p: string): View => (p.startsWith('/register') ? 'register' : p.startsWith('/forgot-password') ? 'forgot' : 'login');
/* end views */

/* start webgl */
const hasWebGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
/* end webgl */

/* start component */
export default function LoginExperience({ initialView = 'login' }: { initialView?: View }) {
  const router = useRouter();
  const portal = useRef<HTMLDivElement>(null!), ready = useRef(false), reduced = useRef(false), skipTapped = useRef(false);
  const [mode, setMode] = useState<'pending' | 'webgl' | 'static'>('pending');
  const [phase, setPhase] = useState<Phase>('loading');
  const [covered, setCovered] = useState(false);
  const [formHidden, setFormHidden] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [compact, setCompact] = useState(false);
  const [view, setView] = useState<View>(initialView);          // the screen the URL is on
  const [stage, setStage] = useState<Stage>('login');           // what the container is showing / doing
  const [sideForm, setSideForm] = useState<Exclude<View, 'login'> | null>(null);
  const [reducedMo, setReducedMo] = useState(false);
  const wanted = useRef<View>(initialView), shown = useRef<View>('login'), busy = useRef(false);
  const phaseRef = useRef<Phase>('loading'), cfRef = useRef(false);
  // the container shows the account forms only where the 3D scene runs (wide screens, WebGL, motion allowed);
  // everywhere else the existing flat pages are used exactly as before
  const containerForms = mode === 'webgl' && !reducedMo;

  /* start effects */
  useEffect(() => {
    reduced.current = sceneState.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMo(reduced.current);
    router.prefetch('/dashboard');
    return killTimelines;
  }, [router]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)');
    const apply = () => setCompact(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    setMode(compact || !hasWebGL() ? 'static' : 'webgl');
  }, [compact]);

  useEffect(() => {
    if (mode === 'static') { setPhase('ready'); return; }
    if (mode !== 'webgl') return;
    const t = setTimeout(() => { if (!ready.current) setMode('static'); }, 12000); // scene failed to start -> accessible fallback
    return () => clearTimeout(t);
  }, [mode]);
  /* end effects */

  /* start scene callbacks */
  const onSceneReady = useCallback(() => {
    resetScene(); // start from the pre-intro pose

    ready.current = true;
    if (reduced.current) { setFinalState(); setPhase('ready'); return; }
    setPhase('intro');
    playIntro(() => setPhase('ready'));
  }, []);

  const onAuthenticated = useCallback(() => {
    setPhase('exiting');
    // fade the form out
    setTimeout(() => setFormHidden(true), mode === 'webgl' && !reduced.current ? 120 : 0);
    if (mode !== 'webgl' || reduced.current) { setCovered(true); setTimeout(() => router.push('/dashboard'), 700); return; }
    playExit(() => setCovered(true), () => router.push('/dashboard'));
  }, [mode, router]);

  const onSkipIntro = useCallback(() => {
    if (skipTapped.current || !ready.current) return; // ignore repeat taps and taps before the intro has started
    skipTapped.current = true;
    setSkipped(true);
    skipIntro(() => setPhase('ready'));
  }, []);

  /* start view changes */
  // one place moves the container: it only ever runs one transition at a time and always ends on the latest request
  const sync = useCallback(() => {
    if (busy.current || !cfRef.current || phaseRef.current !== 'ready') return;
    const target = wanted.current, from = shown.current;
    if (target === from) return;
    busy.current = true; shown.current = target;
    const finish = () => { busy.current = false; sync(); };
    if (from === 'login') {                                   // login -> long side
      setSideForm(target as Exclude<View, 'login'>); setStage('toSide');
      playToSide(() => { setStage('side'); finish(); });
    } else if (target === 'login') {                          // long side -> login
      setStage('toFront');
      playToFront(() => { setStage('login'); setSideForm(null); finish(); }, 0.45); // 0.45s: the form fades out first
    } else {                                                  // one account form -> the other, on the same wall
      setStage('toFront');
      setTimeout(() => { setSideForm(target as Exclude<View, 'login'>); setStage('side'); finish(); }, 500);
    }
  }, []);

  const request = useCallback((target: View, push: boolean) => {
    wanted.current = target;
    setView(target);
    if (push && window.location.pathname !== PATH[target]) window.history.pushState({ bikia: target }, '', PATH[target]);
    document.title = TITLE[target];
    sync();
  }, [sync]);

  useEffect(() => { phaseRef.current = phase; cfRef.current = containerForms; sync(); }, [phase, containerForms, sync]);

  // browser Back/Forward and Esc move the container exactly like the on-screen links
  useEffect(() => {
    if (!containerForms) return;
    const onPop = () => request(viewFromPath(window.location.pathname), false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && wanted.current !== 'login') request('login', true); };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('keydown', onKey); };
  }, [containerForms, request]);
  /* end view changes */
  /* end scene callbacks */

  /* start render */
  // reduced motion / compact / no WebGL: the existing flat account pages, unchanged
  if (!containerForms && mode !== 'pending' && view !== 'login') {
    return <AuthShell>{view === 'register' ? <RegisterForm /> : <ForgotPasswordForm />}</AuthShell>;
  }
  const showForm = phase === 'ready';
  const loginStage = stage === 'login' && (view === 'login' || !containerForms); // login form + hero belong to the front view only
  const sceneFormVisible = !formHidden && (phase === 'ready' || phase === 'exiting');
  return (
    <main className={`stage ${compact ? 'is-compact' : ''}`}>
      {/* start background */}
      <div className="photo-bg" aria-hidden />
      {mode === 'webgl' && (
        <div className="canvas-wrap">
          <IndustrialScene onReady={onSceneReady} formVisible={sceneFormVisible && loginStage} interactive={showForm && loginStage} onAuthenticated={onAuthenticated} portal={portal}
            onNavigate={containerForms ? (to) => request(to, true) : undefined}
            sideForm={sideForm} sideVisible={stage === 'side'} onSideBack={() => request('login', true)} onAccountDone={() => router.push('/dashboard')} />
          {/* portal node for drei <Html> */}
          <div ref={portal} className="html-portal" />
        </div>
      )}
      <div className="vignette" aria-hidden />
      {/* end background */}

      {/* start hero */}
      {mode === 'webgl' && (
        <section className={`hero ${phase === 'ready' && loginStage ? '' : 'is-hidden'}`}>
          <div className="hero-brand">
            <BikiaLogo tagline="Circular Economy Marketplace" />
          </div>
          <h1>
            <span className="hl">From Waste</span>
            <span className="hl2">to New Value.</span>
          </h1>
        </section>
      )}
      {/* end hero */}

      {/* start fallback + overlays */}
      {mode !== 'webgl' && (
        <div className={`login-anchor login-static ${showForm ? 'is-in' : ''} ${phase === 'exiting' ? 'is-out' : ''}`} inert={!showForm}>
          <div className="login-card">
            <div className="login-inner">
              <section className="hero hero-static">
                <div className="hero-brand">
                  <BikiaLogo tagline="Circular Economy Marketplace" />
                </div>
                <h1>
                  <span className="hl">From Waste</span>
                  <span className="hl2">to New Value.</span>
                </h1>
              </section>
              <LoginForm onAuthenticated={onAuthenticated} />
            </div>
          </div>
        </div>
      )}

      {phase === 'intro' && !skipped && (
        <div className="skip-wrap">
          <FlairButton onClick={onSkipIntro}>Skip intro<svg className="skip-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 6 6 6-6 6M13 6l6 6-6 6" /></svg></FlairButton>
        </div>
      )}
      <div className={`boot ${phase === 'loading' ? '' : 'is-gone'}`} aria-hidden={phase !== 'loading'}><span>Bikia</span><i /></div>
      <div className={`cover ${covered ? 'is-on' : ''}`} aria-hidden><span>Preparing your workspace…</span></div>
      {/* end fallback + overlays */}
    </main>
  );
}
/* end component */

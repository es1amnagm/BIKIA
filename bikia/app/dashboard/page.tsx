import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/guard';
import FlairButton from '@/components/ui/FlairButton';
import GuestGate from '@/components/dashboard/GuestGate';

export const dynamic = 'force-dynamic';

// tiles that belong to an account: guests see them locked
const PRIVATE = new Set(['Open trades']);

export default async function Dashboard() {
  const session = await getSession();
  if (!session) redirect('/');
  const guest = session.role === 'guest';
  return (
    <main className="dash">
      <header><strong>Waste to Value</strong>
        <div className="dash-actions">
          {guest && <span className="dash-badge">Guest</span>}
          <form action="/api/auth/logout" method="post"><FlairButton type="submit">{guest ? 'Sign in' : 'Sign out'}</FlairButton></form>
        </div>
      </header>
      <h1>Dashboard</h1>
      {guest ? (
        <div className="guest-banner" role="note">
          <p><b>You&apos;re browsing as a guest.</b> Public content is open to you. Trading and account features need an account.</p>
          <FlairButton href="/register">Create account</FlairButton>
        </div>
      ) : (
        <p className="dash-sub">Placeholder for the authenticated application.</p>
      )}
      <div className="dash-grid">
        {['Active listings', 'Open trades', 'Tonnes diverted'].map((t) => guest && PRIVATE.has(t)
          ? <GuestGate key={t} label={t} what="Your trades are tied to your account." />
          : <div key={t}><span>{t}</span><b>—</b></div>)}
      </div>
    </main>
  );
}

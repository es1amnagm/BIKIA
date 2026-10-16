import Link from 'next/link';
import BikiaLogo from '@/components/login/BikiaLogo';

/** Frame for the account pages: same photo backdrop, card and brand lockup as the sign-in screen. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <div className="photo-bg" aria-hidden />
      <div className="vignette" aria-hidden />
      <div className="auth-card">
        <Link href="/" className="auth-brand" aria-label="Bikia, back to sign in"><BikiaLogo tagline="Circular Economy Marketplace" /></Link>
        {children}
      </div>
    </main>
  );
}

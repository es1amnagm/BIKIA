import Sidebar from '../components/shared/Sidebar/Sidebar';
import './DashboardLayout.css';

export default function DashboardLayout({
  role,
  activeSection,
  onNavigate,
  onLogout,
  t,
  language,
  theme,
  children,
}) {
  return (
    <div className="dashboard-layout" dir={language === 'ar' ? 'rtl' : 'ltr'} data-theme={theme}>
      <Sidebar
        role={role}
        activeSection={activeSection}
        onNavigate={onNavigate}
        onLogout={onLogout}
        t={t}
        language={language}
      />

      <main className="dashboard-content">
        {children}
      </main>
    </div>
  );
}

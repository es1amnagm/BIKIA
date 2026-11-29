'use client';

import { useEffect, useState } from 'react';
import { translate } from '@bikia/i18n/dictionaries';
import DashboardLayout from './layouts/DashboardLayout';
import { findDashboardSection } from './config/sidebarConfig';
import BuyerDashboard from './components/roles/BuyerDashboard/BuyerDashboard';
import CompanyAdminDashboard from './components/roles/CompanyAdminDashboard';
import CompanyOwnerDashboard from './components/roles/CompanyOwnerDashboard';
import DriverDashboard from './components/roles/DriverDashboard';
import SellerDashboard from './components/roles/SellerDashboard';
import WebsiteAdminDashboard from './components/roles/WebsiteAdminDashboard';
import Header, { EmptySection, ProfileSection, SettingsSection } from './components/shared/Header';
import OverviewSection from './sections/OverviewSection/OverviewSection';
import { runThemeTransition } from '../web/lib/theme/transition';

const ROLE_DASHBOARDS = {
  SELLER: { Component: SellerDashboard, labelKey: 'dash.role.seller' },
  BUYER: { Component: BuyerDashboard, labelKey: 'dash.role.buyer' },
  SELLER_BUYER: { Component: SellerDashboard, labelKey: 'dash.role.sellerBuyer' },
  OWNER_COMPANY: { Component: CompanyOwnerDashboard, labelKey: 'dash.role.companyOwner' },
  COMPANY_OWNER: { Component: CompanyOwnerDashboard, labelKey: 'dash.role.companyOwner' },
  ADMIN_COMPANY: { Component: CompanyAdminDashboard, labelKey: 'dash.role.companyAdmin' },
  COMPANY_ADMIN: { Component: CompanyAdminDashboard, labelKey: 'dash.role.companyAdmin' },
  ADMIN_WEBSITE: { Component: WebsiteAdminDashboard, labelKey: 'dash.role.websiteAdmin' },
  PLATFORM_ADMIN: { Component: WebsiteAdminDashboard, labelKey: 'dash.role.websiteAdmin' },
  SUPPORT: { Component: WebsiteAdminDashboard, labelKey: 'dash.role.websiteAdmin' },
  DRIVER: { Component: DriverDashboard, labelKey: 'dash.role.driver' },
};

const SHARED_SECTIONS = ['overview', 'favourites', 'messages', 'notifications', 'profile', 'settings'];

function normalizeRole(role) {
  return String(role ?? '').trim().toUpperCase();
}

function getDashboardRole(role) {
  const roles = (Array.isArray(role) ? role : [role]).map(normalizeRole).filter(Boolean);

  if (roles.includes('SELLER_BUYER')) return 'SELLER_BUYER';
  if (roles.includes('SELLER') && roles.includes('BUYER')) return 'SELLER_BUYER';

  return roles.find((item) => ROLE_DASHBOARDS[item]) ?? 'COMPANY_OWNER';
}

function SharedSection({
  section,
  title,
  t,
  role,
  theme,
  language,
  data,
  onThemeChange,
  onLanguageChange,
  onSaveProfile,
  onChangePassword,
  onPhotoChange,
  onSaveSettings,
}) {
  const profile = data?.user?.profile ?? data?.buyer?.profile ?? data?.seller?.profile ?? data?.profile ?? data?.user ?? {};

  if (section === 'overview') return <OverviewSection t={t} role={role} />;
  if (section === 'profile') {
    return (
      <ProfileSection
        t={t}
        language={language}
        profile={profile}
        onSave={onSaveProfile}
        onChangePassword={onChangePassword}
        onPhotoChange={onPhotoChange}
      />
    );
  }
  if (section === 'settings') {
    return (
      <SettingsSection
        t={t}
        theme={theme}
        language={language}
        settings={data?.buyer?.settings ?? data?.seller?.settings ?? data?.settings ?? {}}
        onThemeChange={onThemeChange}
        onLanguageChange={onLanguageChange}
        onSave={onSaveSettings}
      />
    );
  }

  return <EmptySection title={title} message={t('dash.common.noData')} t={t} />;
}

export default function DashboardApp({
  data = null,
  role,
  lang = 'en',
  language,
  theme = 'dark',
  onLogout,
  onThemeChange,
  onTheme,
  onLanguageChange,
  onLanguage,
  loading = false,
  error = '',
  handleApprove,
  handleDecline,
  handlePay,
  handleCancel,
  onSaveProfile,
  onChangePassword,
  onPhotoChange,
  onSaveSettings,
}) {
  const sourceRole = role ?? data?.role ?? data?.user?.role ?? data?.user?.roles ?? 'SELLER';
  const sourceLanguage = language ?? lang ?? 'en';
  const [activeSection, setActiveSection] = useState('overview');
  const [activeTheme, setActiveTheme] = useState(theme);
  const [currentLanguage, setCurrentLanguage] = useState(sourceLanguage);
  const dashboardRole = getDashboardRole(sourceRole);
  const dashboard = ROLE_DASHBOARDS[dashboardRole];
  const Page = dashboard.Component;
  const t = (key) => translate(currentLanguage, key);
  const section = findDashboardSection(activeSection);
  const title = section ? t(section.labelKey) : t('dash.nav.overview');
  const isSharedSection = SHARED_SECTIONS.includes(activeSection);

  useEffect(() => {
    setActiveTheme(theme);
  }, [theme]);

  useEffect(() => {
    setCurrentLanguage(sourceLanguage);
  }, [sourceLanguage]);

  const changeTheme = (nextTheme, event) => {
    const next = nextTheme === 'light' ? 'light' : 'dark';
    runThemeTransition(() => {
      document.documentElement.dataset.theme = next;
      setActiveTheme(next);
      onThemeChange?.(next);
      onTheme?.(next, event);
    }, event);
  };

  const changeLanguage = (nextLanguage) => {
    const next = nextLanguage === 'ar' ? 'ar' : 'en';
    setCurrentLanguage(next);
    onLanguageChange?.(next);
    onLanguage?.(next);
  };

  return (
    <DashboardLayout
      role={dashboardRole}
      activeSection={activeSection}
      onNavigate={setActiveSection}
      onLogout={onLogout}
      t={t}
      language={currentLanguage}
      theme={activeTheme}
    >
      {isSharedSection ? (
        <>
          <Header title={title} subtitle={t(dashboard.labelKey)} />
          <SharedSection
            section={activeSection}
            title={title}
            t={t}
            role={dashboardRole}
            theme={activeTheme}
            language={currentLanguage}
            data={data}
            onThemeChange={changeTheme}
            onLanguageChange={changeLanguage}
            onSaveProfile={onSaveProfile}
            onChangePassword={onChangePassword}
            onPhotoChange={onPhotoChange}
            onSaveSettings={onSaveSettings}
          />
        </>
      ) : (
        <Page
          title={title}
          roleLabel={t(dashboard.labelKey)}
          activeSection={activeSection}
          t={t}
          role={dashboardRole}
          language={currentLanguage}
          data={data}
          loading={loading}
          error={error}
          handleApprove={handleApprove}
          handleDecline={handleDecline}
          handlePay={handlePay}
          handleCancel={handleCancel}
        />
      )}
    </DashboardLayout>
  );
}

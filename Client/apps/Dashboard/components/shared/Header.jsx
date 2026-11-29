import { useRef, useState } from 'react';
import './Header.css';

const PROFILE_FIELDS = [
  ['username', 'dash.seller.username'],
  ['name', 'dash.profile.fullName'],
  ['email', 'dash.profile.email'],
  ['phone', 'dash.profile.phone'],
];

const SETTINGS_SECTIONS = [
  { key: 'account', titleKey: 'dash.settings.section.account' },
  { key: 'business', titleKey: 'dash.settings.section.business' },
  { key: 'security', titleKey: 'dash.settings.section.security' },
  { key: 'shipping', titleKey: 'dash.settings.section.shipping' },
  { key: 'payment', titleKey: 'dash.settings.section.payment' },
  { key: 'appearance', titleKey: 'dash.settings.section.appearance' },
  { key: 'privacy', titleKey: 'dash.settings.section.privacy' },
];

function DashboardTitle({ title }) {
  const words = String(title ?? '').trim().split(/\s+/);
  const lastWord = words.pop() ?? '';
  const firstWords = words.join(' ');

  return (
    <h1>
      {firstWords && <span className="dashboard-title-start">{firstWords}</span>}
      {firstWords && ' '}
      <span className={firstWords ? 'dashboard-title-end' : undefined}>{lastWord}</span>
    </h1>
  );
}

function initials(name) {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '—';
}

function profileValues(form) {
  const data = new FormData(form);
  return {
    username: String(data.get('username') ?? ''),
    name: String(data.get('name') ?? ''),
    email: String(data.get('email') ?? ''),
    phone: String(data.get('phone') ?? ''),
  };
}

function settingsValues(form) {
  const data = new FormData(form);
  const values = Object.fromEntries(data.entries());
  form.querySelectorAll('input[type="checkbox"]').forEach((input) => {
    values[input.name] = input.checked;
  });
  return values;
}

export default function Header({ title, subtitle }) {
  return (
    <header className="dashboard-page-header">
      <div>
        {subtitle && <p className="dashboard-page-subtitle">{subtitle}</p>}
        <DashboardTitle title={title} />
      </div>
    </header>
  );
}

export function EmptySection({ title, message, t, actions = false }) {
  return (
    <section className="seller-panel seller-empty-section">
      <h2>{title}</h2>
      <p>{message}</p>
      {actions && (
        <div className="seller-actions" aria-label={t('dash.seller.actions')}>
          <button type="button" disabled>{t('dash.seller.view')}</button>
          <button type="button" disabled>{t('dash.seller.edit')}</button>
          <button type="button" disabled>{t('dash.seller.delete')}</button>
        </div>
      )}
    </section>
  );
}

export function ProfileSection({ t, profile = {}, onSave, onChangePassword, onPhotoChange }) {
  const [editing, setEditing] = useState(false);
  const [passwordEditing, setPasswordEditing] = useState(false);
  const profileForm = useRef(null);
  const passwordForm = useRef(null);
  const photoInput = useRef(null);
  const photo = profile.avatar ?? profile.photo ?? profile.image ?? '';
  const fullName = profile.name ?? profile.fullName ?? '';

  const choosePhoto = () => {
    photoInput.current?.click();
  };

  const changePhoto = (event) => {
    const file = event.target.files?.[0];
    if (file) onPhotoChange?.(file);
    event.target.value = '';
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!onSave) return;
    await onSave(profileValues(event.currentTarget));
    setEditing(false);
  };

  const cancelProfile = () => {
    profileForm.current?.reset();
    setEditing(false);
  };

  const savePassword = async (event) => {
    event.preventDefault();
    if (!onChangePassword) return;
    const data = new FormData(event.currentTarget);
    await onChangePassword({
      currentPassword: String(data.get('currentPassword') ?? ''),
      newPassword: String(data.get('newPassword') ?? ''),
      confirmPassword: String(data.get('confirmPassword') ?? ''),
    });
    passwordForm.current?.reset();
    setPasswordEditing(false);
  };

  return (
    <section className="seller-panel seller-profile">
      <form id="seller-profile-form" ref={profileForm} onSubmit={saveProfile}>
        <div className="seller-profile-photo">
          {photo ? <img src={photo} alt={t('dash.seller.profilePhoto')} /> : <span>{initials(fullName)}</span>}
          <input ref={photoInput} type="file" accept="image/*" hidden onChange={changePhoto} />
          <button type="button" onClick={choosePhoto} disabled={!onPhotoChange}>{t('dash.seller.changePhoto')}</button>
        </div>
        <div className="seller-profile-fields">
          {PROFILE_FIELDS.map(([fieldName, labelKey]) => (
            <label className="seller-field" key={fieldName}>
              <span>{t(labelKey)}</span>
              <input name={fieldName} type={fieldName === 'email' ? 'email' : 'text'} defaultValue={fieldName === 'name' ? fullName : profile[fieldName] ?? ''} disabled={!editing} />
            </label>
          ))}
        </div>
      </form>

      {passwordEditing && (
        <form ref={passwordForm} className="seller-password-form" onSubmit={savePassword}>
          <label className="seller-field">
            <span>{t('dash.profile.currentPassword')}</span>
            <input name="currentPassword" type="password" autoComplete="current-password" />
          </label>
          <label className="seller-field">
            <span>{t('dash.profile.newPassword')}</span>
            <input name="newPassword" type="password" autoComplete="new-password" />
          </label>
          <label className="seller-field">
            <span>{t('dash.profile.confirmNewPassword')}</span>
            <input name="confirmPassword" type="password" autoComplete="new-password" />
          </label>
          <button type="submit" className="seller-primary-button" disabled={!onChangePassword}>{t('dash.seller.save')}</button>
        </form>
      )}

      <div className="seller-profile-actions">
        <button type="button" className="seller-secondary-button" onClick={() => setPasswordEditing(!passwordEditing)} disabled={!onChangePassword}>{t('dash.seller.changePassword')}</button>
        {editing && <button type="button" className="seller-secondary-button" onClick={cancelProfile}>{t('common.cancel')}</button>}
        <button type="button" className="seller-secondary-button" onClick={() => setEditing(true)} disabled={editing || !onSave}>{t('dash.seller.edit')}</button>
        <button type="submit" form="seller-profile-form" className="seller-primary-button" disabled={!editing || !onSave}>{t('dash.seller.save')}</button>
      </div>
    </section>
  );
}

function SettingsField({ label, name, value = '', type = 'text', full = false, placeholder = '' }) {
  return (
    <label className={`seller-settings-field${full ? ' seller-settings-full' : ''}`}>
      <span>{label}</span>
      <input name={name} type={type} defaultValue={value ?? ''} placeholder={placeholder} />
    </label>
  );
}

function SettingsSelect({ label, name, value = '', options, full = false }) {
  return (
    <label className={`seller-settings-field${full ? ' seller-settings-full' : ''}`}>
      <span>{label}</span>
      <select name={name} defaultValue={value ?? ''}>
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
    </label>
  );
}

function SettingsTextarea({ label, name, value = '', full = true }) {
  return (
    <label className={`seller-settings-field${full ? ' seller-settings-full' : ''}`}>
      <span>{label}</span>
      <textarea name={name} rows={4} defaultValue={value ?? ''} />
    </label>
  );
}

function SettingsToggle({ label, name, checked = false, hint = '' }) {
  return (
    <label className="seller-settings-toggle">
      <span>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <input name={name} type="checkbox" defaultChecked={Boolean(checked)} />
    </label>
  );
}

function SettingsPanel({ activeSection, values, t, theme, language }) {
  if (activeSection === 'account') {
    return (
      <>
        <div className="seller-settings-avatar">
          {values.avatar ? <img src={values.avatar} alt="" /> : <span>{initials(values.fullName ?? values.name)}</span>}
        </div>
        <div className="seller-settings-grid">
          <SettingsField label={t('dash.profile.fullName')} name="fullName" value={values.fullName ?? values.name} />
          <SettingsField label={t('dash.seller.username')} name="username" value={values.username} />
          <SettingsField label={t('dash.profile.email')} name="email" type="email" value={values.email} />
          <SettingsField label={t('dash.profile.phone')} name="phone" type="tel" value={values.phone} />
        </div>
        <dl className="seller-settings-info">
          <div><dt>{t('dash.profile.accountId')}</dt><dd>{values.id || '—'}</dd></div>
          <div><dt>{t('dash.settings.accountType')}</dt><dd>{values.role || '—'}</dd></div>
          <div><dt>{t('dash.settings.memberSince')}</dt><dd>{values.createdAt || '—'}</dd></div>
          <div><dt>{t('dash.settings.verification')}</dt><dd>{values.verificationStatus || '—'}</dd></div>
        </dl>
      </>
    );
  }

  if (activeSection === 'business') {
    return (
      <div className="seller-settings-grid">
        <SettingsField label={t('dash.profile.company')} name="company" value={values.company ?? values.companyName} />
        <SettingsSelect
          label={t('dash.settings.businessType')}
          name="type"
          value={values.type}
          options={[
            ['individual', t('dash.settings.individualSeller')],
            ['company', t('dash.settings.registeredCompany')],
            ['factory', t('dash.settings.factoryManufacturer')],
            ['wholesaler', t('dash.settings.wholesalerReseller')],
          ]}
        />
        <SettingsTextarea label={t('dash.settings.businessDescription')} name="description" value={values.description} />
        <SettingsField label={t('dash.settings.businessAddress')} name="address" value={values.address} full />
        <SettingsField label={t('dash.settings.contactEmail')} name="email" type="email" value={values.email ?? values.companyEmail} />
        <SettingsField label={t('dash.settings.contactPhone')} name="phone" type="tel" value={values.phone ?? values.companyPhone} />
        <SettingsField label={t('dash.settings.website')} name="website" type="url" value={values.website} full />
      </div>
    );
  }

  if (activeSection === 'security') {
    return (
      <>
        <SettingsToggle label={t('dash.settings.twoFactor')} name="twoFactor" checked={values.twoFactor} />
        <SettingsSelect
          label={t('dash.settings.verificationMethod')}
          name="method"
          value={values.method ?? 'app'}
          options={[
            ['app', t('dash.settings.authenticatorApp')],
            ['sms', t('dash.settings.smsCode')],
          ]}
        />
        <SettingsToggle label={t('dash.settings.loginAlerts')} name="loginAlerts" checked={values.loginAlerts} />
        <SettingsToggle label={t('dash.settings.rememberDevice')} name="remember" checked={values.remember} />
        <SettingsSelect
          label={t('dash.settings.autoSignOut')}
          name="timeout"
          value={values.timeout ?? '60'}
          options={[
            ['15', t('dash.settings.minutes15')],
            ['60', t('dash.settings.oneHour')],
            ['480', t('dash.settings.eightHours')],
          ]}
        />
      </>
    );
  }

  if (activeSection === 'shipping') {
    return (
      <>
        <div className="seller-settings-grid">
          <SettingsField label={t('dash.settings.pickupAddress')} name="address" value={values.address} full />
          <SettingsField label={t('dash.settings.city')} name="city" value={values.city} />
          <SettingsField label={t('dash.settings.shippingContactName')} name="contact" value={values.contact} />
          <SettingsField label={t('dash.settings.shippingContactPhone')} name="phone" type="tel" value={values.phone} />
          <SettingsSelect
            label={t('dash.settings.handlingTime')}
            name="handling"
            value={values.handling ?? '2'}
            options={[
              ['1', t('dash.settings.oneBusinessDay')],
              ['2', t('dash.settings.twoBusinessDays')],
              ['3', t('dash.settings.threeToFiveBusinessDays')],
            ]}
          />
        </div>
        <SettingsToggle label={t('dash.settings.standardDelivery')} name="standard" checked={values.standard} />
        <SettingsToggle label={t('dash.settings.expressDelivery')} name="express" checked={values.express} />
        <SettingsToggle label={t('dash.settings.buyerPickup')} name="pickup" checked={values.pickup} />
        <SettingsTextarea label={t('dash.settings.packagingNotes')} name="packNote" value={values.packNote} />
      </>
    );
  }

  if (activeSection === 'payment') {
    return (
      <>
        <ul className="seller-settings-list">
          <li><strong>{t('dash.settings.onlinePayment')}</strong><span>{values.checkoutDescription || '—'}</span></li>
          <li><strong>{t('dash.settings.bankPayouts')}</strong><span>{values.payoutDescription || '—'}</span></li>
        </ul>
        <SettingsSelect
          label={t('dash.settings.payoutSchedule')}
          name="schedule"
          value={values.schedule ?? 'weekly'}
          options={[
            ['weekly', t('dash.settings.weekly')],
            ['biweekly', t('dash.settings.everyTwoWeeks')],
            ['monthly', t('dash.settings.monthly')],
          ]}
        />
        <SettingsToggle label={t('dash.settings.paymentAlerts')} name="payNotifs" checked={values.payNotifs} />
        <SettingsToggle label={t('dash.settings.paymentReceipts')} name="receipts" checked={values.receipts} />
      </>
    );
  }

  if (activeSection === 'appearance') {
    return (
      <>
        <div className="seller-settings-grid">
          <SettingsSelect
            label={t('dash.settings.language')}
            name="language"
            value={language}
            options={[
              ['ar', t('common.arabic')],
              ['en', t('common.english')],
            ]}
          />
          <SettingsSelect label={t('dash.settings.appearance')} name="theme" value={theme} options={[['light', t('dash.settings.lightMode')], ['dark', t('dash.settings.darkMode')]]} />
          <SettingsSelect
            label={t('dash.settings.density')}
            name="density"
            value={values.density ?? 'comfortable'}
            options={[
              ['comfortable', t('dash.settings.comfortable')],
              ['compact', t('dash.settings.compact')],
            ]}
          />
          <SettingsSelect label={t('dash.settings.itemsPerPage')} name="perPage" value={values.perPage ?? '20'} options={[['10', '10'], ['20', '20'], ['50', '50']]} />
        </div>
      </>
    );
  }

  return (
    <>
      <SettingsSelect
        label={t('dash.settings.profileVisibility')}
        name="visibility"
        value={values.visibility ?? 'public'}
        options={[
          ['public', t('dash.settings.public')],
          ['registered', t('dash.settings.registeredUsersOnly')],
          ['private', t('dash.settings.private')],
        ]}
      />
      <SettingsToggle label={t('dash.settings.showEmail')} name="showEmail" checked={values.showEmail} />
      <SettingsToggle label={t('dash.settings.showPhone')} name="showPhone" checked={values.showPhone} />
      <SettingsToggle label={t('dash.settings.allowMessages')} name="allowMessages" checked={values.allowMessages} />
      <SettingsToggle label={t('dash.settings.anonymousUsage')} name="analytics" checked={values.analytics} />
    </>
  );
}

export function SettingsSection({ t, theme, language, settings = {}, onThemeChange, onLanguageChange, onSave }) {
  const [activeSection, setActiveSection] = useState('account');
  const formRef = useRef(null);
  const active = SETTINGS_SECTIONS.find((section) => section.key === activeSection) ?? SETTINGS_SECTIONS[0];
  const values = settings[activeSection] ?? {};
  const canSave = Boolean(onSave) || (activeSection === 'appearance' && Boolean(onThemeChange || onLanguageChange));

  const saveSettings = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const nextValues = settingsValues(form);

    if (activeSection === 'appearance') {
      if (nextValues.language !== language) onLanguageChange?.(nextValues.language);
      if (nextValues.theme !== theme) onThemeChange?.(nextValues.theme, event);
    }

    if (onSave) await onSave(activeSection, nextValues);
    form.reset();
  };

  return (
    <div className="seller-settings-layout">
      <nav className="seller-settings-nav" aria-label={t('dash.settings.title')}>
        {SETTINGS_SECTIONS.map((section) => (
          <button key={section.key} type="button" className="seller-settings-nav-button" data-active={section.key === activeSection || undefined} onClick={() => setActiveSection(section.key)}>
            {t(section.titleKey)}
          </button>
        ))}
      </nav>
      <form ref={formRef} key={`${activeSection}-${language}-${theme}-${JSON.stringify(values)}`} className="seller-panel seller-settings-panel" onSubmit={saveSettings}>
        <div className="seller-settings-heading">
          <h2>{t(active.titleKey)}</h2>
        </div>
        <SettingsPanel activeSection={activeSection} values={values} t={t} theme={theme} language={language} />
        <div className="seller-settings-actions">
          <button type="button" className="seller-secondary-button" onClick={() => formRef.current?.reset()}>{t('common.cancel')}</button>
          <button type="submit" className="seller-primary-button" disabled={!canSave}>{t('dash.seller.save')}</button>
        </div>
      </form>
    </div>
  );
}

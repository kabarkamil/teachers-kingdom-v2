import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Bot,
  Globe,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { UI_LOCALES } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { TkLogo } from './TkLogo';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, uiLocale, setUiLocale, theme, toggleTheme, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[var(--tk-crimson)] text-white'
        : 'text-[var(--tk-ink)] hover:bg-[var(--tk-surface-alt)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          borderColor: 'var(--tk-border)',
          backgroundColor: 'color-mix(in srgb, var(--tk-surface) 92%, transparent)',
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0" aria-label="Teachers Kingdom Home">
            <TkLogo size={34} />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              {t(uiLocale, 'navHome')}
            </NavLink>
            <NavLink to="/kelime" className={navLinkClass}>
              Kelime
            </NavLink>
            <NavLink to="/karaoke" className={navLinkClass}>
              Karaoke
            </NavLink>
            <NavLink to="/scharade" className={navLinkClass}>
              Scharade
            </NavLink>
            <NavLink to="/dijipedi" className={navLinkClass}>
              Dijipedi
            </NavLink>
            <NavLink to="/quiz" className={navLinkClass}>
              Quiz
            </NavLink>
            <NavLink to="/sinav-bankasi" className={navLinkClass}>
              Sınavlar
            </NavLink>
            <NavLink to="/arena" className={navLinkClass}>
              Arena
            </NavLink>
            <NavLink to="/ozel-ders" className={navLinkClass}>
              {t(uiLocale, 'navTutoring')}
            </NavLink>
            <NavLink to="/first-free-class" className={navLinkClass}>
              FFC
            </NavLink>
            {user && (
              <NavLink to="/panel" className={navLinkClass}>
                {t(uiLocale, 'navStudentPanel')}
              </NavLink>
            )}
            {user && (user.role === 'TEACHER' || user.role === 'ADMIN') && (
              <>
                <NavLink to="/ogretmen" className={navLinkClass}>
                  {t(uiLocale, 'navTeacherStudio')}
                </NavLink>
                <NavLink to="/operasyon" className={navLinkClass}>
                  Operasyon
                </NavLink>
              </>
            )}
            {user && user.role === 'ADMIN' && (
              <NavLink to="/yonetim" className={navLinkClass}>
                {t(uiLocale, 'navAdminPanel')}
              </NavLink>
            )}
          </nav>

          {/* Controls: Independent UI Language + Theme + Auth */}
          <div className="flex items-center gap-2">
            {/* Independent UI Locale Selector */}
            <div
              className="hidden sm:inline-flex items-center rounded-lg border p-0.5"
              style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
              role="group"
              aria-label={t(uiLocale, 'uiLangLabel')}
            >
              <span className="px-1.5 text-[var(--tk-muted)]" title={t(uiLocale, 'uiLangLabel')}>
                <Globe className="h-3.5 w-3.5" />
              </span>
              {UI_LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  data-testid={`ui-locale-${loc}`}
                  onClick={() => void setUiLocale(loc)}
                  className={`px-2 py-1 text-xs font-bold uppercase rounded-md transition-colors cursor-pointer ${
                    uiLocale === loc
                      ? 'bg-[var(--tk-navy)] text-[#FFF0A6]'
                      : 'text-[var(--tk-muted)] hover:text-[var(--tk-ink)]'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              data-testid="theme-toggle"
              onClick={() => void toggleTheme()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer transition-colors hover:bg-[var(--tk-surface-alt)]"
              style={{ borderColor: 'var(--tk-border)' }}
              aria-label={theme === 'light' ? t(uiLocale, 'themeDark') : t(uiLocale, 'themeLight')}
              title={theme === 'light' ? t(uiLocale, 'themeDark') : t(uiLocale, 'themeLight')}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Auth Controls */}
            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/panel"
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
                >
                  <UserIcon className="h-3.5 w-3.5 text-[var(--tk-crimson)]" />
                  <span className="max-w-[120px] truncate">{user.displayName}</span>
                  <span className="font-mono-label rounded bg-[var(--tk-navy)] px-1.5 py-0.5 text-[10px] text-[#FFF0A6]">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer hover:bg-[var(--tk-danger-soft)] hover:text-[var(--tk-danger)]"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{t(uiLocale, 'navLogout')}</span>
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-1.5">
                <Link
                  to="/giris"
                  className="rounded-lg border px-3 py-1.5 text-sm font-semibold hover:bg-[var(--tk-surface-alt)]"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  {t(uiLocale, 'navLogin')}
                </Link>
                <Link to="/kayit" className="tk-btn-crimson px-3.5 py-1.5 text-sm">
                  {t(uiLocale, 'navRegister')}
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              data-testid="mobile-menu-toggle"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--tk-border)' }}
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="lg:hidden border-t px-4 py-4 space-y-3"
            style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface)' }}
          >
            <div className="flex flex-col gap-1">
              <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
                {t(uiLocale, 'navHome')}
              </NavLink>
              <NavLink to="/kelime" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Kelime (SM-2)
              </NavLink>
              <NavLink to="/karaoke" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Karaoke
              </NavLink>
              <NavLink to="/scharade" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Scharade / Sessiz Sinema
              </NavLink>
              <NavLink to="/dijipedi" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Dijipedi
              </NavLink>
              <NavLink to="/quiz" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Quiz Merkezi
              </NavLink>
              <NavLink to="/sinav-bankasi" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Sınav Bankası
              </NavLink>
              <NavLink to="/arena" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Arena
              </NavLink>
              <NavLink to="/egitmen" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Persönlicher Trainer
              </NavLink>
              <NavLink to="/ozel-ders" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                {t(uiLocale, 'navTutoring')}
              </NavLink>
              <NavLink to="/first-free-class" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                First Free Class (6 Kitap)
              </NavLink>
              <NavLink to="/gizlilik" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                {t(uiLocale, 'navPrivacy')}
              </NavLink>
              {user && (
                <NavLink to="/panel" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  {t(uiLocale, 'navStudentPanel')}
                </NavLink>
              )}
              {user && (user.role === 'TEACHER' || user.role === 'ADMIN') && (
                <>
                  <NavLink to="/ogretmen" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    {t(uiLocale, 'navTeacherStudio')}
                  </NavLink>
                  <NavLink to="/operasyon" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    Ders Operasyonları
                  </NavLink>
                </>
              )}
              {user && user.role === 'ADMIN' && (
                <NavLink to="/yonetim" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  {t(uiLocale, 'navAdminPanel')}
                </NavLink>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--tk-border)' }}>
              <span className="text-xs font-semibold text-[var(--tk-muted)]">
                {t(uiLocale, 'uiLangLabel')}:
              </span>
              <div className="inline-flex gap-1">
                {UI_LOCALES.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => void setUiLocale(loc)}
                    className={`px-2.5 py-1 text-xs font-bold uppercase rounded-md ${
                      uiLocale === loc
                        ? 'bg-[var(--tk-navy)] text-[#FFF0A6]'
                        : 'bg-[var(--tk-surface-alt)] text-[var(--tk-muted)]'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    void logout();
                    setMobileOpen(false);
                  }}
                  className="w-full rounded-lg border px-3 py-2 text-sm font-semibold text-[var(--tk-danger)]"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  {t(uiLocale, 'navLogout')} ({user.displayName})
                </button>
              ) : (
                <>
                  <Link
                    to="/giris"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center rounded-lg border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    {t(uiLocale, 'navLogin')}
                  </Link>
                  <Link
                    to="/kayit"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center tk-btn-crimson px-3 py-2 text-sm"
                  >
                    {t(uiLocale, 'navRegister')}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Signature floating Persönlicher Trainer pill matching teacherskingdom.com */}
      <Link
        to="/egitmen"
        data-testid="floating-trainer-btn"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#FFF0A6] px-4 py-2.5 text-xs font-extrabold text-[#111216] shadow-lg border border-[#E5A910] transition hover:scale-105"
      >
        <Bot className="h-4 w-4 text-[#7E1321]" />
        <span>Persönlicher Trainer</span>
      </Link>

      <footer
        className="border-t pt-8 pb-20 mt-14"
        style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface)' }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <TkLogo size={30} />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
              <Link to="/ozel-ders" className="hover:text-[var(--tk-crimson)]">
                {t(uiLocale, 'navTutoring')}
              </Link>
              <Link to="/gizlilik" className="hover:text-[var(--tk-crimson)]">
                {t(uiLocale, 'navPrivacy')}
              </Link>
              <a
                href="https://wa.me/905050990743"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-label text-xs font-semibold px-2.5 py-1 rounded-md bg-[var(--tk-surface-alt)] hover:underline"
              >
                WhatsApp: +90 505 099 07 43
              </a>
            </div>
          </div>

          <div
            className="flex items-start gap-2 rounded-xl p-3 text-xs leading-relaxed"
            style={{ background: 'var(--tk-surface-alt)', color: 'var(--tk-muted)' }}
          >
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[var(--tk-crimson)]" />
            <span>{t(uiLocale, 'cefrDisclaimer')}</span>
          </div>

          <p className="text-xs text-[var(--tk-muted)]">
            {t(uiLocale, 'footerRights')} · Kepez &amp; Konyaaltı, Antalya &amp; Online
          </p>
        </div>
      </footer>
    </div>
  );
}

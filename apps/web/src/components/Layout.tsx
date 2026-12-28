import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bot,
  ChevronDown,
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

const LEARN_MODULE_ITEMS = [
  { to: '/kelime', label: 'Kelime (SM-2)', desc: 'Sözlük, artikel ve aralıklı tekrar' },
  { to: '/karaoke', label: 'Karaoke', desc: 'Özgün ses ile senkronize metin' },
  { to: '/scharade', label: 'Scharade', desc: 'Görselle kelime tahmini' },
  { to: '/dijipedi', label: 'Dijipedi', desc: 'Dil ve kültür ansiklopedisi' },
  { to: '/quiz', label: 'Quiz Merkezi', desc: 'Dil, seviye ve beceri filtreli test' },
  { to: '/sinav-bankasi', label: 'Sınav Bankası', desc: 'Seviye belirleme ve süreli sınav' },
  { to: '/arena', label: 'Arena', desc: 'Seviyeye uygun hızlı yarışma' },
  { to: '/egitmen', label: 'Persönlicher Trainer', desc: 'Tek soru, gerekçeli geri bildirim' },
];

const LEARN_ROUTES = new Set(LEARN_MODULE_ITEMS.map((item) => item.to));
const WORKSPACE_ROUTES = new Set(['/panel', '/ogretmen', '/operasyon', '/yonetim', '/gizlilik']);

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, uiLocale, setUiLocale, theme, toggleTheme, logout } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'learn' | 'workspace' | null>(null);
  const navRef = useRef<HTMLElement>(null);

  // Close menus on route change
  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
  }, [location.pathname]);

  // Close desktop dropdowns on outside click or Escape
  useEffect(() => {
    if (!openDropdown) return;
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenDropdown(null);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openDropdown]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
      isActive
        ? 'bg-[var(--tk-crimson)] text-white'
        : 'text-[var(--tk-ink)] hover:bg-[var(--tk-surface-alt)]'
    }`;

  const isLearnActive = LEARN_ROUTES.has(location.pathname) || location.pathname.startsWith('/ogren/');
  const isWorkspaceActive = WORKSPACE_ROUTES.has(location.pathname);

  return (
    <div className="min-h-screen flex flex-col">
      <header
        data-testid="site-header"
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          borderColor: 'var(--tk-border)',
          backgroundColor: 'color-mix(in srgb, var(--tk-surface) 92%, transparent)',
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0" aria-label="Teachers Kingdom Home">
            <TkLogo size={32} />
          </Link>

          {/* Grouped Desktop Navigation — fits cleanly at 1024px, 1280px, and 1440px with zero clipping */}
          <nav
            ref={navRef}
            className="hidden lg:flex items-center gap-1 min-w-0"
            aria-label="Main navigation"
          >
            <NavLink to="/" end className={navLinkClass}>
              {t(uiLocale, 'navHome')}
            </NavLink>

            {/* Modules & Exams Dropdown */}
            <div className="relative">
              <button
                type="button"
                data-testid="nav-learn-menu"
                aria-expanded={openDropdown === 'learn'}
                aria-haspopup="menu"
                onClick={() => setOpenDropdown((v) => (v === 'learn' ? null : 'learn'))}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isLearnActive || openDropdown === 'learn'
                    ? 'bg-[var(--tk-crimson)] text-white'
                    : 'text-[var(--tk-ink)] hover:bg-[var(--tk-surface-alt)]'
                }`}
              >
                <span>{t(uiLocale, 'navLearnMenu')}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    openDropdown === 'learn' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'learn' && (
                <div
                  data-testid="nav-learn-popover"
                  role="menu"
                  className="absolute left-0 top-full mt-2 w-[390px] rounded-xl border p-2 shadow-xl grid grid-cols-2 gap-1 z-50"
                  style={{
                    borderColor: 'var(--tk-border)',
                    background: 'var(--tk-surface)',
                  }}
                >
                  {LEARN_MODULE_ITEMS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      className={({ isActive }) =>
                        `rounded-lg p-2.5 transition-colors ${
                          isActive
                            ? 'bg-[var(--tk-crimson)] text-white'
                            : 'hover:bg-[var(--tk-surface-alt)] text-[var(--tk-ink)]'
                        }`
                      }
                    >
                      <div className="text-xs font-bold">{item.label}</div>
                      <div className="text-[11px] opacity-75 leading-snug mt-0.5">{item.desc}</div>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>

            <NavLink to="/ozel-ders" className={navLinkClass}>
              {t(uiLocale, 'navTutoringShort')}
            </NavLink>

            <NavLink to="/first-free-class" className={navLinkClass}>
              FFC
            </NavLink>

            {user && user.role === 'STUDENT' && (
              <NavLink to="/panel" className={navLinkClass}>
                {t(uiLocale, 'navStudentPanel')}
              </NavLink>
            )}

            {user && (user.role === 'TEACHER' || user.role === 'ADMIN') && (
              <div className="relative">
                <button
                  type="button"
                  data-testid="nav-workspace-menu"
                  aria-expanded={openDropdown === 'workspace'}
                  aria-haspopup="menu"
                  onClick={() => setOpenDropdown((v) => (v === 'workspace' ? null : 'workspace'))}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isWorkspaceActive || openDropdown === 'workspace'
                      ? 'bg-[var(--tk-navy)] text-[#FFF0A6]'
                      : 'text-[var(--tk-ink)] hover:bg-[var(--tk-surface-alt)]'
                  }`}
                >
                  <span>{t(uiLocale, 'navWorkspacesMenu')}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      openDropdown === 'workspace' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openDropdown === 'workspace' && (
                  <div
                    data-testid="nav-workspace-popover"
                    role="menu"
                    className="absolute right-0 top-full mt-2 w-60 rounded-xl border p-1.5 shadow-xl flex flex-col gap-0.5 z-50"
                    style={{
                      borderColor: 'var(--tk-border)',
                      background: 'var(--tk-surface)',
                    }}
                  >
                    <NavLink to="/panel" role="menuitem" className={navLinkClass}>
                      {t(uiLocale, 'navStudentPanel')}
                    </NavLink>
                    <NavLink to="/ogretmen" role="menuitem" className={navLinkClass}>
                      {t(uiLocale, 'navTeacherStudio')}
                    </NavLink>
                    <NavLink to="/operasyon" role="menuitem" className={navLinkClass}>
                      Ders Operasyonları
                    </NavLink>
                    {user.role === 'ADMIN' && (
                      <NavLink to="/yonetim" role="menuitem" className={navLinkClass}>
                        {t(uiLocale, 'navAdminPanel')}
                      </NavLink>
                    )}
                    <NavLink to="/gizlilik" role="menuitem" className={navLinkClass}>
                      {t(uiLocale, 'navPrivacy')}
                    </NavLink>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Right Controls: Independent UI Language + Theme + Auth (never clips) */}
          <div className="flex items-center gap-2 shrink-0">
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
              <div className="hidden md:flex items-center gap-1.5">
                <Link
                  to="/panel"
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
                  style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
                >
                  <UserIcon className="h-3.5 w-3.5 text-[var(--tk-crimson)] shrink-0" />
                  <span className="max-w-[104px] truncate">{user.displayName}</span>
                  <span className="font-mono-label rounded bg-[var(--tk-navy)] px-1.5 py-0.5 text-[10px] text-[#FFF0A6]">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  data-testid="header-logout-btn"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer hover:bg-[var(--tk-danger-soft)] hover:text-[var(--tk-danger)]"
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
                  data-testid="header-login-link"
                  className="rounded-lg border px-3 py-1.5 text-sm font-semibold whitespace-nowrap hover:bg-[var(--tk-surface-alt)]"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  {t(uiLocale, 'navLogin')}
                </Link>
                <Link
                  to="/kayit"
                  data-testid="header-register-link"
                  className="tk-btn-crimson px-3.5 py-1.5 text-sm whitespace-nowrap"
                >
                  {t(uiLocale, 'navRegister')}
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              data-testid="mobile-menu-toggle"
              aria-expanded={mobileOpen}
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
            data-testid="mobile-nav-drawer"
            className="lg:hidden border-t px-4 py-4 space-y-3 max-h-[82vh] overflow-y-auto"
            style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface)' }}
          >
            <div className="flex flex-col gap-1">
              <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
                {t(uiLocale, 'navHome')}
              </NavLink>
              {LEARN_MODULE_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}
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

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Shield, UserPlus } from 'lucide-react';
import { CEFR_LEVELS, LANGUAGE_TRACK_CODES, LANGUAGE_TRACKS, type CefrLevel, type LanguageTrackCode } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { uiLocale, refreshAuth } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [activeLanguageCode, setActiveLanguageCode] = useState<LanguageTrackCode>('de-for-tr');
  const [activeLevelCode, setActiveLevelCode] = useState<CefrLevel>('A1');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianApproved, setGuardianApproved] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoAccountsEnabled, setDemoAccountsEnabled] = useState(false);

  useEffect(() => {
    if (mode !== 'login') return;
    let active = true;
    apiRequest<{ demoAccountsEnabled?: boolean }>('/api/health')
      .then((res) => {
        if (active) setDemoAccountsEnabled(Boolean(res.demoAccountsEnabled));
      })
      .catch(() => {
        if (active) setDemoAccountsEnabled(false);
      });
    return () => {
      active = false;
    };
  }, [mode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await apiRequest<{ user: { role: string } }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        await refreshAuth();
        if (res.user.role === 'ADMIN') navigate('/yonetim');
        else if (res.user.role === 'TEACHER') navigate('/ogretmen');
        else navigate('/panel');
      } else {
        await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            displayName,
            uiLocale,
            activeLanguageCode,
            activeLevelCode,
            isMinor,
            guardianApproved,
          }),
        });
        await refreshAuth();
        navigate('/panel');
      }
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('İşlem sırasında bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 space-y-6">
      <div className="tk-card p-6 sm:p-8">
        <div className="flex items-center gap-2 font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
          {mode === 'login' ? <Lock className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          <span>{mode === 'login' ? 'Güvenli Sunucu Oturumu' : 'Minimum Veri ile Hesap Oluştur'}</span>
        </div>
        <h1 className="mt-1 text-2xl font-extrabold">
          {mode === 'login' ? 'Teachers Kingdom Hesabına Giriş Yap' : 'Yeni Öğrenci Hesabı Oluştur'}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                Görünen Ad *
              </label>
              <input
                id="auth-name"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Örn: Ali Yılmaz"
                className="tk-input"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
              E-posta *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@alanadi.com"
              className="tk-input"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
              Şifre * {mode === 'register' && '(en az 8 karakter)'}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="tk-input"
            />
          </div>

          {mode === 'register' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-lang" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Hedef Dil Kolu
                  </label>
                  <select
                    id="auth-lang"
                    className="tk-input"
                    value={activeLanguageCode}
                    onChange={(e) => setActiveLanguageCode(e.target.value as LanguageTrackCode)}
                  >
                    {LANGUAGE_TRACK_CODES.map((c) => (
                      <option key={c} value={c}>
                        {LANGUAGE_TRACKS[c].name[uiLocale]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="auth-level" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Başlangıç Seviyesi (A1–C2)
                  </label>
                  <select
                    id="auth-level"
                    className="tk-input"
                    value={activeLevelCode}
                    onChange={(e) => setActiveLevelCode(e.target.value as CefrLevel)}
                  >
                    {CEFR_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="tk-card-alt p-4 space-y-2.5 text-sm">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-[var(--tk-crimson)]">
                  <Shield className="h-4 w-4" />
                  <span>Çocuk Kullanıcı Veri Koruması</span>
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isMinor}
                    onChange={(e) => setIsMinor(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--tk-crimson)]"
                  />
                  <span>18 yaş altı öğrenci hesabı (üçüncü taraf analitik kalıcı kapalı tutulur ve gizlilik kısıtları uygulanır).</span>
                </label>
                {isMinor && (
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guardianApproved}
                      onChange={(e) => setGuardianApproved(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[var(--tk-crimson)]"
                    />
                    <span>Veli / yasal temsilci bilgilendirildi ve hesap kullanımını onayladı.</span>
                  </label>
                )}
              </div>
            </>
          )}

          {error && (
            <div
              data-testid="auth-error"
              className="rounded-xl p-3 text-sm font-medium"
              style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            data-testid="auth-submit"
            className="tk-btn-crimson w-full py-3 text-sm cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'İşleniyor…'
              : mode === 'login'
                ? 'Giriş Yap'
                : 'Hesap Oluştur'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-[var(--tk-muted)]">
          {mode === 'login' ? (
            <>
              Hesabınız yok mu?{' '}
              <Link to="/kayit" className="font-bold text-[var(--tk-crimson)] hover:underline">
                Kayıt Olun
              </Link>
            </>
          ) : (
            <>
              Zaten hesabınız var mı?{' '}
              <Link to="/giris" className="font-bold text-[var(--tk-crimson)] hover:underline">
                Giriş Yapın
              </Link>
            </>
          )}
        </p>
      </div>

      {/* Clearly Labelled Local Development / Test Demo Accounts — hidden automatically when disabled in production */}
      {mode === 'login' && demoAccountsEnabled && (
        <div data-testid="demo-accounts-box" className="tk-card-alt p-5 space-y-2.5 text-xs">
          <div className="font-mono-label font-bold uppercase text-[var(--tk-muted)]">
            Yerel Test / Demo Hesapları (Yalnızca Geliştirme &amp; Doğrulama İçin)
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { label: 'Öğrenci (Demo)', email: 'student@teacherskingdom.local', pass: 'StudentDemo!2026' },
              { label: 'Genç Öğrenci <18 (Demo)', email: 'minor@teacherskingdom.local', pass: 'MinorDemo!2026' },
              { label: 'Öğretmen (Kamil Teacher)', email: 'kamil@teacherskingdom.local', pass: 'TeacherDemo!2026' },
              { label: 'Yönetici (Demo)', email: 'admin@teacherskingdom.local', pass: 'AdminDemo!2026' },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="text-left rounded-lg border p-2.5 hover:border-[var(--tk-crimson)] cursor-pointer"
                style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface)' }}
              >
                <div className="font-bold">{acc.label}</div>
                <div className="font-mono-label text-[11px] text-[var(--tk-muted)]">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

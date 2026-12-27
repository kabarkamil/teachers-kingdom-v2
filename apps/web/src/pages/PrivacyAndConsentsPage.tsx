import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Bot, Bug, Mic, ShieldCheck } from 'lucide-react';
import type { ConsentType } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { apiRequest, ApiError } from '../lib/api';

export function PrivacyAndConsentsPage() {
  const { user, consents, uiLocale, updateConsent } = useApp();
  const [consentMsg, setConsentMsg] = useState<string | null>(null);
  const [consentErr, setConsentErr] = useState<string | null>(null);

  // Bug report state
  const [category, setCategory] = useState<'BUG' | 'CONTENT_ERROR' | 'ACCESSIBILITY' | 'FEATURE_REQUEST'>('BUG');
  const [description, setDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [bugSuccess, setBugSuccess] = useState<string | null>(null);
  const [bugError, setBugError] = useState<string | null>(null);

  async function handleToggle(type: ConsentType, nextVal: boolean) {
    setConsentMsg(null);
    setConsentErr(null);
    try {
      await updateConsent(type, nextVal);
      setConsentMsg('İzin tercihiniz veritabanına kaydedildi.');
    } catch (err) {
      if (err instanceof ApiError) setConsentErr(err.message);
      else setConsentErr('İzin güncellenemedi.');
    }
  }

  async function handleBugSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBugError(null);
    setBugSuccess(null);
    try {
      const res = await apiRequest<{ id: string }>('/api/bug-reports', {
        method: 'POST',
        body: JSON.stringify({
          pageUrl: window.location.pathname,
          category,
          description,
          contactEmail,
        }),
      });
      setBugSuccess(`Bildiriminiz kaydedildi (Kayıt No: ${res.id}).`);
      setDescription('');
    } catch (err) {
      if (err instanceof ApiError) setBugError(err.message);
      else setBugError('Bildirim gönderilemedi.');
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
          <ShieldCheck className="h-4 w-4" />
          KVKK / Veri Minimizasyonu / Çocuk Güvenliği
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">{t(uiLocale, 'privacyTitle')}</h1>
        <p className="mt-2 text-sm text-[var(--tk-muted)]">{t(uiLocale, 'privacySubtitle')}</p>
      </div>

      {/* Granular Consents */}
      <section className="tk-card p-6 space-y-4">
        <h2 className="text-lg font-extrabold">Ayrı Kullanıcı İzinleri</h2>
        {!user ? (
          <div className="tk-card-alt p-4 text-sm">
            Kalıcı izin tercihlerinizi yönetmek için{' '}
            <Link to="/giris" className="font-bold text-[var(--tk-crimson)] underline">
              giriş yapın
            </Link>
            . Misafir kullanımda mikrofon ve üçüncü taraf analitik varsayılan olarak <strong>kapalıdır</strong>.
          </div>
        ) : (
          <div className="space-y-3">
            {user.isMinor && (
              <div
                className="rounded-xl p-3 text-xs font-semibold"
                style={{ background: 'var(--tk-success-soft)', color: 'var(--tk-success)' }}
              >
                Çocuk Hesabı Koruması Aktif: 18 yaş altı hesaplarda üçüncü taraf analitik kalıcı olarak kilitli kapalıdır.
              </div>
            )}

            {[
              {
                type: 'MICROPHONE_RECORDING' as ConsentType,
                icon: Mic,
                title: 'Mikrofon ve Ses Kaydı İzni (Konuşma Modülü)',
                desc: 'Konuşma pratiğinde kendi sesinizi kaydetmek ve geri dinlemek için ayrı onay gerektirir. Reddedildiğinde konuşma modülü metin/rehber modunda çalışmaya devam eder.',
                disabled: false,
              },
              {
                type: 'ANALYTICS' as ConsentType,
                icon: BarChart3,
                title: 'Üçüncü Taraf Analitik (Google Analytics vb.)',
                desc: 'Varsayılan olarak kapalıdır. Yalnızca açık onayınızla ve 18 yaş üstü hesaplarda etkinleşir.',
                disabled: user.isMinor,
              },
              {
                type: 'AI_COACHING' as ConsentType,
                icon: Bot,
                title: 'Persönlicher Trainer Kişiselleştirme İzni',
                desc: 'Hata geçmişiniz ve seviyenize göre kişiselleştirilmiş tek-soru geri bildirim oturumları üretilmesini onaylar (öğretmen kontrolüne tabidir).',
                disabled: false,
              },
            ].map((item) => {
              const Icon = item.icon;
              const checked = Boolean(consents[item.type]);
              return (
                <div
                  key={item.type}
                  className="flex items-start justify-between gap-4 rounded-xl border p-4"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  <div className="flex items-start gap-3">
                    <Icon className="h-5 w-5 shrink-0 mt-0.5 text-[var(--tk-crimson)]" />
                    <div>
                      <div className="font-bold text-sm">{item.title}</div>
                      <p className="mt-0.5 text-xs text-[var(--tk-muted)]">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={item.disabled}
                    data-testid={`consent-toggle-${item.type}`}
                    onClick={() => void handleToggle(item.type, !checked)}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      checked
                        ? 'bg-[var(--tk-success)] text-white'
                        : 'bg-[var(--tk-surface-alt)] text-[var(--tk-muted)] border'
                    }`}
                  >
                    {checked ? 'Açık' : 'Kapalı'}
                  </button>
                </div>
              );
            })}

            {consentMsg && (
              <p className="text-xs font-semibold text-[var(--tk-success)]">{consentMsg}</p>
            )}
            {consentErr && (
              <p className="text-xs font-semibold text-[var(--tk-danger)]">{consentErr}</p>
            )}
          </div>
        )}
      </section>

      {/* Working Bug Report Form */}
      <section className="tk-card p-6 space-y-4">
        <div className="flex items-center gap-2 font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
          <Bug className="h-4 w-4" />
          <span>Destek &amp; Kalite</span>
        </div>
        <h2 className="text-lg font-extrabold">{t(uiLocale, 'bugReportTitle')}</h2>
        <form onSubmit={handleBugSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bug-cat" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                Kategori
              </label>
              <select
                id="bug-cat"
                className="tk-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
              >
                <option value="BUG">Teknik Hata</option>
                <option value="CONTENT_ERROR">İçerik / Dil Hatası</option>
                <option value="ACCESSIBILITY">Erişilebilirlik</option>
                <option value="FEATURE_REQUEST">Öneri / Talep</option>
              </select>
            </div>
            <div>
              <label htmlFor="bug-email" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                İletişim E-posta (İsteğe Bağlı)
              </label>
              <input
                id="bug-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder={user?.email ?? 'ornek@eposta.com'}
                className="tk-input"
              />
            </div>
          </div>
          <div>
            <label htmlFor="bug-desc" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
              Açıklama (en az 10 karakter) *
            </label>
            <textarea
              id="bug-desc"
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="tk-input"
            />
          </div>
          {bugSuccess && (
            <p className="text-xs font-semibold text-[var(--tk-success)]">{bugSuccess}</p>
          )}
          {bugError && (
            <p className="text-xs font-semibold text-[var(--tk-danger)]">{bugError}</p>
          )}
          <button type="submit" className="tk-btn-crimson px-5 py-2.5 text-sm cursor-pointer">
            Bildirimi Gönder
          </button>
        </form>
      </section>
    </div>
  );
}

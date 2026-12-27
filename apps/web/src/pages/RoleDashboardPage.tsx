import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Settings, ShieldCheck, Users } from 'lucide-react';
import { CEFR_LEVELS, LANGUAGE_TRACK_CODES, LANGUAGE_TRACKS } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

interface ApplicationRow {
  id: string;
  fullName: string;
  contactInfo: string;
  languageCode: string;
  preferredFormat: string;
  lessonMode: string;
  status: string;
  createdAt: string;
}

interface AdminUserRow {
  id: string;
  email: string;
  displayName: string;
  role: string;
  isMinor: boolean;
  status: string;
  isDemoAccount: boolean;
}

export function RoleDashboardPage({
  section,
}: {
  section: 'student' | 'teacher' | 'admin';
}) {
  const { user, uiLocale, activeLanguage, activeLevel, setActivePath, setUiLocale } = useApp();
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  // Admin pricing update form
  const [oneToOnePrice, setOneToOnePrice] = useState(500);
  const [smallGroupPrice, setSmallGroupPrice] = useState(250);
  const [pricingMsg, setPricingMsg] = useState<string | null>(null);

  useEffect(() => {
    setApiError(null);
    if (!user) return;

    if (section === 'teacher' || section === 'admin') {
      apiRequest<{ applications: ApplicationRow[] }>('/api/tutoring/applications')
        .then((r) => setApplications(r.applications))
        .catch((err: Error) => setApiError(err.message));
    }

    if (section === 'admin') {
      apiRequest<{ users: AdminUserRow[] }>('/api/admin/users')
        .then((r) => setAdminUsers(r.users))
        .catch((err: Error) => setApiError(err.message));

      apiRequest<{ pricing: Array<{ mode: string; priceTry: number }> }>('/api/tutoring/public')
        .then((r) => {
          const p1 = r.pricing.find((p) => p.mode === 'ONE_TO_ONE');
          const p2 = r.pricing.find((p) => p.mode === 'SMALL_GROUP');
          if (p1) setOneToOnePrice(p1.priceTry);
          if (p2) setSmallGroupPrice(p2.priceTry);
        })
        .catch(() => undefined);
    }
  }, [section, user]);

  async function handleSavePricing(e: React.FormEvent) {
    e.preventDefault();
    setPricingMsg(null);
    try {
      await apiRequest('/api/tutoring/pricing', {
        method: 'PATCH',
        body: JSON.stringify({
          oneToOnePriceTry: oneToOnePrice,
          smallGroupPriceTry: smallGroupPrice,
          smallGroupMinStudents: 2,
          smallGroupMaxStudents: 4,
        }),
      });
      setPricingMsg('Fiyatlandırma kuralları sunucuda güncellendi.');
    } catch (err) {
      setPricingMsg(err instanceof ApiError ? err.message : 'Güncelleme başarısız.');
    }
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <Lock className="h-10 w-10 mx-auto text-[var(--tk-crimson)]" />
        <h1 className="text-2xl font-extrabold">Oturum Gerekli</h1>
        <p className="text-sm text-[var(--tk-muted)]">
          Bu panele erişmek için hesabınızla giriş yapmalısınız.
        </p>
        <Link to="/giris" className="tk-btn-crimson inline-block px-5 py-2.5 text-sm">
          Giriş Yap
        </Link>
      </div>
    );
  }

  const forbidden =
    (section === 'teacher' && user.role !== 'TEACHER' && user.role !== 'ADMIN') ||
    (section === 'admin' && user.role !== 'ADMIN');

  if (forbidden) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4" data-testid="rbac-forbidden">
        <ShieldCheck className="h-10 w-10 mx-auto text-[var(--tk-danger)]" />
        <h1 className="text-2xl font-extrabold">Yetkisiz Erişim (403)</h1>
        <p className="text-sm text-[var(--tk-muted)]">
          Mevcut rolünüz (<strong>{user.role}</strong>) bu paneli görüntüleme yetkisine sahip değildir. Yetkilendirme sunucu API katmanında doğrulanır.
        </p>
        <Link to="/panel" className="tk-btn-crimson inline-block px-5 py-2.5 text-sm">
          Öğrenci Paneline Dön
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
            Rol Doğrulandı: {user.role}
          </span>
          <h1 className="mt-1 text-3xl font-extrabold">
            {section === 'student'
              ? `Hoş Geldin, ${user.displayName}`
              : section === 'teacher'
                ? 'Öğretmen Stüdyosu (Faz 1 Çekirdek)'
                : 'Yönetici Paneli (Faz 1 Çekirdek)'}
          </h1>
        </div>
        <Link to="/gizlilik" className="rounded-xl border px-3.5 py-2 text-xs font-bold" style={{ borderColor: 'var(--tk-border)' }}>
          Gizlilik &amp; İzin Tercihlerim
        </Link>
      </div>

      {apiError && (
        <div
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
        >
          {apiError}
        </div>
      )}

      {section === 'student' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="tk-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Settings className="h-4 w-4 text-[var(--tk-crimson)]" />
              <span>Bağımsız Arayüz ve Öğrenme Tercihleri</span>
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                  Arayüz Dili (Öğrenilen dilden bağımsız)
                </div>
                <div className="flex gap-2">
                  {(['tr', 'en', 'de'] as const).map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => void setUiLocale(loc)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                        uiLocale === loc
                          ? 'bg-[var(--tk-navy)] text-[#FFF0A6]'
                          : 'bg-[var(--tk-surface-alt)]'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                  Aktif Öğrenme Yolu ({activeLanguage} · {activeLevel})
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {LANGUAGE_TRACK_CODES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => void setActivePath(c, activeLevel)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        activeLanguage === c
                          ? 'bg-[var(--tk-crimson)] text-white'
                          : 'bg-[var(--tk-surface-alt)]'
                      }`}
                    >
                      {LANGUAGE_TRACKS[c].name[uiLocale]}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CEFR_LEVELS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => void setActivePath(activeLanguage, l)}
                      className={`font-mono-label px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        activeLevel === l
                          ? 'bg-[var(--tk-navy)] text-[#FFF0A6]'
                          : 'bg-[var(--tk-surface-alt)]'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">Profil Özeti</h2>
            <p className="text-sm text-[var(--tk-muted)]">E-posta: {user.email}</p>
            <p className="text-sm text-[var(--tk-muted)]">
              Çocuk Veri Koruması: {user.isMinor ? 'Aktif (<18 · Analitik kilitli kapalı)' : 'Standart yetişkin hesabı'}
            </p>
            <Link to="/" className="tk-btn-gold inline-block px-4 py-2 text-xs">
              Aktif Öğrenme Yoluna Git →
            </Link>
          </div>
        </div>
      )}

      {(section === 'teacher' || section === 'admin') && (
        <div className="tk-card p-6 space-y-4">
          <h2 className="text-lg font-extrabold">
            Gelen Özel Ders Başvuruları ({applications.length})
          </h2>
          {applications.length === 0 ? (
            <p className="text-sm text-[var(--tk-muted)]">Henüz kayıtlı başvuru yok.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-[var(--tk-muted)]" style={{ borderColor: 'var(--tk-border)' }}>
                    <th className="py-2 pr-4">Kod</th>
                    <th className="py-2 pr-4">Ad Soyad</th>
                    <th className="py-2 pr-4">İletişim</th>
                    <th className="py-2 pr-4">Dil</th>
                    <th className="py-2 pr-4">Format / Yapı</th>
                    <th className="py-2">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a.id} className="border-b" style={{ borderColor: 'var(--tk-border)' }}>
                      <td className="py-2.5 pr-4 font-mono-label text-xs">{a.id}</td>
                      <td className="py-2.5 pr-4 font-semibold">{a.fullName}</td>
                      <td className="py-2.5 pr-4">{a.contactInfo}</td>
                      <td className="py-2.5 pr-4">{a.languageCode}</td>
                      <td className="py-2.5 pr-4 text-xs">
                        {a.preferredFormat} · {a.lessonMode}
                      </td>
                      <td className="py-2.5 font-mono-label text-xs font-bold text-[var(--tk-crimson)]">
                        {a.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === 'admin' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 tk-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Ders Fiyatlandırma Yönetimi</h2>
            <p className="text-xs text-[var(--tk-muted)]">
              Birebir ve 2–4 kişilik küçük grup fiyatları ayrı yönetilir. First Free Class her zaman 0 TL ve süre sınırsız kalır.
            </p>
            <form onSubmit={handleSavePricing} className="space-y-3">
              <div>
                <label htmlFor="admin-1to1" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                  Birebir Ders (TL / 60 dk)
                </label>
                <input
                  id="admin-1to1"
                  type="number"
                  min={100}
                  value={oneToOnePrice}
                  onChange={(e) => setOneToOnePrice(Number(e.target.value))}
                  className="tk-input"
                />
              </div>
              <div>
                <label htmlFor="admin-group" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                  Küçük Grup 2–4 Kişi (Kişi Başı TL / 60 dk)
                </label>
                <input
                  id="admin-group"
                  type="number"
                  min={50}
                  value={smallGroupPrice}
                  onChange={(e) => setSmallGroupPrice(Number(e.target.value))}
                  className="tk-input"
                />
              </div>
              {pricingMsg && (
                <p className="text-xs font-semibold text-[var(--tk-success)]">{pricingMsg}</p>
              )}
              <button type="submit" className="tk-btn-crimson px-4 py-2 text-xs cursor-pointer">
                Fiyatları Güncelle
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 tk-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Users className="h-4 w-4 text-[var(--tk-crimson)]" />
              <span>Kullanıcı ve Rol Dizini ({adminUsers.length})</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-[var(--tk-muted)]" style={{ borderColor: 'var(--tk-border)' }}>
                    <th className="py-2 pr-4">Ad</th>
                    <th className="py-2 pr-4">E-posta</th>
                    <th className="py-2 pr-4">Rol</th>
                    <th className="py-2">Koruma</th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.map((u) => (
                    <tr key={u.id} className="border-b" style={{ borderColor: 'var(--tk-border)' }}>
                      <td className="py-2 pr-4 font-semibold">{u.displayName}</td>
                      <td className="py-2 pr-4 text-xs">{u.email}</td>
                      <td className="py-2 pr-4 font-mono-label text-xs font-bold">{u.role}</td>
                      <td className="py-2 text-xs">{u.isMinor ? '<18 Korumalı' : 'Standart'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

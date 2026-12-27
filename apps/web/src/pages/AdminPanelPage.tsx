import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bug, CheckCircle2, Lock, Settings, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

interface ReviewQueue {
  units: Array<{ id: string; slug: string; title: Record<string, string>; language_code: string; level_code: string; status: string; author_name: string | null }>;
  exams: Array<{ id: string; title: Record<string, string>; language_code: string; level_code: string; status: string; author_name: string | null }>;
  articles: Array<{ id: string; slug: string; title: Record<string, string>; language_code: string; level_code: string; status: string; author_name: string | null }>;
}

interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  isMinor: boolean;
  status: string;
}

interface BugRow {
  id: string;
  category: string;
  page_url: string;
  description: string;
  status: string;
  contact_email: string | null;
}

export function AdminPanelPage() {
  const { user, uiLocale } = useApp();
  const [queue, setQueue] = useState<ReviewQueue | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [bugs, setBugs] = useState<BugRow[]>([]);
  const [oneToOnePrice, setOneToOnePrice] = useState(500);
  const [smallGroupPrice, setSmallGroupPrice] = useState(250);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function reload() {
    if (!user || user.role !== 'ADMIN') return;
    try {
      const [q, u, b, pub] = await Promise.all([
        apiRequest<ReviewQueue>('/api/admin/review-queue'),
        apiRequest<{ users: AdminUser[] }>('/api/admin/users'),
        apiRequest<{ bugReports: BugRow[] }>('/api/admin/bug-reports'),
        apiRequest<{ pricing: Array<{ mode: string; priceTry: number }> }>('/api/tutoring/public'),
      ]);
      setQueue(q);
      setUsers(u.users);
      setBugs(b.bugReports);
      const p1 = pub.pricing.find((p) => p.mode === 'ONE_TO_ONE');
      const p2 = pub.pricing.find((p) => p.mode === 'SMALL_GROUP');
      if (p1) setOneToOnePrice(p1.priceTry);
      if (p2) setSmallGroupPrice(p2.priceTry);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Yönetici verileri alınamadı.');
    }
  }

  useEffect(() => {
    void reload();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <Lock className="h-10 w-10 mx-auto text-[var(--tk-crimson)]" />
        <h1 className="text-2xl font-extrabold">Yönetici Girişi Gerekli</h1>
        <Link to="/giris" className="tk-btn-crimson inline-block px-5 py-2.5 text-sm">
          Giriş Yap
        </Link>
      </div>
    );
  }

  if (user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4" data-testid="rbac-forbidden">
        <ShieldCheck className="h-10 w-10 mx-auto text-[var(--tk-danger)]" />
        <h1 className="text-2xl font-extrabold">Yetkisiz Erişim (403)</h1>
        <p className="text-sm text-[var(--tk-muted)]">
          Yönetici paneli yalnızca sunucu doğrulamalı <strong>ADMIN</strong> rolüne açıktır.
        </p>
      </div>
    );
  }

  async function decide(entityType: 'UNIT' | 'EXAM' | 'DIJIPEDI', entityId: string, decision: 'APPROVED' | 'REJECTED') {
    await apiRequest('/api/admin/review-queue/decision', {
      method: 'POST',
      body: JSON.stringify({ entityType, entityId, decision }),
    });
    setMsg(`İçerik ${decision === 'APPROVED' ? 'yayınlandı' : 'reddedildi'}.`);
    await reload();
  }

  async function savePricing(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/tutoring/pricing', {
      method: 'PATCH',
      body: JSON.stringify({
        oneToOnePriceTry: oneToOnePrice,
        smallGroupPriceTry: smallGroupPrice,
        smallGroupMinStudents: 2,
        smallGroupMaxStudents: 4,
      }),
    });
    setMsg('Fiyat kuralları güncellendi.');
  }

  const totalPending =
    (queue?.units.length ?? 0) + (queue?.exams.length ?? 0) + (queue?.articles.length ?? 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <span className="font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
          Sunucu Doğrulamalı Yönetici Paneli (ADMIN)
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">Sistem, İçerik Onayı ve Operasyon Yönetimi</h1>
      </div>

      {msg && (
        <div
          data-testid="admin-message"
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-success-soft)', color: 'var(--tk-success)' }}
        >
          ✓ {msg}
        </div>
      )}
      {err && <div className="text-sm text-[var(--tk-danger)]">{err}</div>}

      {/* Content Approval Queue */}
      <section className="tk-card p-6 space-y-4" data-testid="admin-review-queue">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-[var(--tk-crimson)]" />
          <span>İçerik Onay Kuyruğu ({totalPending})</span>
        </h2>
        {totalPending === 0 ? (
          <p className="text-xs text-[var(--tk-muted)]">Onay bekleyen taslak içerik yok.</p>
        ) : (
          <div className="space-y-2.5">
            {(queue?.units ?? []).map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-sm"
                style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
              >
                <div>
                  <span className="font-mono-label text-[11px] font-bold text-[var(--tk-crimson)]">
                    ÜNİTE · {u.language_code} {u.level_code}
                  </span>
                  <div className="font-bold">{u.title[uiLocale] ?? u.title.tr}</div>
                  <div className="text-xs text-[var(--tk-muted)]">Yazar: {u.author_name ?? '—'}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    data-testid={`approve-unit-${u.id}`}
                    onClick={() => void decide('UNIT', u.id, 'APPROVED')}
                    className="rounded-lg bg-[var(--tk-success)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Onayla ve Yayınla
                  </button>
                  <button
                    type="button"
                    onClick={() => void decide('UNIT', u.id, 'REJECTED')}
                    className="rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    Reddet
                  </button>
                </div>
              </div>
            ))}
            {(queue?.articles ?? []).map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-sm"
                style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
              >
                <div>
                  <span className="font-mono-label text-[11px] font-bold text-[var(--tk-crimson)]">
                    DİJİPEDİ · {a.language_code} {a.level_code}
                  </span>
                  <div className="font-bold">{a.title[uiLocale] ?? a.title.tr}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void decide('DIJIPEDI', a.id, 'APPROVED')}
                    className="rounded-lg bg-[var(--tk-success)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Yayınla
                  </button>
                  <button
                    type="button"
                    onClick={() => void decide('DIJIPEDI', a.id, 'REJECTED')}
                    className="rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Reddet
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* User & Role Management */}
        <section className="lg:col-span-7 tk-card p-6 space-y-3">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Users className="h-5 w-5 text-[var(--tk-crimson)]" />
            <span>Kullanıcı ve Rol Yönetimi ({users.length})</span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b uppercase text-[var(--tk-muted)]" style={{ borderColor: 'var(--tk-border)' }}>
                  <th className="py-2 pr-3">Kullanıcı</th>
                  <th className="py-2 pr-3">Rol</th>
                  <th className="py-2">Durum</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b" style={{ borderColor: 'var(--tk-border)' }}>
                    <td className="py-2 pr-3">
                      <div className="font-bold">{u.displayName}</div>
                      <div className="text-[var(--tk-muted)]">{u.email}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          await apiRequest(`/api/admin/users/${u.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ role: e.target.value }),
                          });
                          setMsg(`${u.displayName} rolü güncellendi.`);
                          await reload();
                        }}
                        className="tk-input py-1 text-xs"
                      >
                        <option value="STUDENT">STUDENT</option>
                        <option value="TEACHER">TEACHER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="py-2">
                      <select
                        value={u.status}
                        onChange={async (e) => {
                          await apiRequest(`/api/admin/users/${u.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          setMsg(`${u.displayName} durumu güncellendi.`);
                          await reload();
                        }}
                        className="tk-input py-1 text-xs"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Pricing + Bug Reports */}
        <section className="lg:col-span-5 space-y-6">
          <form onSubmit={savePricing} className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Settings className="h-5 w-5 text-[var(--tk-crimson)]" />
              <span>Birebir &amp; Küçük Grup Fiyatları</span>
            </h2>
            <div>
              <label className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                Birebir Özel Ders (TL / 60 dk)
              </label>
              <input
                type="number"
                value={oneToOnePrice}
                onChange={(e) => setOneToOnePrice(Number(e.target.value))}
                className="tk-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                Küçük Grup 2–4 Kişi (Kişi Başı TL / 60 dk)
              </label>
              <input
                type="number"
                value={smallGroupPrice}
                onChange={(e) => setSmallGroupPrice(Number(e.target.value))}
                className="tk-input"
              />
            </div>
            <button type="submit" className="tk-btn-crimson px-4 py-2 text-xs cursor-pointer">
              Fiyatları Kaydet
            </button>
          </form>

          <div className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Bug className="h-5 w-5 text-[var(--tk-crimson)]" />
              <span>Hata Bildirimleri ({bugs.length})</span>
            </h2>
            {bugs.length === 0 ? (
              <p className="text-xs text-[var(--tk-muted)]">Açık hata bildirimi yok.</p>
            ) : (
              bugs.map((b) => (
                <div key={b.id} className="rounded-xl border p-3 text-xs space-y-1.5" style={{ borderColor: 'var(--tk-border)' }}>
                  <div className="font-bold">
                    [{b.category}] {b.page_url}
                  </div>
                  <p className="text-[var(--tk-muted)]">{b.description}</p>
                  <select
                    value={b.status}
                    onChange={async (e) => {
                      await apiRequest(`/api/admin/bug-reports/${b.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: e.target.value }),
                      });
                      setMsg('Hata bildirimi güncellendi.');
                      await reload();
                    }}
                    className="tk-input py-1 text-xs"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Gift, Lock, ShieldCheck, Wallet } from 'lucide-react';
import { LANGUAGE_TRACK_CODES, LANGUAGE_TRACKS, type LanguageTrackCode } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

interface OperationsSummary {
  paymentsEnabled: boolean;
  kpis: {
    activeStudents: number;
    completedPaidLessons: number;
    recordedRevenueTry: number;
    pendingRevenueTry: number;
  };
  students: Array<{
    user_id: string;
    display_name: string;
    email: string;
    language_code: string;
    current_level: string;
    lesson_mode: string;
    purchased_credits: number;
    completed_paid_count: number;
    remaining_credits: number;
    referral_code: string;
    freeClassBalances: Record<string, number>;
  }>;
  bookings: Array<{
    id: string;
    student_name: string;
    language_code: string;
    format: string;
    lesson_mode: string;
    lesson_type: string;
    scheduled_start_at: string;
    duration_minutes: number | null;
    is_untimed: number;
    unit_price_try: number;
    status: string;
  }>;
}

export function OperationsPage() {
  const { user, uiLocale } = useApp();
  const [summary, setSummary] = useState<OperationsSummary | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Booking form
  const [studentId, setStudentId] = useState('usr_student_demo');
  const [lang, setLang] = useState<LanguageTrackCode>('de-for-tr');
  const [format, setFormat] = useState<'ONLINE' | 'IN_PERSON_ANTALYA'>('ONLINE');
  const [mode, setMode] = useState<'ONE_TO_ONE' | 'SMALL_GROUP'>('ONE_TO_ONE');
  const [lessonType, setLessonType] = useState<
    'PAID_60' | 'FIRST_FREE' | 'SUPPORT_FREE' | 'LOYALTY_FREE' | 'REFERRAL_FREE'
  >('FIRST_FREE');
  const [dateTimeLocal, setDateTimeLocal] = useState('2026-12-30T16:00');

  // Manual credit form
  const [creditCount, setCreditCount] = useState(5);
  const [creditMode, setCreditMode] = useState<'ONE_TO_ONE' | 'SMALL_GROUP'>('ONE_TO_ONE');

  // Support Free Class grant form
  const [supportReason, setSupportReason] = useState('');

  async function reload() {
    if (!user || (user.role !== 'TEACHER' && user.role !== 'ADMIN')) return;
    try {
      const res = await apiRequest<OperationsSummary>('/api/operations/summary');
      setSummary(res);
      if (res.students[0] && !studentId) setStudentId(res.students[0].user_id);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Operasyon verileri alınamadı.');
    }
  }

  useEffect(() => {
    void reload();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <Lock className="h-10 w-10 mx-auto text-[var(--tk-crimson)]" />
        <h1 className="text-2xl font-extrabold">Öğretmen / Yönetici Girişi Gerekli</h1>
        <Link to="/giris" className="tk-btn-crimson inline-block px-5 py-2.5 text-sm">
          Giriş Yap
        </Link>
      </div>
    );
  }

  if (user.role !== 'TEACHER' && user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <ShieldCheck className="h-10 w-10 mx-auto text-[var(--tk-danger)]" />
        <h1 className="text-2xl font-extrabold">Yetkisiz Erişim (403)</h1>
      </div>
    );
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await apiRequest<{ isUntimed: boolean; unitPriceTry: number }>(
        '/api/operations/bookings',
        {
          method: 'POST',
          body: JSON.stringify({
            studentId,
            languageCode: lang,
            format,
            lessonMode: mode,
            lessonType,
            scheduledStartAt: new Date(dateTimeLocal).toISOString(),
          }),
        },
      );
      setMsg(
        res.isUntimed
          ? 'First Free Class randevusu oluşturuldu (0 TL · Süre sınırı yok).'
          : `Randevu oluşturuldu (${res.unitPriceTry} TL · 60 dk).`,
      );
      await reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Randevu oluşturulamadı.');
    }
  }

  async function handleAddCredits(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await apiRequest<{ amountTry: number; creditsGranted: number }>(
        '/api/operations/credits',
        {
          method: 'POST',
          body: JSON.stringify({
            studentId,
            credits: creditCount,
            lessonMode: creditMode,
            paymentStatus: 'RECORDED_MANUAL',
          }),
        },
      );
      setMsg(`Manuel kayıt eklendi: +${res.creditsGranted} ders hakkı (${res.amountTry} TL).`);
      await reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Kredi eklenemedi.');
    }
  }

  async function handleGrantSupport(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await apiRequest('/api/operations/support-free-grant', {
        method: 'POST',
        body: JSON.stringify({ studentId, reason: supportReason }),
      });
      setMsg('Öğretmen onaylı Support Free Class (+1) tanımlandı.');
      setSupportReason('');
      await reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Support Free Class eklenemedi.');
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <span className="font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
          Randevu · 24 Saat Kuralı · Free Class Ailesi · Manuel Gelir Takibi
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">Ders ve Öğrenci Operasyon Paneli</h1>
        <p className="mt-1 text-xs text-[var(--tk-muted)]">
          Gerçek çevrimiçi tahsilat kapalıdır; tüm gelir kayıtları manuel teyit bazlıdır. Birebir 500 TL / 60 dk, Küçük Grup (2–4) kişi başı 250 TL / 60 dk, First Free Class süre sınırsız 0 TL.
        </p>
      </div>

      {/* KPI Strip */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="tk-card p-4">
            <div className="font-mono-label text-xs text-[var(--tk-muted)]">AKTİF ÖĞRENCİ</div>
            <div className="mt-1 text-2xl font-extrabold">{summary.kpis.activeStudents}</div>
          </div>
          <div className="tk-card p-4">
            <div className="font-mono-label text-xs text-[var(--tk-muted)]">TAMAMLANAN 60 DK DERS</div>
            <div className="mt-1 text-2xl font-extrabold">{summary.kpis.completedPaidLessons}</div>
          </div>
          <div className="tk-card p-4">
            <div className="font-mono-label text-xs text-[var(--tk-muted)]">KAYITLI MANUEL GELİR</div>
            <div className="mt-1 text-2xl font-extrabold text-[var(--tk-success)]">
              {summary.kpis.recordedRevenueTry.toLocaleString('tr-TR')} TL
            </div>
          </div>
          <div className="tk-card p-4">
            <div className="font-mono-label text-xs text-[var(--tk-muted)]">BEKLEYEN TUTAR</div>
            <div className="mt-1 text-2xl font-extrabold">
              {summary.kpis.pendingRevenueTry.toLocaleString('tr-TR')} TL
            </div>
          </div>
        </div>
      )}

      {msg && (
        <div
          data-testid="ops-message"
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-success-soft)', color: 'var(--tk-success)' }}
        >
          ✓ {msg}
        </div>
      )}
      {err && (
        <div
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
        >
          {err}
        </div>
      )}

      {/* Action Forms */}
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleCreateBooking} className="tk-card p-5 space-y-3">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--tk-crimson)]" />
            <span>Yeni Ders Randevusu</span>
          </h2>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="tk-input text-xs">
            {(summary?.students ?? []).map((s) => (
              <option key={s.user_id} value={s.user_id}>
                {s.display_name} ({s.remaining_credits} hak)
              </option>
            ))}
          </select>
          <select value={lessonType} onChange={(e) => setLessonType(e.target.value as typeof lessonType)} className="tk-input text-xs">
            <option value="FIRST_FREE">First Free Class (0 TL · Süre sınırı yok)</option>
            <option value="PAID_60">Ücretli Ders (60 dk)</option>
            <option value="SUPPORT_FREE">Support Free Class (Öğretmen onaylı)</option>
            <option value="LOYALTY_FREE">Loyalty Free Class (10+1)</option>
            <option value="REFERRAL_FREE">Referral Free Class (+1)</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className="tk-input text-xs">
              <option value="ONE_TO_ONE">Birebir (500 TL)</option>
              <option value="SMALL_GROUP">Grup 2–4 (250 TL)</option>
            </select>
            <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="tk-input text-xs">
              <option value="ONLINE">Online</option>
              <option value="IN_PERSON_ANTALYA">Antalya Yüz Yüze</option>
            </select>
          </div>
          <select value={lang} onChange={(e) => setLang(e.target.value as LanguageTrackCode)} className="tk-input text-xs">
            {LANGUAGE_TRACK_CODES.map((c) => (
              <option key={c} value={c}>
                {LANGUAGE_TRACKS[c].name[uiLocale]}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={dateTimeLocal}
            onChange={(e) => setDateTimeLocal(e.target.value)}
            className="tk-input text-xs"
          />
          <button type="submit" data-testid="ops-create-booking-btn" className="tk-btn-crimson w-full py-2 text-xs cursor-pointer">
            Randevu Oluştur
          </button>
        </form>

        <form onSubmit={handleAddCredits} className="tk-card p-5 space-y-3">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[var(--tk-crimson)]" />
            <span>Manuel Ders Hakkı &amp; Ödeme Kaydı</span>
          </h2>
          <p className="text-xs text-[var(--tk-muted)]">
            Online ödeme kapalıdır; banka/manuel teyit sonrası ders kredisi tanımlar.
          </p>
          <input
            type="number"
            min={1}
            max={50}
            value={creditCount}
            onChange={(e) => setCreditCount(Number(e.target.value))}
            className="tk-input text-xs"
          />
          <select value={creditMode} onChange={(e) => setCreditMode(e.target.value as typeof creditMode)} className="tk-input text-xs">
            <option value="ONE_TO_ONE">Birebir Tarife (500 TL / 60 dk)</option>
            <option value="SMALL_GROUP">Küçük Grup (kişi başı 250 TL / 60 dk)</option>
          </select>
          <button type="submit" data-testid="ops-add-credits-btn" className="tk-btn-gold w-full py-2 text-xs cursor-pointer">
            Ders Hakkı Ekle
          </button>
        </form>

        <form onSubmit={handleGrantSupport} className="tk-card p-5 space-y-3">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Gift className="h-4 w-4 text-[var(--tk-crimson)]" />
            <span>Support Free Class Onayla (+1)</span>
          </h2>
          <p className="text-xs text-[var(--tk-muted)]">
            Ücretli derste tam oturmayan bir konu için öğretmen onaylı odaklı ek destek hakkı tanımlar.
          </p>
          <textarea
            required
            minLength={5}
            rows={3}
            value={supportReason}
            onChange={(e) => setSupportReason(e.target.value)}
            placeholder="Destek konusu ve gerekçesi…"
            className="tk-input text-xs"
          />
          <button type="submit" data-testid="ops-grant-support-btn" className="tk-btn-crimson w-full py-2 text-xs cursor-pointer">
            Support Free Class (+1) Tanımla
          </button>
        </form>
      </div>

      {/* Students & Free Class Balances */}
      <div className="tk-card p-6 space-y-3">
        <h2 className="text-lg font-extrabold">Öğrenci Ders Hakkı &amp; Free Class Ailesi Bakiyeleri</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b uppercase text-[var(--tk-muted)]" style={{ borderColor: 'var(--tk-border)' }}>
                <th className="py-2 pr-3">Öğrenci</th>
                <th className="py-2 pr-3">Referans Kodu</th>
                <th className="py-2 pr-3">Satın Alınan / Yapılan / Kalan</th>
                <th className="py-2">Free Class (First / Support / Loyalty / Referral)</th>
              </tr>
            </thead>
            <tbody>
              {(summary?.students ?? []).map((s) => (
                <tr key={s.user_id} className="border-b" style={{ borderColor: 'var(--tk-border)' }}>
                  <td className="py-2 pr-3 font-bold">{s.display_name}</td>
                  <td className="py-2 pr-3 font-mono-label">{s.referral_code}</td>
                  <td className="py-2 pr-3 font-mono-label">
                    {s.purchased_credits} / {s.completed_paid_count} / <strong>{s.remaining_credits}</strong>
                  </td>
                  <td className="py-2 font-mono-label">
                    F:{s.freeClassBalances.FIRST ?? 0} · S:{s.freeClassBalances.SUPPORT ?? 0} · L:
                    {s.freeClassBalances.LOYALTY ?? 0} · R:{s.freeClassBalances.REFERRAL ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bookings List with Complete & 24h Cancel Actions */}
      <div className="tk-card p-6 space-y-3">
        <h2 className="text-lg font-extrabold">Randevular &amp; 24 Saat Kuralı İşlemleri</h2>
        {(summary?.bookings ?? []).length === 0 ? (
          <p className="text-xs text-[var(--tk-muted)]">Henüz randevu oluşturulmadı.</p>
        ) : (
          <div className="space-y-2">
            {(summary?.bookings ?? []).map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs"
                style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
              >
                <div>
                  <div className="font-bold">
                    {b.student_name} · {b.lesson_type} ({b.is_untimed ? 'Süre sınırı yok' : `${b.duration_minutes} dk`}) ·{' '}
                    {b.unit_price_try} TL
                  </div>
                  <div className="text-[var(--tk-muted)]">
                    {new Date(b.scheduled_start_at).toLocaleString('tr-TR')} · {b.format} ·{' '}
                    <strong className="text-[var(--tk-crimson)]">{b.status}</strong>
                  </div>
                </div>
                {b.status === 'SCHEDULED' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await apiRequest<{ loyaltyGranted: number }>(
                          `/api/operations/bookings/${b.id}/complete`,
                          { method: 'POST' },
                        );
                        setMsg(
                          r.loyaltyGranted > 0
                            ? 'Ders tamamlandı · 10+1 Loyalty Free Class otomatik eklendi!'
                            : 'Ders tamamlandı.',
                        );
                        await reload();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--tk-success)] px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Tamamla</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await apiRequest<{ evaluation: { status: string; creditCharged: number } }>(
                          `/api/operations/bookings/${b.id}/cancel`,
                          { method: 'POST', body: JSON.stringify({}) },
                        );
                        setMsg(
                          `İptal işlendi: ${r.evaluation.status} (Düşen ders hakkı: ${r.evaluation.creditCharged})`,
                        );
                        await reload();
                      }}
                      className="rounded-lg border px-3 py-1.5 font-bold cursor-pointer"
                      style={{ borderColor: 'var(--tk-border)' }}
                    >
                      24s Kuralı ile İptal
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

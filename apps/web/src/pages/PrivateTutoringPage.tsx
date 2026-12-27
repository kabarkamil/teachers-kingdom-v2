import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  calculatePackageSummary,
  CEFR_LEVELS,
  DEFAULT_CONTACT_PHONE,
  DEFAULT_ONE_TO_ONE_PRICE_TRY,
  DEFAULT_SMALL_GROUP_PRICE_TRY,
  DEFAULT_WHATSAPP_NUMBER,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type CefrLevel,
  type LanguageTrackCode,
  type LocalizedText,
  type TutoringMode,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { apiRequest, ApiError } from '../lib/api';

interface PublicTutoringData {
  contact: {
    phone: string;
    whatsappNumber: string;
    location?: LocalizedText;
  };
  paymentsEnabled: boolean;
  pricing: Array<{
    id: string;
    mode: 'ONE_TO_ONE' | 'SMALL_GROUP' | 'FIRST_FREE';
    priceTry: number;
    durationMinutes: number | null;
    isUntimed: boolean;
    minStudents: number;
    maxStudents: number;
    notes: LocalizedText;
  }>;
  offerings: Array<{
    id: string;
    languageCode: LanguageTrackCode;
    activeLevels: string[];
    onlineEnabled: boolean;
    inPersonAntalyaEnabled: boolean;
    smallGroupEnabled: boolean;
    focusNote: LocalizedText;
  }>;
}

export function PrivateTutoringPage() {
  const { uiLocale } = useApp();
  const [publicData, setPublicData] = useState<PublicTutoringData | null>(null);

  // Transparent Package Calculator state
  const [calcMode, setCalcMode] = useState<TutoringMode>('ONE_TO_ONE');
  const [paidLessons, setPaidLessons] = useState(10);
  const [weeklyLessons, setWeeklyLessons] = useState(2);
  const [groupSize, setGroupSize] = useState(3);
  const [referrals, setReferrals] = useState(0);
  const [includeSupport, setIncludeSupport] = useState(false);

  // Working Application Form state
  const [fullName, setFullName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [languageCode, setLanguageCode] = useState<LanguageTrackCode>('de-for-tr');
  const [levelEstimate, setLevelEstimate] = useState<CefrLevel | ''>('A1');
  const [preferredFormat, setPreferredFormat] = useState<'ONLINE' | 'IN_PERSON_ANTALYA'>('ONLINE');
  const [lessonMode, setLessonMode] = useState<TutoringMode>('ONE_TO_ONE');
  const [requestedFfc, setRequestedFfc] = useState(true);
  const [preferredSchedule, setPreferredSchedule] = useState('');
  const [goalNote, setGoalNote] = useState('');
  const [referredByCode, setReferredByCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    id: string;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    apiRequest<PublicTutoringData>('/api/tutoring/public')
      .then(setPublicData)
      .catch(() => undefined);
  }, []);

  const oneToOnePrice =
    publicData?.pricing.find((p) => p.mode === 'ONE_TO_ONE')?.priceTry ??
    DEFAULT_ONE_TO_ONE_PRICE_TRY;
  const smallGroupPrice =
    publicData?.pricing.find((p) => p.mode === 'SMALL_GROUP')?.priceTry ??
    DEFAULT_SMALL_GROUP_PRICE_TRY;
  const contactPhone = publicData?.contact.phone ?? DEFAULT_CONTACT_PHONE;
  const whatsappNumber = publicData?.contact.whatsappNumber ?? DEFAULT_WHATSAPP_NUMBER;

  const calc = useMemo(
    () =>
      calculatePackageSummary({
        mode: calcMode,
        paidLessons,
        weeklyLessons,
        referralCount: referrals,
        includeSupportFree: includeSupport,
        oneToOnePriceTry: oneToOnePrice,
        smallGroupPriceTry: smallGroupPrice,
        groupSize,
      }),
    [
      calcMode,
      paidLessons,
      weeklyLessons,
      referrals,
      includeSupport,
      oneToOnePrice,
      smallGroupPrice,
      groupSize,
    ],
  );

  async function handleApplicationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setSubmittedResult(null);

    try {
      const res = await apiRequest<{
        application: { id: string; whatsappUrl: string };
      }>('/api/tutoring/applications', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          contactInfo,
          languageCode,
          currentLevelEstimate: levelEstimate || undefined,
          preferredFormat,
          lessonMode,
          requestedFirstFreeClass: requestedFfc,
          preferredSchedule,
          goalNote,
          referredByCode,
        }),
      });

      setSubmittedResult({
        id: res.application.id,
        whatsappUrl: res.application.whatsappUrl,
      });
      setFullName('');
      setContactInfo('');
      setGoalNote('');
      setPreferredSchedule('');
      setReferredByCode('');
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Başvuru gönderilirken bir hata oluştu.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Hero */}
      <section
        className="border-b py-12 sm:py-16"
        style={{
          background:
            'radial-gradient(circle at 85% 15%, rgba(126,19,33,0.45), transparent 45%), #0C1526',
          borderColor: 'rgba(255,255,255,0.1)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl space-y-4 text-white">
            <span className="font-mono-label inline-flex items-center gap-2 rounded-full border border-[#FFF0A6]/40 bg-white/5 px-3.5 py-1 text-xs font-bold text-[#FFF0A6]">
              <MapPin className="h-3.5 w-3.5" />
              {t(uiLocale, 'tutoringHeroBadge')}
            </span>
            <h1 className="text-3xl font-extrabold sm:text-4xl lg:text-5xl lg:leading-[1.12]">
              {t(uiLocale, 'tutoringHeroTitle')}
            </h1>
            <p className="text-base text-white/80 sm:text-lg">
              {t(uiLocale, 'tutoringHeroSubtitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#basvuru-formu"
                className="tk-btn-gold inline-flex items-center gap-2 px-5 py-3 text-sm"
              >
                <span>{t(uiLocale, 'appFormTitle')}</span>
              </a>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:border-[#FFF0A6] hover:text-[#FFF0A6]"
              >
                <Phone className="h-4 w-4" />
                <span>WhatsApp: {contactPhone}</span>
              </a>
              <Link
                to="/first-free-class"
                className="inline-flex items-center gap-2 rounded-xl border border-[#FFF0A6]/40 bg-[#7E1321]/70 px-4 py-3 text-sm font-bold text-[#FFF0A6] hover:bg-[#7E1321]"
              >
                <Sparkles className="h-4 w-4" />
                <span>First Free Class (6 Dijital Kitap) →</span>
              </Link>
            </div>
          </div>

          {/* 3 Approved Pricing Cards */}
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {/* First Free Class — UNTIMED */}
            <div className="rounded-2xl border border-[#FFF0A6]/50 bg-white/[0.08] p-6 text-white">
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-xs font-bold uppercase text-[#FFF0A6]">
                  {t(uiLocale, 'priceFirstFreeTitle')}
                </span>
                <Sparkles className="h-5 w-5 text-[#FFF0A6]" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-[#FFF0A6]" data-testid="price-ffc">
                {t(uiLocale, 'priceFirstFreeAmount')}
              </div>
              <p className="mt-2 text-sm text-white/85">
                {t(uiLocale, 'priceFirstFreeRule')}
              </p>
            </div>

            {/* One-to-One 500 TL / 60 min */}
            <div className="rounded-2xl border border-white/20 bg-white/[0.06] p-6 text-white">
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-xs font-bold uppercase text-white/80">
                  {t(uiLocale, 'priceOneToOneTitle')}
                </span>
                <Clock className="h-5 w-5 text-[#FFF0A6]" />
              </div>
              <div className="mt-3 text-3xl font-extrabold" data-testid="price-1to1">
                {oneToOnePrice} TL <span className="text-base font-semibold text-white/70">/ 60 dk</span>
              </div>
              <p className="mt-2 text-sm text-white/80">
                {t(uiLocale, 'priceOneToOneRule')}
              </p>
            </div>

            {/* Small Group 2-4 Learners 250 TL / person / 60 min */}
            <div className="rounded-2xl border border-white/20 bg-white/[0.06] p-6 text-white">
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-xs font-bold uppercase text-white/80">
                  {t(uiLocale, 'priceSmallGroupTitle')}
                </span>
                <Users className="h-5 w-5 text-[#FFF0A6]" />
              </div>
              <div className="mt-3 text-3xl font-extrabold" data-testid="price-group">
                {smallGroupPrice} TL <span className="text-base font-semibold text-white/70">/ kişi · 60 dk</span>
              </div>
              <p className="mt-2 text-sm text-white/80">
                {t(uiLocale, 'priceSmallGroupRule')}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
        {/* Payments Disabled Honest Notice */}
        <div
          className="flex items-start gap-3 rounded-2xl border p-4 text-sm"
          style={{
            borderColor: 'var(--tk-gold)',
            background: 'var(--tk-surface)',
          }}
        >
          <ShieldAlert className="h-5 w-5 shrink-0 text-[var(--tk-crimson)] mt-0.5" />
          <p className="m-0 text-[var(--tk-ink)]">{t(uiLocale, 'paymentsDisabledBanner')}</p>
        </div>

        {/* Kamil Teacher + Active Live Tutoring Levels + Free Class Family */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 tk-card p-6 space-y-4">
            <span className="font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
              Eğitmen · Kurucu
            </span>
            <h2 className="text-2xl font-extrabold">Kamil Kabar (Kamil Teacher)</h2>
            <p className="text-sm leading-relaxed text-[var(--tk-muted)]">
              2004 yılından bu yana yabancı dil öğrenme ve öğretme süreçlerinin içinde; Dumlupınar Üniversitesi İngiliz Dili ve Edebiyatı ile Akdeniz Üniversitesi Alman Dili ve Edebiyatı eğitimlerini British Town Dil Okullarındaki birebir ve küçük grup deneyimiyle birleştirir.
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--tk-success)]" />
                <span><strong>Antalya Yüz Yüze:</strong> Kepez &amp; Konyaaltı odaklı randevulu dersler.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--tk-success)]" />
                <span><strong>Online:</strong> Google Meet / Zoom üzerinden tüm Türkiye ve yurt dışı.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--tk-success)]" />
                <span><strong>24 Saat Kuralı:</strong> En az 24 saat önce bildirilen erteleme/iptaller ücretsiz; 24 saatten kısa iptallerde 60 dk ders hakkı düşer.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 tk-card p-6 space-y-4">
            <div>
              <span className="font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
                Dijital A1–C2 Kapsamından Bağımsız Öğretmen Ayarı
              </span>
              <h2 className="mt-1 text-xl font-extrabold">{t(uiLocale, 'offeringsTitle')}</h2>
              <p className="mt-1 text-sm text-[var(--tk-muted)]">{t(uiLocale, 'offeringsNote')}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {(publicData?.offerings ?? []).map((off) => (
                <div key={off.id} className="tk-card-alt p-4 space-y-2">
                  <div className="font-bold text-sm">
                    {LANGUAGE_TRACKS[off.languageCode].flag}{' '}
                    {LANGUAGE_TRACKS[off.languageCode].name[uiLocale]}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {off.activeLevels.map((lvl) => (
                      <span
                        key={lvl}
                        className="font-mono-label rounded bg-[var(--tk-navy)] px-2 py-0.5 text-[11px] font-bold text-[#FFF0A6]"
                      >
                        {lvl}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-[var(--tk-muted)] leading-relaxed">
                    {off.focusNote[uiLocale]}
                  </p>
                </div>
              ))}
            </div>

            {/* 4-Part Free Class Family */}
            <div className="pt-2 border-t" style={{ borderColor: 'var(--tk-border)' }}>
              <div className="font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)] mb-2.5">
                Free Class Ailesi (4 Şeffaf Format)
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                <div className="rounded-lg border p-3" style={{ borderColor: 'var(--tk-border)' }}>
                  <strong>1. First Free Class:</strong> Yeni öğrenciye 1 kez ücretsiz tanışma ve seviye görüşmesi. <em>Süre sınırı ve devam zorunluluğu yok.</em>
                </div>
                <div className="rounded-lg border p-3" style={{ borderColor: 'var(--tk-border)' }}>
                  <strong>2. Support Free Class:</strong> Ücretli derste tam oturmayan konu için <em>öğretmen onaylı</em> odaklı pekiştirme.
                </div>
                <div className="rounded-lg border p-3" style={{ borderColor: 'var(--tk-border)' }}>
                  <strong>3. Loyalty Free Class:</strong> 10 tamamlanmış ücretli ders sonrası otomatik <strong>+1</strong> ücretsiz ders hakkı.
                </div>
                <div className="rounded-lg border p-3" style={{ borderColor: 'var(--tk-border)' }}>
                  <strong>4. Referral Free Class:</strong> Yönlendirilen arkadaş ilk ücretli dersini tamamladığında <strong>+1</strong> ücretsiz ders.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Transparent Interactive Package Calculator */}
        <section className="tk-card p-6 sm:p-8" data-testid="package-calculator">
          <div className="flex items-center gap-2 text-[var(--tk-crimson)] font-mono-label text-xs font-bold uppercase">
            <Calculator className="h-4 w-4" />
            <span>Şeffaf Planlama</span>
          </div>
          <h2 className="mt-1 text-2xl font-extrabold">{t(uiLocale, 'calcTitle')}</h2>

          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1.5">
                  Ders Yapısı
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="calc-mode-1to1"
                    onClick={() => setCalcMode('ONE_TO_ONE')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer ${
                      calcMode === 'ONE_TO_ONE'
                        ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                        : 'bg-[var(--tk-surface-alt)] text-[var(--tk-ink)]'
                    }`}
                  >
                    Birebir ({oneToOnePrice} TL)
                  </button>
                  <button
                    type="button"
                    data-testid="calc-mode-group"
                    onClick={() => setCalcMode('SMALL_GROUP')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer ${
                      calcMode === 'SMALL_GROUP'
                        ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                        : 'bg-[var(--tk-surface-alt)] text-[var(--tk-ink)]'
                    }`}
                  >
                    Grup 2–4 ({smallGroupPrice} TL/kişi)
                  </button>
                </div>
              </div>

              {calcMode === 'SMALL_GROUP' && (
                <div>
                  <label htmlFor="calc-group-size" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    {t(uiLocale, 'calcGroupSize')}: {groupSize}
                  </label>
                  <input
                    id="calc-group-size"
                    type="range"
                    min={2}
                    max={4}
                    value={groupSize}
                    onChange={(e) => setGroupSize(Number(e.target.value))}
                    className="w-full accent-[var(--tk-crimson)]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="calc-paid-lessons" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                  {t(uiLocale, 'calcPaidLessons')}: <strong>{paidLessons}</strong>
                </label>
                <input
                  id="calc-paid-lessons"
                  type="range"
                  min={1}
                  max={30}
                  value={paidLessons}
                  onChange={(e) => setPaidLessons(Number(e.target.value))}
                  className="w-full accent-[var(--tk-crimson)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="calc-weekly" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    {t(uiLocale, 'calcWeekly')}
                  </label>
                  <select
                    id="calc-weekly"
                    className="tk-input"
                    value={weeklyLessons}
                    onChange={(e) => setWeeklyLessons(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} ders / hafta
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="calc-referrals" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    {t(uiLocale, 'calcReferrals')}
                  </label>
                  <select
                    id="calc-referrals"
                    className="tk-input"
                    value={referrals}
                    onChange={(e) => setReferrals(Number(e.target.value))}
                  >
                    {[0, 1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n} arkadaş (+{n})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSupport}
                  onChange={(e) => setIncludeSupport(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--tk-crimson)]"
                />
                <span>{t(uiLocale, 'calcSupport')}</span>
              </label>
            </div>

            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
              <div className="tk-card-alt p-4">
                <div className="font-mono-label text-[11px] text-[var(--tk-muted)]">
                  ÖĞRENCİ BAŞINA TOPLAM TUTAR
                </div>
                <div className="mt-1 text-2xl font-extrabold" data-testid="calc-total-cost">
                  {calc.totalPaidPerStudentTry.toLocaleString('tr-TR')} TL
                </div>
                <p className="mt-1 text-xs text-[var(--tk-muted)]">
                  {calc.paidLessons} × {calc.unitPricePerStudentTry} TL · Tahmini ~{calc.estimatedWeeks} hafta
                  {calc.mode === 'SMALL_GROUP' &&
                    ` · ${calc.groupSize} kişilik grup toplamı: ${calc.totalGroupRevenueTry.toLocaleString('tr-TR')} TL`}
                </p>
              </div>

              <div className="tk-card-alt p-4">
                <div className="font-mono-label text-[11px] text-[var(--tk-muted)]">
                  ÜCRETSİZ DERS KAZANCI
                </div>
                <div className="mt-1 text-2xl font-extrabold text-[var(--tk-success)]">
                  1 Süresiz First + {calc.timedFreeLessons} Süreli (60 dk)
                </div>
                <p className="mt-1 text-xs text-[var(--tk-muted)]">
                  First Free (süre sınırı yok) + {calc.loyaltyFreeLessons} Loyalty + {calc.referralFreeLessons} Referral + {calc.supportFreeLessons} Support
                </p>
              </div>

              <div className="tk-card-alt p-4">
                <div className="font-mono-label text-[11px] text-[var(--tk-muted)]">
                  TOPLAM SÜRELİ AKTİF ÇALIŞMA
                </div>
                <div className="mt-1 text-2xl font-extrabold">
                  {calc.totalTimedActiveMinutes.toLocaleString('tr-TR')} dk
                </div>
                <p className="mt-1 text-xs text-[var(--tk-muted)]">
                  Klasik 45 dk akademik saate göre +{calc.extraMinutesVs45MinSystem.toLocaleString('tr-TR')} dk ek aktif pratik (süre sınırsız First Free Class hariç).
                </p>
              </div>

              <div className="tk-card-alt p-4">
                <div className="font-mono-label text-[11px] text-[var(--tk-muted)]">
                  EFEKTİF 60 DK DERS MALİYETİ
                </div>
                <div className="mt-1 text-2xl font-extrabold">
                  {calc.effectiveCostPerTimedLessonTry.toLocaleString('tr-TR')} TL
                </div>
                <p className="mt-1 text-xs text-[var(--tk-muted)]">
                  Kazanılan süreli Free Class hakları dahil kişi başı ortalama 60 dk maliyeti.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Working Application Form + FAQ */}
        <div className="grid gap-8 lg:grid-cols-12" id="basvuru-formu">
          <div className="lg:col-span-7 tk-card p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[var(--tk-crimson)] font-mono-label text-xs font-bold uppercase">
              <CalendarClock className="h-4 w-4" />
              <span>Canlı Kayıt</span>
            </div>
            <h2 className="mt-1 text-2xl font-extrabold">{t(uiLocale, 'appFormTitle')}</h2>
            <p className="mt-1 text-sm text-[var(--tk-muted)]">{t(uiLocale, 'appFormSubtitle')}</p>

            <form onSubmit={handleApplicationSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="app-full-name" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Ad Soyad *
                  </label>
                  <input
                    id="app-full-name"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Örn: Elif Yılmaz"
                    className="tk-input"
                  />
                </div>
                <div>
                  <label htmlFor="app-contact" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Telefon / E-posta *
                  </label>
                  <input
                    id="app-contact"
                    required
                    minLength={5}
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="+90 5xx xxx xx xx veya e-posta"
                    className="tk-input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="app-language" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Dil Kolu *
                  </label>
                  <select
                    id="app-language"
                    className="tk-input"
                    value={languageCode}
                    onChange={(e) => setLanguageCode(e.target.value as LanguageTrackCode)}
                  >
                    {LANGUAGE_TRACK_CODES.map((code) => (
                      <option key={code} value={code}>
                        {LANGUAGE_TRACKS[code].name[uiLocale]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="app-level" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Tahmini CEFR Seviyesi (A1–C2)
                  </label>
                  <select
                    id="app-level"
                    className="tk-input"
                    value={levelEstimate}
                    onChange={(e) => setLevelEstimate(e.target.value as CefrLevel | '')}
                  >
                    <option value="">Emin değilim (First Free Class’ta belirlensin)</option>
                    {CEFR_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="app-format" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Format *
                  </label>
                  <select
                    id="app-format"
                    className="tk-input"
                    value={preferredFormat}
                    onChange={(e) =>
                      setPreferredFormat(e.target.value as 'ONLINE' | 'IN_PERSON_ANTALYA')
                    }
                  >
                    <option value="ONLINE">Online (Google Meet / Zoom)</option>
                    <option value="IN_PERSON_ANTALYA">Yüz Yüze — Antalya (Kepez / Konyaaltı)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="app-mode" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Ders Yapısı *
                  </label>
                  <select
                    id="app-mode"
                    className="tk-input"
                    value={lessonMode}
                    onChange={(e) => setLessonMode(e.target.value as TutoringMode)}
                  >
                    <option value="ONE_TO_ONE">Birebir Özel Ders ({oneToOnePrice} TL / 60 dk)</option>
                    <option value="SMALL_GROUP">
                      Küçük Grup 2–4 Kişi (kişi başı {smallGroupPrice} TL / 60 dk)
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="app-schedule" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Uygun Gün / Saatler
                  </label>
                  <input
                    id="app-schedule"
                    value={preferredSchedule}
                    onChange={(e) => setPreferredSchedule(e.target.value)}
                    placeholder="Örn: Hafta içi 19:00 sonrası"
                    className="tk-input"
                  />
                </div>
                <div>
                  <label htmlFor="app-referral" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                    Referans Kodu (Varsa)
                  </label>
                  <input
                    id="app-referral"
                    value={referredByCode}
                    onChange={(e) => setReferredByCode(e.target.value)}
                    placeholder="Arkadaş davet kodu"
                    className="tk-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="app-goal" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                  Öğrenme Hedefiniz / Notunuz
                </label>
                <textarea
                  id="app-goal"
                  rows={3}
                  value={goalNote}
                  onChange={(e) => setGoalNote(e.target.value)}
                  placeholder="Örn: A1 Almanca ile başlamak, konuşma pratiği yapmak istiyorum."
                  className="tk-input"
                />
              </div>

              <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={requestedFfc}
                  onChange={(e) => setRequestedFfc(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--tk-crimson)]"
                />
                <span>
                  Ücretsiz, <strong>süre sınırı ve devam zorunluluğu olmayan</strong> First Free Class tanışma dersi talep ediyorum.
                </span>
              </label>

              {submitError && (
                <div
                  className="rounded-xl p-3 text-sm font-medium"
                  style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
                >
                  {submitError}
                </div>
              )}

              {submittedResult && (
                <div
                  data-testid="application-success"
                  className="rounded-xl border p-4 space-y-2"
                  style={{
                    borderColor: 'var(--tk-success)',
                    background: 'var(--tk-success-soft)',
                  }}
                >
                  <div className="font-bold text-sm text-[var(--tk-success)]">
                    ✓ {t(uiLocale, 'appSuccessTitle')} (Başvuru No: {submittedResult.id})
                  </div>
                  <p className="text-xs text-[var(--tk-ink)]">
                    Talebiniz veritabanına güvenle kaydedildi. Dilerseniz hazırlanan özetle doğrudan WhatsApp üzerinden de yazabilirsiniz:
                  </p>
                  <a
                    href={submittedResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--tk-navy)] px-3 py-1.5 text-xs font-bold text-[#FFF0A6]"
                  >
                    <span>WhatsApp ile Gönder ({contactPhone})</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                data-testid="application-submit"
                className="tk-btn-crimson w-full py-3 text-sm cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Kaydediliyor…' : t(uiLocale, 'appSubmit')}
              </button>
            </form>
          </div>

          {/* FAQ */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-2xl font-extrabold">{t(uiLocale, 'faqTitle')}</h2>
            {[
              {
                q: 'First Free Class gerçekten süre sınırı ve devam zorunluluğu olmadan mı yapılıyor?',
                a: 'Evet. İlk ücretsiz derste sabit 60 dakika veya 25 dakika kronometre zorunluluğu yoktur; seviyenizi, hedefinizi ve çalışma modelini baskısızca netleştiririz. Devam etmeme kararında hiçbir ücret doğmaz.',
              },
              {
                q: 'Birebir ve 2–4 kişilik küçük grup ücret farkı nedir?',
                a: `Ücretli birebir ders ${oneToOnePrice} TL / kesintisiz 60 dakikadır. 2–4 kişilik küçük grup dersleri kişi başı ${smallGroupPrice} TL / 60 dakikadır ve grup tarifesi yönetici panelinden güncellenebilir.`,
              },
              {
                q: '24 saat iptal ve erteleme kuralı nasıl işler?',
                a: 'Planlanan ders saatinden en az 24 saat önce bildirilen değişiklikler ücretsiz ertelenir. 24 saatten kısa iptallerde veya mazeretsiz katılmamada 60 dakikalık ders hakkı düşer.',
              },
              {
                q: 'Ödeme sistem üzerinden mi alınıyor?',
                a: 'Hayır, gerçek çevrimiçi ödeme ve tahsilat entegrasyonu şu an kapalıdır. Ödeme koşulları ve ders hakları görüşmede şeffaf biçimde yazılı teyit edilir.',
              },
              {
                q: 'Platformdaki seviye testleri resmî CEFR sertifikası yerine geçer mi?',
                a: 'Hayır. Dijital platformdaki seviye tespiti, sınavlar ve AI eğitmen geri bildirimleri eğitim ve gelişim amaçlıdır; resmî bir CEFR sertifikası yerine geçmez.',
              },
            ].map((item, idx) => (
              <details key={idx} className="tk-card p-4 group" open={idx === 0}>
                <summary className="cursor-pointer list-none font-bold text-sm flex items-center justify-between gap-2">
                  <span>{item.q}</span>
                  <span className="text-[var(--tk-crimson)] font-mono-label">+</span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--tk-muted)]">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

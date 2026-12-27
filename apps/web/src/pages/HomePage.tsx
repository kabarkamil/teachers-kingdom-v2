import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Layers,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import {
  CEFR_LEVELS,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type CefrLevel,
  type CefrMode,
  type LanguageTrackCode,
  type LocalizedText,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { apiRequest } from '../lib/api';

interface PathDetail {
  id: string;
  languageCode: LanguageTrackCode;
  languageName: LocalizedText;
  levelCode: CefrLevel;
  title: LocalizedText;
  canDoSummary: LocalizedText;
  curriculumStatus: string;
  descriptors: Array<{
    mode: CefrMode;
    scaleName: string;
    canDo: LocalizedText;
  }>;
  units: Array<{
    id: string;
    slug: string;
    orderIndex: number;
    title: LocalizedText;
    theme: LocalizedText;
    canDoFocus: LocalizedText;
  }>;
}

const MODE_LABEL_KEYS: Record<CefrMode, string> = {
  RECEPTION: 'modeReception',
  PRODUCTION: 'modeProduction',
  INTERACTION: 'modeInteraction',
  MEDIATION: 'modeMediation',
};

export function HomePage() {
  const { uiLocale, activeLanguage, activeLevel, setActivePath } = useApp();
  const [pathDetail, setPathDetail] = useState<PathDetail | null>(null);
  const [totalPathsCount, setTotalPathsCount] = useState<number>(18);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      apiRequest<{ paths: Array<{ id: string }> }>('/api/curriculum/paths'),
      apiRequest<{ path: PathDetail }>(
        `/api/curriculum/paths/${activeLanguage}/${activeLevel}`,
      ),
    ])
      .then(([allRes, detailRes]) => {
        if (cancelled) return;
        setTotalPathsCount(allRes.paths.length);
        setPathDetail(detailRes.path);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeLanguage, activeLevel]);

  const currentLangMeta = LANGUAGE_TRACKS[activeLanguage];

  return (
    <div>
      {/* Deep Navy Hero matching Teachers Kingdom visual DNA */}
      <section
        className="relative overflow-hidden border-b"
        style={{
          background:
            'radial-gradient(circle at 82% 18%, rgba(126,19,33,0.42), transparent 44%), linear-gradient(135deg, #0a1222 0%, #0f1b33 65%, #162442 100%)',
          borderColor: 'rgba(255,255,255,0.1)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FFF0A6]/30 bg-white/5 px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#FFF0A6]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t(uiLocale, 'heroBadge')}</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
                {t(uiLocale, 'heroTitleBefore')}{' '}
                <span className="inline-block rounded-lg bg-[#FFF0A6] px-2.5 py-0.5 text-[#111216]">
                  {t(uiLocale, 'heroTitleHighlight')}
                </span>
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                {t(uiLocale, 'heroSubtitle')}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#paths-explorer"
                  className="tk-btn-gold inline-flex items-center gap-2 px-5 py-3 text-sm"
                >
                  <span>{t(uiLocale, 'heroCtaLearn')}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  to="/ozel-ders"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:border-[#FFF0A6] hover:text-[#FFF0A6]"
                >
                  <GraduationCap className="h-4 w-4" />
                  <span>{t(uiLocale, 'heroCtaTutoring')}</span>
                </Link>
              </div>
            </div>

            {/* Right: Live Private Tutoring Transparent Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-6 backdrop-blur-md text-white space-y-4">
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <div>
                    <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#FFF0A6]">
                      Kamil Teacher · Antalya &amp; Online
                    </span>
                    <h2 className="mt-0.5 text-lg font-bold">
                      {t(uiLocale, 'priceFirstFreeTitle')} + 60 dk Standart
                    </h2>
                  </div>
                  <span className="rounded-lg bg-[#7E1321] px-2.5 py-1 font-mono-label text-xs font-bold text-[#FFF0A6]">
                    {totalPathsCount} CEFR YOL
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                    <div className="font-mono-label text-[10px] text-white/70">FIRST FREE</div>
                    <div className="mt-1 text-lg font-extrabold text-[#FFF0A6]">0 TL</div>
                    <div className="text-[11px] text-white/75">Süre sınırı yok</div>
                  </div>
                  <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                    <div className="font-mono-label text-[10px] text-white/70">BİREBİR</div>
                    <div className="mt-1 text-lg font-extrabold text-white">500 TL</div>
                    <div className="text-[11px] text-white/75">Kesintisiz 60 dk</div>
                  </div>
                  <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                    <div className="font-mono-label text-[10px] text-white/70">GRUP (2–4)</div>
                    <div className="mt-1 text-lg font-extrabold text-white">250 TL</div>
                    <div className="text-[11px] text-white/75">Kişi başı / 60 dk</div>
                  </div>
                </div>

                <Link
                  to="/ozel-ders"
                  className="block w-full text-center rounded-xl bg-white py-2.5 text-sm font-bold text-[#0C1526] transition hover:bg-[#FFF0A6]"
                >
                  {t(uiLocale, 'heroCtaTutoring')} →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 18 CEFR A1-C2 Learning Paths Explorer */}
      <section id="paths-explorer" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--tk-crimson)]">
              <Compass className="h-4 w-4" />
              Council of Europe CEFR Companion Volume (A1–C2)
            </span>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              {t(uiLocale, 'pathsTitle')}
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-[var(--tk-muted)] sm:text-base">
              {t(uiLocale, 'pathsSubtitle')}
            </p>
          </div>
          <div className="font-mono-label text-xs px-3 py-1.5 rounded-lg border self-start" style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface)' }}>
            {totalPathsCount} / 18 · A1–C2 (No Pre-A1)
          </div>
        </div>

        {/* Language Track Selector (Independent of UI Locale) */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3" role="tablist" aria-label="Target language track">
          {LANGUAGE_TRACK_CODES.map((code) => {
            const meta = LANGUAGE_TRACKS[code];
            const isSelected = activeLanguage === code;
            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`track-btn-${code}`}
                onClick={() => void setActivePath(code, activeLevel)}
                className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                  isSelected
                    ? 'border-[var(--tk-crimson)] ring-2 ring-[var(--tk-crimson)]/25'
                    : 'hover:border-[var(--tk-muted)]'
                }`}
                style={{
                  background: isSelected ? 'var(--tk-surface)' : 'var(--tk-surface-alt)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl" aria-hidden="true">
                    {meta.flag}
                  </span>
                  <span className="font-mono-label text-[11px] font-semibold uppercase text-[var(--tk-crimson)]">
                    A1 – C2
                  </span>
                </div>
                <div className="mt-2 font-bold text-base">{meta.name[uiLocale]}</div>
                <p className="mt-1 text-xs text-[var(--tk-muted)] leading-relaxed">
                  {meta.pedagogicalFocus[uiLocale]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Strictly A1-C2 Level Selector (ZERO Pre-A1) */}
        <div className="mt-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="CEFR Level">
          {CEFR_LEVELS.map((lvl) => {
            const selected = activeLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`level-btn-${lvl}`}
                onClick={() => void setActivePath(activeLanguage, lvl)}
                className={`font-mono-label min-w-[68px] rounded-xl border px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
                  selected
                    ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                    : 'bg-[var(--tk-surface)] text-[var(--tk-ink)] hover:bg-[var(--tk-surface-alt)]'
                }`}
                style={!selected ? { borderColor: 'var(--tk-border)' } : undefined}
              >
                {lvl}
              </button>
            );
          })}
        </div>

        {/* Active Learning Path Detail Card (Live from DB) */}
        <div className="mt-6 tk-card p-6 space-y-6" data-testid="active-path-card">
          {loading && (
            <p className="text-sm text-[var(--tk-muted)]">Yükleniyor / Loading…</p>
          )}
          {error && (
            <p className="text-sm text-[var(--tk-danger)]">{error}</p>
          )}
          {!loading && pathDetail && (
            <>
              <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: 'var(--tk-border)' }}>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-label rounded-md bg-[var(--tk-crimson)] px-2.5 py-1 text-xs font-bold text-white">
                      {currentLangMeta.name[uiLocale]} · {pathDetail.levelCode}
                    </span>
                    <span className="font-mono-label rounded-md px-2.5 py-1 text-xs font-semibold" style={{ background: 'var(--tk-surface-alt)', color: 'var(--tk-muted)' }}>
                      {t(uiLocale, 'curriculumStatusSample')}
                    </span>
                  </div>
                  <h3 className="mt-2 text-xl font-extrabold">{pathDetail.title[uiLocale]}</h3>
                  <p className="mt-1 text-sm text-[var(--tk-muted)]">
                    {pathDetail.canDoSummary[uiLocale]}
                  </p>
                </div>
              </div>

              {/* 4 CEFR Companion Volume Modes */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {pathDetail.descriptors.map((desc) => (
                  <div key={desc.mode} className="tk-card-alt p-4 space-y-1.5">
                    <div className="font-mono-label text-[11px] font-bold uppercase text-[var(--tk-crimson)]">
                      {t(uiLocale, MODE_LABEL_KEYS[desc.mode])}
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--tk-ink)]">
                      {desc.canDo[uiLocale]}
                    </p>
                  </div>
                ))}
              </div>

              {/* Starter Published Units for this Path */}
              <div>
                <h4 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[var(--tk-muted)] mb-3">
                  <BookOpen className="h-4 w-4 text-[var(--tk-crimson)]" />
                  <span>{t(uiLocale, 'publishedUnits')}</span>
                </h4>
                <div className="grid gap-3 md:grid-cols-2">
                  {pathDetail.units.map((u) => (
                    <Link
                      key={u.id}
                      to={`/ogren/${pathDetail.languageCode}/${pathDetail.levelCode}/unite/${u.slug}`}
                      data-testid={`open-unit-${u.slug}`}
                      className="rounded-xl border p-4 flex flex-col justify-between gap-2 transition hover:border-[var(--tk-crimson)] hover:shadow-sm"
                      style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface)' }}
                    >
                      <div>
                        <span className="font-mono-label text-[11px] text-[var(--tk-crimson)] font-bold">
                          {u.slug.toUpperCase()} · 7 AKTİF MODÜL
                        </span>
                        <div className="font-bold text-base mt-0.5">{u.title[uiLocale]}</div>
                        <p className="text-xs text-[var(--tk-muted)] mt-1">{u.theme[uiLocale]}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 text-xs font-bold text-[var(--tk-crimson)]">
                        <span className="inline-flex items-center gap-1.5 text-[var(--tk-muted)] font-normal">
                          <Layers className="h-3.5 w-3.5" />
                          Kelime · Dilbilgisi · Dinleme · Okuma · Yazma · Konuşma · Arabuluculuk
                        </span>
                        <span className="shrink-0">Üniteyi Aç →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Honest Ecosystem Architecture Overview (no fake clickable stubs) */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="tk-card p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[var(--tk-crimson)] font-mono-label text-xs font-bold uppercase">
            <MessageSquare className="h-4 w-4" />
            <span>Teachers Kingdom v2.0</span>
          </div>
          <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
            {t(uiLocale, 'modulesRoadmapTitle')}
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            {[
              { name: '18 CEFR A1–C2 Yolu & Can-Do', phase: 'Aktif', active: true, to: '#paths-explorer' },
              { name: 'Kelime (SM-2), Dilbilgisi, Okuma, Dinleme', phase: 'Aktif', active: true, to: '/kelime' },
              { name: 'Karaoke Stüdyosu (Özgün Ses)', phase: 'Aktif', active: true, to: '/karaoke' },
              { name: 'Scharade / Sessiz Sinema', phase: 'Aktif', active: true, to: '/scharade' },
              { name: 'Dijipedi Ansiklopedisi', phase: 'Aktif', active: true, to: '/dijipedi' },
              { name: 'Özel Ders Tanıtım, Hesaplayıcı & Başvuru', phase: 'Aktif', active: true, to: '/ozel-ders' },
              { name: 'Quiz Merkezi & Sınav Bankası', phase: 'Aktif', active: true, to: '/sinav-bankasi' },
              { name: 'Arena & Persönlicher Trainer', phase: 'Aktif', active: true, to: '/egitmen' },
              { name: 'First Free Class (9 Aşama / 60 Alt Başlık / 6 Kitap)', phase: 'Aktif', active: true, to: '/first-free-class' },
            ].map((item) =>
              item.to && item.to.startsWith('/') ? (
                <Link
                  key={item.name}
                  to={item.to}
                  className="rounded-xl border p-3.5 transition hover:shadow-sm"
                  style={{
                    borderColor: 'var(--tk-success)',
                    background: 'var(--tk-success-soft)',
                  }}
                >
                  <div className="font-mono-label text-[11px] font-bold text-[var(--tk-success)]">
                    ✓ {item.phase}
                  </div>
                  <div className="mt-1 font-semibold">{item.name} →</div>
                </Link>
              ) : (
                <div
                  key={item.name}
                  className="rounded-xl border p-3.5"
                  style={{
                    borderColor: item.active ? 'var(--tk-success)' : 'var(--tk-border)',
                    background: item.active ? 'var(--tk-success-soft)' : 'var(--tk-surface-alt)',
                  }}
                >
                  <div
                    className="font-mono-label text-[11px] font-bold"
                    style={{ color: item.active ? 'var(--tk-success)' : 'var(--tk-muted)' }}
                  >
                    {item.phase}
                  </div>
                  <div className="mt-1 font-semibold">{item.name}</div>
                </div>
              ),
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

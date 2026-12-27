import { useEffect, useState } from 'react';
import { BookOpenText, Search, Star, Volume2 } from 'lucide-react';
import { CEFR_LEVELS, LANGUAGE_TRACK_CODES, LANGUAGE_TRACKS, type LocalizedText } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

interface DijipediArticle {
  id: string;
  slug: string;
  languageCode: string;
  levelCode: string;
  topic: string;
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText;
  isFavorite: boolean;
}

export function DijipediPage() {
  const { uiLocale, user } = useApp();
  const [lang, setLang] = useState('all');
  const [level, setLevel] = useState('');
  const [q, setQ] = useState('');
  const [articles, setArticles] = useState<DijipediArticle[]>([]);
  const [selected, setSelected] = useState<DijipediArticle | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (lang && lang !== 'all') p.set('lang', lang);
    if (level) p.set('level', level);
    if (q.trim()) p.set('q', q.trim());
    apiRequest<{ articles: DijipediArticle[] }>(`/api/dijipedi?${p.toString()}`)
      .then((res) => {
        setArticles(res.articles);
        setSelected((prev) =>
          prev && res.articles.some((a) => a.id === prev.id)
            ? res.articles.find((a) => a.id === prev.id) ?? null
            : res.articles[0] ?? null,
        );
      })
      .catch(() => undefined);
  }, [lang, level, q]);

  async function toggleFavorite(a: DijipediArticle) {
    if (!user) return;
    const res = await apiRequest<{ isFavorite: boolean }>('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({
        entityType: 'DIJIPEDI',
        entityId: a.id,
        labelSnapshot: a.title[uiLocale],
      }),
    });
    setArticles((prev) =>
      prev.map((x) => (x.id === a.id ? { ...x, isFavorite: res.isFavorite } : x)),
    );
    if (selected?.id === a.id) setSelected({ ...a, isFavorite: res.isFavorite });
  }

  function readAloud(text: string) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = uiLocale === 'de' ? 'de-DE' : uiLocale === 'en' ? 'en-GB' : 'tr-TR';
      window.speechSynthesis.speak(u);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
          <BookOpenText className="h-4 w-4" />
          Dil ve Kültür Ansiklopedisi
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">Dijipedi</h1>
      </div>

      <div className="tk-card p-4 grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-3 text-[var(--tk-muted)]" />
          <input
            data-testid="dijipedi-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Konu, dilbilgisi veya kültür ara…"
            className="tk-input pl-9"
          />
        </div>
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="tk-input">
          <option value="all">Tüm Diller</option>
          {LANGUAGE_TRACK_CODES.map((c) => (
            <option key={c} value={c}>
              {LANGUAGE_TRACKS[c].name[uiLocale]}
            </option>
          ))}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="tk-input">
          <option value="">Tüm Seviyeler (A1–C2)</option>
          {CEFR_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          {articles.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelected(a)}
              className={`w-full text-left tk-card p-4 space-y-1 cursor-pointer ${
                selected?.id === a.id ? 'border-[var(--tk-crimson)] ring-2 ring-[var(--tk-crimson)]/20' : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono-label text-[var(--tk-crimson)] font-bold">
                <span>
                  {a.levelCode} · {a.topic}
                </span>
                {a.isFavorite && <Star className="h-3.5 w-3.5 fill-[#E5A910] text-[#E5A910]" />}
              </div>
              <div className="font-bold text-sm">{a.title[uiLocale]}</div>
              <p className="text-xs text-[var(--tk-muted)]">{a.summary[uiLocale]}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7 tk-card p-6 sm:p-8 space-y-4">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-label rounded-md bg-[var(--tk-navy)] px-2.5 py-1 text-xs font-bold text-[#FFF0A6]">
                  {selected.levelCode} · {selected.topic}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => readAloud(`${selected.title[uiLocale]}. ${selected.body[uiLocale]}`)}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Dinle</span>
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={() => void toggleFavorite(selected)}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer"
                      style={{ borderColor: 'var(--tk-border)' }}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${selected.isFavorite ? 'fill-[#E5A910] text-[#E5A910]' : ''}`}
                      />
                      <span>{selected.isFavorite ? 'Favoride' : 'Favorile'}</span>
                    </button>
                  )}
                </div>
              </div>
              <h2 className="text-2xl font-extrabold">{selected.title[uiLocale]}</h2>
              <p className="text-sm font-semibold text-[var(--tk-muted)]">
                {selected.summary[uiLocale]}
              </p>
              <div className="pt-4 border-t text-base leading-relaxed" style={{ borderColor: 'var(--tk-border)' }}>
                {selected.body[uiLocale]}
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--tk-muted)]">Sonuç bulunamadı.</p>
          )}
        </div>
      </div>
    </div>
  );
}

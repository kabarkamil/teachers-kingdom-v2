import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, Search, Star, Volume2 } from 'lucide-react';
import {
  CEFR_LEVELS,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type LocalizedText,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

interface VocabRow {
  id: string;
  languageCode: string;
  levelCode: string;
  unitSlug: string;
  term: string;
  article: string | null;
  plural: string | null;
  phoneticIpa: string | null;
  translation: LocalizedText;
  exampleSentence: string;
  topicTag: string;
  isFavorite: boolean;
  dueForReview: boolean;
}

export function VocabularyHubPage() {
  const { uiLocale, user } = useApp();
  const [lang, setLang] = useState<string>('');
  const [level, setLevel] = useState<string>('');
  const [query, setQuery] = useState('');
  const [dueOnly, setDueOnly] = useState(false);
  const [items, setItems] = useState<VocabRow[]>([]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (lang) params.set('lang', lang);
    if (level) params.set('level', level);
    if (query.trim()) params.set('q', query.trim());
    apiRequest<{ items: VocabRow[] }>(`/api/vocabulary?${params.toString()}`)
      .then((res) => setItems(res.items))
      .catch(() => undefined);
  }, [lang, level, query]);

  const visible = dueOnly ? items.filter((i) => i.dueForReview) : items;

  async function toggleFav(item: VocabRow) {
    if (!user) return;
    const res = await apiRequest<{ isFavorite: boolean }>('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({
        entityType: 'VOCAB',
        entityId: item.id,
        labelSnapshot: `${item.article && item.article !== '—' ? `${item.article} ` : ''}${item.term}`,
      }),
    });
    setItems((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, isFavorite: res.isFavorite } : x)),
    );
  }

  function speak(item: VocabRow) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(item.term);
      u.lang =
        item.languageCode === 'de-for-tr'
          ? 'de-DE'
          : item.languageCode === 'en-for-tr'
            ? 'en-GB'
            : 'tr-TR';
      window.speechSynthesis.speak(u);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
          <BookMarked className="h-4 w-4" />
          18 Yol Tematik Sözlük &amp; SM-2
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">Kelime Merkezi ({visible.length})</h1>
      </div>

      <div className="tk-card p-4 grid gap-3 sm:grid-cols-4">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-3 text-[var(--tk-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kelime veya anlam ara…"
            className="tk-input pl-9"
          />
        </div>
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="tk-input">
          <option value="">Tüm Diller</option>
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
        <label className="flex items-center gap-2 text-xs font-bold px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={dueOnly}
            onChange={(e) => setDueOnly(e.target.checked)}
            className="h-4 w-4 accent-[var(--tk-crimson)]"
          />
          <span>Sadece Tekrar Zamanı Gelenler</span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((item) => (
          <article key={item.id} className="tk-card p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-label text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--tk-navy)] text-[#FFF0A6]">
                  {item.levelCode} · #{item.topicTag}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => speak(item)}
                    className="p-1.5 rounded-lg hover:bg-[var(--tk-surface-alt)] cursor-pointer"
                    aria-label="Telaffuz dinle"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={() => void toggleFav(item)}
                      className="p-1.5 rounded-lg hover:bg-[var(--tk-surface-alt)] cursor-pointer"
                      aria-label="Favori"
                    >
                      <Star
                        className={`h-4 w-4 ${item.isFavorite ? 'fill-[#E5A910] text-[#E5A910]' : ''}`}
                      />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 text-lg font-extrabold">
                {item.article && item.article !== '—' ? (
                  <span className="text-[var(--tk-crimson)] mr-1">{item.article}</span>
                ) : null}
                {item.term}
              </div>
              {item.plural && item.plural !== '—' && (
                <div className="text-xs text-[var(--tk-muted)]">Çoğul: {item.plural}</div>
              )}
              <div className="mt-1 text-sm font-semibold">{item.translation[uiLocale]}</div>
              <p className="mt-2 text-xs italic text-[var(--tk-muted)]">“{item.exampleSentence}”</p>
            </div>
            <Link
              to={`/ogren/${item.languageCode}/${item.levelCode}/unite/${item.unitSlug}`}
              className="text-xs font-bold text-[var(--tk-crimson)] hover:underline"
            >
              Ünitede SM-2 ile çalış →
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}

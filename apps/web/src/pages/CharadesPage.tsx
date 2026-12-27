import React, { useEffect, useState } from 'react';
import { Eye, Sparkles, Timer } from 'lucide-react';
import {
  CEFR_LEVELS,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type LocalizedText,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { CharadesIllustration } from '../components/CharadesIllustration';

interface CharadeCard {
  id: string;
  languageCode: string;
  levelCode: string;
  category: string;
  targetWord: string;
  article: string | null;
  hints: LocalizedText;
  svgKey: string;
}

export function CharadesPage() {
  const { uiLocale } = useApp();
  const [lang, setLang] = useState('');
  const [level, setLevel] = useState('');
  const [cards, setCards] = useState<CharadeCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [score, setScore] = useState(0);
  const [timerMode, setTimerMode] = useState<0 | 30 | 60>(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    const p = new URLSearchParams();
    if (lang) p.set('lang', lang);
    if (level) p.set('level', level);
    apiRequest<{ cards: CharadeCard[] }>(`/api/charades?${p.toString()}`)
      .then((res) => {
        setCards(res.cards);
        setIdx(0);
        setFeedback(null);
        setShowHint(false);
      })
      .catch(() => undefined);
  }, [lang, level]);

  useEffect(() => {
    if (timerMode === 0) return;
    setSecondsLeft(timerMode);
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerMode, idx]);

  const card = cards[idx];

  function handleGuess(e: React.FormEvent) {
    e.preventDefault();
    if (!card) return;
    const cleanGuess = guess.trim().toLowerCase();
    const target = card.targetWord.toLowerCase();
    const full = card.article ? `${card.article.toLowerCase()} ${target}` : target;
    if (cleanGuess === target || cleanGuess === full) {
      setFeedback('correct');
      setScore((s) => s + (showHint ? 5 : 10));
    } else {
      setFeedback('wrong');
    }
  }

  function nextCard() {
    setIdx((i) => (cards.length > 0 ? (i + 1) % cards.length : 0));
    setGuess('');
    setShowHint(false);
    setFeedback(null);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
            <Sparkles className="h-4 w-4" />
            Scharade · Görsel Kelime Tahmini
          </span>
          <h1 className="mt-1 text-3xl font-extrabold">Scharade / Sessiz Sinema</h1>
        </div>
        <div className="font-mono-label rounded-xl bg-[var(--tk-navy)] px-4 py-2 text-sm font-bold text-[#FFF0A6]" data-testid="charades-score">
          Puan: {score}
        </div>
      </div>

      <div className="tk-card p-4 grid gap-3 sm:grid-cols-3">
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
        <div className="flex items-center gap-1.5">
          <Timer className="h-4 w-4 text-[var(--tk-muted)]" />
          {([0, 30, 60] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setTimerMode(sec)}
              className={`flex-1 rounded-lg border py-2 text-xs font-bold cursor-pointer ${
                timerMode === sec ? 'bg-[var(--tk-navy)] text-[#FFF0A6]' : 'bg-[var(--tk-surface-alt)]'
              }`}
            >
              {sec === 0 ? 'Süresiz' : `${sec}s`}
            </button>
          ))}
        </div>
      </div>

      {card && (
        <div className="tk-card p-8 text-center space-y-5" data-testid="charades-card">
          <div className="flex items-center justify-between text-xs font-mono-label text-[var(--tk-muted)]">
            <span>
              {card.languageCode} · {card.levelCode} · {card.category}
            </span>
            {timerMode > 0 && <span>Kalan: {secondsLeft}s</span>}
          </div>

          <div className="py-4">
            <CharadesIllustration svgKey={card.svgKey} />
          </div>

          {showHint && (
            <p className="text-sm font-semibold text-[var(--tk-crimson)]">
              İpucu: {card.hints[uiLocale]} {card.article ? `(Artikel: ${card.article})` : ''}
            </p>
          )}

          <form onSubmit={handleGuess} className="max-w-md mx-auto flex gap-2">
            <input
              data-testid="charades-input"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Görseldeki kelimeyi yazın…"
              className="tk-input"
            />
            <button type="submit" className="tk-btn-crimson px-5 text-sm cursor-pointer">
              Tahmin Et
            </button>
          </form>

          {feedback === 'correct' && (
            <div className="text-sm font-bold text-[var(--tk-success)]" data-testid="charades-correct">
              ✓ Harika! Doğru yanıt: {card.article ? `${card.article} ` : ''}
              {card.targetWord}
            </div>
          )}
          {feedback === 'wrong' && (
            <div className="text-sm font-bold text-[var(--tk-danger)]">
              Henüz değil — ipucu açabilir veya tekrar deneyebilirsiniz.
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer"
              style={{ borderColor: 'var(--tk-border)' }}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>İpucu Göster</span>
            </button>
            <button
              type="button"
              onClick={nextCard}
              className="tk-btn-gold px-4 py-2 text-xs cursor-pointer"
            >
              Sonraki Görsel →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

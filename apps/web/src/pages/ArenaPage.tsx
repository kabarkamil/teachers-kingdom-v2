import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Zap } from 'lucide-react';
import {
  CEFR_LEVELS,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type CefrLevel,
  type LanguageTrackCode,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

interface ArenaQuestion {
  id: string;
  prompt: string;
  options: string[];
  skillTag: string;
}

interface LeaderboardEntry {
  rank: number;
  id: string;
  playerLabel: string;
  languageCode: string;
  levelCode: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationMs: number;
}

export function ArenaPage() {
  const { user, uiLocale, activeLanguage, activeLevel } = useApp();
  const [lang, setLang] = useState<LanguageTrackCode>(activeLanguage);
  const [level, setLevel] = useState<CefrLevel>(activeLevel);
  const [questions, setQuestions] = useState<ArenaQuestion[]>([]);
  const [running, setRunning] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    score: number;
    correctCount: number;
    totalQuestions: number;
    accuracyPercent: number;
  } | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const startRef = useRef<number>(0);

  function loadLeaderboard() {
    apiRequest<{ entries: LeaderboardEntry[] }>(
      `/api/arena/leaderboard?lang=${lang}&level=${level}`,
    )
      .then((res) => setLeaderboard(res.entries))
      .catch(() => undefined);
  }

  useEffect(() => {
    loadLeaderboard();
  }, [lang, level]);

  async function startArena() {
    setResult(null);
    const res = await apiRequest<{ questions: ArenaQuestion[] }>(
      `/api/arena/questions?lang=${lang}&level=${level}`,
    );
    setQuestions(res.questions);
    setAnswers({});
    startRef.current = Date.now();
    setRunning(true);
  }

  async function finishArena() {
    const durationMs = Math.max(500, Date.now() - startRef.current);
    const res = await apiRequest<{
      score: number;
      correctCount: number;
      totalQuestions: number;
      accuracyPercent: number;
    }>('/api/arena/submit', {
      method: 'POST',
      body: JSON.stringify({
        languageCode: lang,
        levelCode: level,
        answers,
        durationMs,
      }),
    });
    setResult(res);
    setRunning(false);
    loadLeaderboard();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
          <Zap className="h-4 w-4" />
          Seviyeye Uygun Zamana Karşı Yarışma
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">Arena</h1>
      </div>

      <div className="tk-card p-4 flex flex-wrap items-center gap-3">
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value as LanguageTrackCode)}
          className="tk-input max-w-xs"
        >
          {LANGUAGE_TRACK_CODES.map((c) => (
            <option key={c} value={c}>
              {LANGUAGE_TRACKS[c].name[uiLocale]}
            </option>
          ))}
        </select>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value as CefrLevel)}
          className="tk-input max-w-[140px]"
        >
          {CEFR_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        {user ? (
          <button
            type="button"
            data-testid="arena-start-btn"
            onClick={() => void startArena()}
            className="tk-btn-crimson px-5 py-2.5 text-sm cursor-pointer"
          >
            Tur Başlat ({level})
          </button>
        ) : (
          <Link to="/giris" className="tk-btn-gold px-4 py-2 text-xs">
            Katılmak için Giriş Yap
          </Link>
        )}
      </div>

      {running && (
        <div className="tk-card p-6 space-y-4">
          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--tk-border)' }}>
              <div className="font-bold text-sm">
                {idx + 1}. {q.prompt}
              </div>
              <div className="flex flex-wrap gap-2">
                {q.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      answers[q.id] === opt
                        ? 'bg-[var(--tk-navy)] text-[#FFF0A6]'
                        : 'bg-[var(--tk-surface-alt)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            data-testid="arena-finish-btn"
            onClick={() => void finishArena()}
            className="tk-btn-crimson px-6 py-2.5 text-sm cursor-pointer"
          >
            Turu Bitir ve Puanı Kaydet
          </button>
        </div>
      )}

      {result && (
        <div
          data-testid="arena-result"
          className="rounded-2xl border p-5"
          style={{ borderColor: 'var(--tk-success)', background: 'var(--tk-success-soft)' }}
        >
          <div className="font-extrabold text-xl text-[var(--tk-success)]">
            Skorunuz: {result.score} puan · Doğruluk: %{result.accuracyPercent} (
            {result.correctCount}/{result.totalQuestions})
          </div>
        </div>
      )}

      <div className="tk-card p-6 space-y-3">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[var(--tk-gold)]" />
          <span>Gerçek Denemeler Skor Tablosu ({lang} · {level})</span>
        </h2>
        <p className="text-xs text-[var(--tk-muted)]">
          Yalnızca gerçek kullanıcı denemeleri listelenir; 18 yaş altı öğreniciler gizlilik gereği anonimleştirilir.
        </p>
        {leaderboard.length === 0 ? (
          <p className="text-sm text-[var(--tk-muted)]">Bu seviyede henüz tamamlanmış Arena turu yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-[var(--tk-muted)]" style={{ borderColor: 'var(--tk-border)' }}>
                  <th className="py-2 pr-4">#</th>
                  <th className="py-2 pr-4">Oyuncu</th>
                  <th className="py-2 pr-4">Puan</th>
                  <th className="py-2 pr-4">Doğruluk</th>
                  <th className="py-2">Süre</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((e) => (
                  <tr key={e.id} className="border-b" style={{ borderColor: 'var(--tk-border)' }}>
                    <td className="py-2 pr-4 font-mono-label font-bold">{e.rank}</td>
                    <td className="py-2 pr-4 font-semibold">{e.playerLabel}</td>
                    <td className="py-2 pr-4 font-mono-label font-bold text-[var(--tk-crimson)]">
                      {e.score}
                    </td>
                    <td className="py-2 pr-4">
                      {e.correctCount}/{e.totalQuestions}
                    </td>
                    <td className="py-2 font-mono-label text-xs">
                      {(e.durationMs / 1000).toFixed(1)}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

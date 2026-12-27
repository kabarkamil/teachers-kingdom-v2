import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import {
  CEFR_LEVELS,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type LocalizedText,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

interface QuizQuestion {
  id: string;
  languageCode: string;
  levelCode: string;
  skillTag: string;
  prompt: string;
  options: string[];
  unitTitle: LocalizedText;
}

export function QuizCenterPage() {
  const { uiLocale } = useApp();
  const [lang, setLang] = useState('');
  const [level, setLevel] = useState('');
  const [skill, setSkill] = useState('');
  const [mode, setMode] = useState<'STUDY' | 'EXAM'>('STUDY');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<
    Record<string, { isCorrect: boolean; expected: string; explanation: LocalizedText }>
  >({});
  const [summary, setSummary] = useState<{ correctCount: number; total: number; scorePercent: number } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (lang) p.set('lang', lang);
    if (level) p.set('level', level);
    if (skill) p.set('skill', skill);
    apiRequest<{ questions: QuizQuestion[] }>(`/api/quizzes?${p.toString()}`)
      .then((res) => {
        setQuestions(res.questions.slice(0, 12));
        setAnswers({});
        setChecked({});
        setSummary(null);
      })
      .catch(() => undefined);
  }, [lang, level, skill]);

  async function selectOption(qId: string, opt: string) {
    setAnswers((prev) => ({ ...prev, [qId]: opt }));
    if (mode === 'STUDY') {
      const res = await apiRequest<{
        results: Array<{ questionId: string; isCorrect: boolean; expected: string; explanation: LocalizedText }>;
      }>('/api/quizzes/check', {
        method: 'POST',
        body: JSON.stringify({ answers: { [qId]: opt } }),
      });
      const hit = res.results[0];
      if (hit) {
        setChecked((prev) => ({ ...prev, [qId]: hit }));
      }
    }
  }

  async function submitAll() {
    const payload: Record<string, string> = {};
    for (const q of questions) payload[q.id] = answers[q.id] ?? '';
    const res = await apiRequest<{
      correctCount: number;
      total: number;
      scorePercent: number;
      results: Array<{ questionId: string; isCorrect: boolean; expected: string; explanation: LocalizedText }>;
    }>('/api/quizzes/check', {
      method: 'POST',
      body: JSON.stringify({ answers: payload }),
    });
    const map: Record<string, { isCorrect: boolean; expected: string; explanation: LocalizedText }> = {};
    for (const r of res.results) map[r.questionId] = r;
    setChecked(map);
    setSummary({
      correctCount: res.correctCount,
      total: res.total,
      scorePercent: res.scorePercent,
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
            <ClipboardCheck className="h-4 w-4" />
            Konu · Dil · Seviye (A1–C2) · Beceri Filtreleri
          </span>
          <h1 className="mt-1 text-3xl font-extrabold">Quiz Merkezi</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('STUDY')}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
              mode === 'STUDY' ? 'bg-[var(--tk-navy)] text-[#FFF0A6]' : 'bg-[var(--tk-surface)]'
            }`}
          >
            Öğrenme Modu (Anında Açıklama)
          </button>
          <button
            type="button"
            onClick={() => setMode('EXAM')}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
              mode === 'EXAM' ? 'bg-[var(--tk-navy)] text-[#FFF0A6]' : 'bg-[var(--tk-surface)]'
            }`}
          >
            Sınav Modu (Toplu Teslim)
          </button>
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
        <select value={skill} onChange={(e) => setSkill(e.target.value)} className="tk-input">
          <option value="">Tüm Beceriler</option>
          <option value="GRAMMAR">Dilbilgisi</option>
          <option value="LISTENING">Dinleme</option>
          <option value="READING">Okuma</option>
        </select>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const res = checked[q.id];
          return (
            <div key={q.id} className="tk-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono-label text-[var(--tk-muted)]">
                <span>
                  {q.languageCode} · {q.levelCode} · {q.skillTag}
                </span>
                <span>#{idx + 1}</span>
              </div>
              <div className="font-bold text-base">{q.prompt}</div>
              <div className="flex flex-wrap gap-2">
                {q.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => void selectOption(q.id, opt)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                      answers[q.id] === opt
                        ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                        : 'bg-[var(--tk-surface-alt)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {res && (
                <div
                  className="rounded-lg p-3 text-xs"
                  style={{
                    background: res.isCorrect ? 'var(--tk-success-soft)' : 'var(--tk-danger-soft)',
                    color: res.isCorrect ? 'var(--tk-success)' : 'var(--tk-danger)',
                  }}
                >
                  <strong>{res.isCorrect ? '✓ Doğru!' : `✗ Doğru yanıt: ${res.expected}`}</strong>{' '}
                  — {res.explanation[uiLocale]}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {questions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            data-testid="quiz-submit-all"
            onClick={() => void submitAll()}
            className="tk-btn-crimson px-6 py-3 text-sm cursor-pointer"
          >
            Tümünü Değerlendir
          </button>
          {summary && (
            <div className="inline-flex items-center gap-2 font-mono-label text-sm font-bold text-[var(--tk-success)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>
                Sonuç: {summary.correctCount} / {summary.total} (%{summary.scorePercent})
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

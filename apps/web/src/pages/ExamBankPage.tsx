import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, FileCheck2, ShieldAlert } from 'lucide-react';
import type { LocalizedText } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

interface ExamItem {
  id: string;
  languageCode: string;
  levelCode: string;
  examType: string;
  title: LocalizedText;
  description: LocalizedText;
  timeLimitSeconds: number;
  passPercent: number;
  questionCount: number;
}

interface ActiveAttempt {
  attemptId: string;
  title: LocalizedText;
  expiresAt: string;
  disclaimer: string;
  questions: Array<{
    id: string;
    skillTag: string;
    levelWeight: string;
    promptText: string;
    options: string[];
  }>;
}

interface GradedExam {
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  estimatedLevelNote: string;
  disclaimer: string;
  skillBreakdown: Array<{ skill: string; correct: number; total: number; percent: number }>;
  review: Array<{
    questionId: string;
    promptText: string;
    submitted: string;
    expected: string;
    isCorrect: boolean;
    explanation: LocalizedText;
  }>;
}

export function ExamBankPage() {
  const { user, uiLocale } = useApp();
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [attempt, setAttempt] = useState<ActiveAttempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<GradedExam | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ exams: ExamItem[]; disclaimer: string }>('/api/exams')
      .then((res) => {
        setExams(res.exams);
        setDisclaimer(res.disclaimer);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!attempt) return;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000),
      );
      setSecondsLeft(diff);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [attempt]);

  async function startExam(examId: string) {
    setError(null);
    setResult(null);
    try {
      const res = await apiRequest<ActiveAttempt>(`/api/exams/${examId}/start`, {
        method: 'POST',
      });
      setAttempt(res);
      setAnswers({});
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sınav başlatılamadı.');
    }
  }

  async function submitExam() {
    if (!attempt) return;
    setError(null);
    try {
      const res = await apiRequest<GradedExam>(
        `/api/exams/attempts/${attempt.attemptId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers }),
        },
      );
      setResult(res);
      setAttempt(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sınav teslim edilemedi.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
          <FileCheck2 className="h-4 w-4" />
          Sunucu Cevap Anahtarlı &amp; Süreli Sınavlar
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">Sınav Bankası</h1>
      </div>

      {disclaimer && (
        <div
          className="flex items-start gap-2.5 rounded-xl border p-4 text-xs"
          style={{ borderColor: 'var(--tk-gold)', background: 'var(--tk-surface)' }}
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--tk-crimson)] mt-0.5" />
          <span>{disclaimer}</span>
        </div>
      )}

      {error && (
        <div
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
        >
          {error}
        </div>
      )}

      {!user && (
        <div className="tk-card p-6 text-sm space-y-3">
          <p>
            Süreli sınavları başlatmak ve beceri analizlerinizi kalıcı olarak saklamak için giriş yapmalısınız.
          </p>
          <Link to="/giris" className="tk-btn-crimson inline-block px-4 py-2 text-xs">
            Giriş Yap
          </Link>
        </div>
      )}

      {/* Active Timed Exam View */}
      {attempt && (
        <div className="tk-card p-6 space-y-5" data-testid="active-exam-view">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--tk-border)' }}>
            <h2 className="text-xl font-extrabold">{attempt.title[uiLocale]}</h2>
            <div className="font-mono-label inline-flex items-center gap-1.5 rounded-lg bg-[var(--tk-navy)] px-3 py-1.5 text-sm font-bold text-[#FFF0A6]">
              <Clock className="h-4 w-4" />
              <span>
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {attempt.questions.map((q, idx) => (
              <div key={q.id} className="rounded-xl border p-4 space-y-2.5" style={{ borderColor: 'var(--tk-border)' }}>
                <div className="flex justify-between text-xs font-mono-label text-[var(--tk-muted)]">
                  <span>
                    {q.skillTag} · {q.levelWeight}
                  </span>
                  <span>
                    Soru {idx + 1} / {attempt.questions.length}
                  </span>
                </div>
                <div className="font-bold text-sm">{q.promptText}</div>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      data-testid={`exam-q-${q.id}-opt-${opt}`}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        answers[q.id] === opt
                          ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                          : 'bg-[var(--tk-surface-alt)]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            data-testid="submit-exam-btn"
            onClick={() => void submitExam()}
            className="tk-btn-crimson px-6 py-3 text-sm cursor-pointer"
          >
            Sınavı Teslim Et (Sunucuda Puanla)
          </button>
        </div>
      )}

      {/* Graded Exam Result Report */}
      {result && (
        <div className="tk-card p-6 space-y-5" data-testid="exam-result-report">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono-label text-xs font-bold uppercase text-[var(--tk-success)]">
                Sunucu Değerlendirmesi Tamamlandı
              </span>
              <h2 className="text-2xl font-extrabold mt-1">
                Skor: %{result.scorePercent} ({result.correctCount} / {result.totalQuestions})
              </h2>
              <p className="text-sm text-[var(--tk-muted)] mt-1">{result.estimatedLevelNote}</p>
            </div>
          </div>

          {/* Skill Breakdown */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {result.skillBreakdown.map((sb) => (
              <div key={sb.skill} className="tk-card-alt p-4">
                <div className="font-mono-label text-xs font-bold text-[var(--tk-crimson)]">
                  {sb.skill}
                </div>
                <div className="text-xl font-extrabold mt-1">%{sb.percent}</div>
                <div className="text-xs text-[var(--tk-muted)]">
                  {sb.correct} / {sb.total} doğru
                </div>
              </div>
            ))}
          </div>

          {/* Post-Submission Answer Key Review */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-sm uppercase text-[var(--tk-muted)]">
              Teslim Sonrası Açılan Cevap Anahtarı ve Gerekçeler
            </h3>
            {result.review.map((r, i) => (
              <div
                key={r.questionId}
                className="rounded-xl border p-3.5 text-xs space-y-1"
                style={{
                  borderColor: r.isCorrect ? 'var(--tk-success)' : 'var(--tk-danger)',
                  background: r.isCorrect ? 'var(--tk-success-soft)' : 'var(--tk-danger-soft)',
                }}
              >
                <div className="font-bold">
                  {i + 1}. {r.promptText}
                </div>
                <div>
                  Yanıtınız: <strong>{r.submitted || '(Boş)'}</strong> · Doğru:{' '}
                  <strong>{r.expected}</strong>
                </div>
                <div>{r.explanation[uiLocale]}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Available Exams Grid */}
      {!attempt && (
        <div className="grid gap-4 md:grid-cols-2">
          {exams.map((ex) => (
            <div key={ex.id} className="tk-card p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between text-xs font-mono-label">
                  <span className="font-bold text-[var(--tk-crimson)]">
                    {ex.languageCode} · {ex.examType}
                  </span>
                  <span className="text-[var(--tk-muted)]">
                    {ex.questionCount} soru · {Math.round(ex.timeLimitSeconds / 60)} dk
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-extrabold">{ex.title[uiLocale]}</h2>
                <p className="mt-1 text-xs text-[var(--tk-muted)] leading-relaxed">
                  {ex.description[uiLocale]}
                </p>
              </div>
              <button
                type="button"
                disabled={!user}
                data-testid={`start-exam-${ex.id}`}
                onClick={() => void startExam(ex.id)}
                className="tk-btn-crimson py-2.5 text-xs cursor-pointer disabled:opacity-50"
              >
                Sınavı Başlat
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

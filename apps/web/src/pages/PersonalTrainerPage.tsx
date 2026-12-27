import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, ShieldAlert } from 'lucide-react';
import {
  CEFR_LEVELS,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type CefrLevel,
  type LanguageTrackCode,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

interface TrainerQuestion {
  turnIndex: number;
  prompt: string;
  options: string[];
  skillTag: string;
  sourceNote: string;
}

interface TrainerLogEntry {
  turnIndex: number;
  question: string;
  studentAnswer: string;
  isCorrect: boolean;
  feedbackReason: string;
  recommendationSentToTeacher: boolean;
}

export function PersonalTrainerPage() {
  const { user, uiLocale, activeLanguage, activeLevel } = useApp();
  const [lang, setLang] = useState<LanguageTrackCode>(activeLanguage);
  const [level, setLevel] = useState<CefrLevel>(activeLevel);
  const [goal, setGoal] = useState('');

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [engineMode, setEngineMode] = useState('');
  const [currentQ, setCurrentQ] = useState<TrainerQuestion | null>(null);
  const [answerInput, setAnswerInput] = useState('');
  const [history, setHistory] = useState<TrainerLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function startSession(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{
        sessionId: string;
        engineMode: string;
        currentQuestion: TrainerQuestion;
      }>('/api/trainer/sessions', {
        method: 'POST',
        body: JSON.stringify({ languageCode: lang, levelCode: level, goalText: goal }),
      });
      setSessionId(res.sessionId);
      setEngineMode(res.engineMode);
      setCurrentQ(res.currentQuestion);
      setHistory([]);
      setAnswerInput('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Oturum başlatılamadı.');
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer(answerValue: string) {
    if (!sessionId || !currentQ || !answerValue.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{
        evaluatedTurn: {
          turnIndex: number;
          isCorrect: boolean;
          studentAnswer: string;
          feedbackReason: string;
          recommendationSentToTeacher: boolean;
        };
        nextQuestion: TrainerQuestion;
      }>(`/api/trainer/sessions/${sessionId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ answer: answerValue }),
      });
      setHistory((prev) => [
        ...prev,
        {
          turnIndex: res.evaluatedTurn.turnIndex,
          question: currentQ.prompt,
          studentAnswer: res.evaluatedTurn.studentAnswer,
          isCorrect: res.evaluatedTurn.isCorrect,
          feedbackReason: res.evaluatedTurn.feedbackReason,
          recommendationSentToTeacher: res.evaluatedTurn.recommendationSentToTeacher,
        },
      ]);
      setCurrentQ(res.nextQuestion);
      setAnswerInput('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Yanıt gönderilemedi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
          <Bot className="h-4 w-4" />
          Tek Soru · Cevap Bekleme · Gerekçeli Geri Bildirim · Öğretmen Kontrolü
        </span>
        <h1 className="mt-1 text-3xl font-extrabold">Persönlicher Trainer</h1>
        <p className="mt-1 text-sm text-[var(--tk-muted)]">
          Seviyenize, gerçek hata geçmişinize ve hedefinize göre her seferinde yalnızca <strong>tek bir soru</strong> sorar; yanıtınızı bekler ve gerekçeli geri bildirim sunar. Oluşturulan çalışma önerileri öğretmenin denetimine ve onayına açıktır.
        </p>
      </div>

      <div
        className="flex items-start gap-2.5 rounded-xl border p-3.5 text-xs"
        style={{ borderColor: 'var(--tk-gold)', background: 'var(--tk-surface)' }}
      >
        <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--tk-crimson)] mt-0.5" />
        <span>
          Kişisel eğitmen varsayılan olarak 0 API maliyetli pedagojik kural motoruyla çalışır; değerlendirmeler eğitim amaçlıdır ve resmî CEFR sertifikası değildir.
        </span>
      </div>

      {!user ? (
        <div className="tk-card p-6 text-sm space-y-3">
          <p>Hata geçmişinize göre kişiselleştirilmiş oturum başlatmak için giriş yapın.</p>
          <Link to="/giris" className="tk-btn-crimson inline-block px-4 py-2 text-xs">
            Giriş Yap
          </Link>
        </div>
      ) : !sessionId ? (
        <form onSubmit={startSession} className="tk-card p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="trn-lang" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                Dil Kolu
              </label>
              <select
                id="trn-lang"
                value={lang}
                onChange={(e) => setLang(e.target.value as LanguageTrackCode)}
                className="tk-input"
              >
                {LANGUAGE_TRACK_CODES.map((c) => (
                  <option key={c} value={c}>
                    {LANGUAGE_TRACKS[c].name[uiLocale]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="trn-lvl" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
                Seviye (A1–C2)
              </label>
              <select
                id="trn-lvl"
                value={level}
                onChange={(e) => setLevel(e.target.value as CefrLevel)}
                className="tk-input"
              >
                {CEFR_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="trn-goal" className="block text-xs font-bold uppercase text-[var(--tk-muted)] mb-1">
              Odak Hedefiniz (İsteğe Bağlı)
            </label>
            <input
              id="trn-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Örn: Artikel hatalarımı azaltmak veya iş toplantısı cümleleri"
              className="tk-input"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            data-testid="trainer-start-btn"
            className="tk-btn-crimson px-6 py-3 text-sm cursor-pointer"
          >
            Kişisel Çalışma Oturumunu Başlat
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono-label text-[var(--tk-muted)]">
            <span>
              Motor: {engineMode} · {lang} · {level}
            </span>
            <button
              type="button"
              onClick={() => setSessionId(null)}
              className="underline cursor-pointer"
            >
              Yeni Oturum
            </button>
          </div>

          {/* Previous evaluated turns */}
          {history.map((h) => (
            <div
              key={h.turnIndex}
              data-testid={`trainer-feedback-${h.turnIndex}`}
              className="rounded-xl border p-4 space-y-1.5 text-sm"
              style={{
                borderColor: h.isCorrect ? 'var(--tk-success)' : 'var(--tk-danger)',
                background: h.isCorrect ? 'var(--tk-success-soft)' : 'var(--tk-danger-soft)',
              }}
            >
              <div className="text-xs font-mono-label opacity-80">Tur #{h.turnIndex}: {h.question}</div>
              <div>
                Yanıtınız: <strong>{h.studentAnswer}</strong>
              </div>
              <div className="font-medium">{h.feedbackReason}</div>
              {h.recommendationSentToTeacher && (
                <div className="font-mono-label text-[11px] font-bold">
                  → Öğretmen inceleme kuyruğuna kişiselleştirilmiş tekrar önerisi iletildi.
                </div>
              )}
            </div>
          ))}

          {/* Current SINGLE question awaiting answer */}
          {currentQ && (
            <div className="tk-card p-6 space-y-4" data-testid="trainer-current-question">
              <div className="flex items-center justify-between text-xs font-mono-label text-[var(--tk-crimson)] font-bold">
                <span>
                  TUR #{currentQ.turnIndex} · {currentQ.skillTag}
                </span>
                <span>{currentQ.sourceNote}</span>
              </div>
              <div className="text-lg font-extrabold">{currentQ.prompt}</div>

              {currentQ.options.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {currentQ.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={busy}
                      onClick={() => void submitAnswer(opt)}
                      className="rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer bg-[var(--tk-surface-alt)] hover:bg-[var(--tk-navy)] hover:text-[#FFF0A6]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitAnswer(answerInput);
                }}
                className="flex gap-2"
              >
                <input
                  data-testid="trainer-answer-input"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Yanıtınızı yazıp gönderin…"
                  className="tk-input"
                />
                <button
                  type="submit"
                  disabled={busy}
                  data-testid="trainer-send-btn"
                  className="tk-btn-crimson inline-flex items-center gap-1.5 px-5 text-sm cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Gönder</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="text-sm font-semibold text-[var(--tk-danger)]">{error}</div>
      )}
    </div>
  );
}

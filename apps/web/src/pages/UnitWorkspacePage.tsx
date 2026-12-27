import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileText,
  Headphones,
  Lock,
  MessageCircle,
  Mic,
  PenTool,
  Repeat,
  Square,
  Star,
  Volume2,
} from 'lucide-react';
import type { LocalizedText } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

interface VocabItem {
  id: string;
  term: string;
  article: string | null;
  plural: string | null;
  phoneticIpa: string | null;
  translation: LocalizedText;
  exampleSentence: string;
  exampleTranslation: LocalizedText;
  topicTag: string;
  isFavorite: boolean;
  srs: { intervalDays: number; repetitions: number; easeFactor: number; nextReviewAt: string } | null;
}

interface ActivityData {
  id: string;
  moduleType: string;
  title: LocalizedText;
  instructions: LocalizedText;
  payload: Record<string, unknown>;
  audioAssetUrl: string | null;
  transcriptLocked: boolean;
  transcript: string | null;
  completed: boolean;
  bestScore: number | null;
  questions: Array<{
    id: string;
    prompt: { text: string };
    options: string[];
    skillTag: string;
  }>;
}

interface UnitPayload {
  id: string;
  slug: string;
  languageCode: string;
  languageName: LocalizedText;
  levelCode: string;
  title: LocalizedText;
  theme: LocalizedText;
  canDoFocus: LocalizedText;
  lessons: Array<{
    id: string;
    title: LocalizedText;
    objective: LocalizedText;
    grammarNote: {
      title: LocalizedText;
      explanation: LocalizedText;
      examples: Array<{ target: string; translation: string }>;
      commonMistakes: Array<{ wrong: string; right: string; why: LocalizedText }>;
    } | null;
    activities: ActivityData[];
  }>;
  vocabulary: VocabItem[];
}

const SPECIAL_CHARS = ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü', 'ç', 'ğ', 'ı', 'İ', 'ş'];

export function UnitWorkspacePage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, consents, uiLocale, updateConsent } = useApp();

  const [unit, setUnit] = useState<UnitPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('VOCABULARY');

  // Flashcard state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [srsMsg, setSrsMsg] = useState<string | null>(null);

  // Objective quiz answers (Grammar, Listening, Reading)
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [gradedByAct, setGradedByAct] = useState<
    Record<
      string,
      {
        correctCount: number;
        maxScore: number;
        scorePercent: number;
        transcript: string | null;
        results: Array<{
          questionId: string;
          isCorrect: boolean;
          expected: string;
          explanation: LocalizedText;
        }>;
      }
    >
  >({});

  // Writing state
  const [writingText, setWritingText] = useState('');
  const [writingFeedback, setWritingFeedback] = useState<{
    overallScore: number;
    wordCount: number;
    minWords: number;
    skills: { taskCompletion: number; targetStructures: number; sentenceStructure: number };
    suggestions: string[];
  } | null>(null);

  // Speaking / MediaRecorder state
  const [recording, setRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [speakingNote, setSpeakingNote] = useState('');
  const [speakingStatus, setSpeakingStatus] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);

  // Mediation state
  const [mediationText, setMediationText] = useState('');
  const [mediationResult, setMediationResult] = useState<{
    covered: number;
    totalKeyPoints: number;
    scorePercent: number;
    checklist: Array<{ keyPoint: string; covered: boolean }>;
  } | null>(null);

  const [actionErr, setActionErr] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    apiRequest<{ unit: UnitPayload }>(`/api/units/${slug}`)
      .then((res) => {
        setUnit(res.unit);
        setCardIdx(0);
        setFlipped(false);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  function speakText(text: string, langTag: string) {
    if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = langTag;
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    }
  }

  async function handleSrsRate(vocabId: string, quality: number) {
    setActionErr(null);
    if (!user) {
      setSrsMsg('Aralıklı tekrar kaydı için giriş yapmanız önerilir.');
      return;
    }
    try {
      const res = await apiRequest<{ srs: { intervalDays: number; nextReviewAt: string } }>(
        `/api/vocabulary/${vocabId}/review`,
        { method: 'POST', body: JSON.stringify({ quality }) },
      );
      setSrsMsg(`SM-2 kaydedildi · Sonraki tekrar: ${res.srs.intervalDays} gün sonra.`);
      setUnit((prev) =>
        prev
          ? {
              ...prev,
              vocabulary: prev.vocabulary.map((v) =>
                v.id === vocabId
                  ? {
                      ...v,
                      srs: {
                        intervalDays: res.srs.intervalDays,
                        nextReviewAt: res.srs.nextReviewAt,
                        repetitions: (v.srs?.repetitions ?? 0) + 1,
                        easeFactor: v.srs?.easeFactor ?? 2.5,
                      },
                    }
                  : v,
              ),
            }
          : prev,
      );
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Kaydedilemedi.');
    }
  }

  async function handleToggleVocabFav(v: VocabItem) {
    if (!user) {
      setActionErr('Favori eklemek için giriş yapın.');
      return;
    }
    const res = await apiRequest<{ isFavorite: boolean }>('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({
        entityType: 'VOCAB',
        entityId: v.id,
        labelSnapshot: `${v.article ? `${v.article} ` : ''}${v.term}`,
      }),
    });
    setUnit((prev) =>
      prev
        ? {
            ...prev,
            vocabulary: prev.vocabulary.map((item) =>
              item.id === v.id ? { ...item, isFavorite: res.isFavorite } : item,
            ),
          }
        : prev,
    );
  }

  async function handleSubmitObjective(act: ActivityData) {
    setActionErr(null);
    const actAnswers: Record<string, string> = {};
    for (const q of act.questions) {
      actAnswers[q.id] = answers[q.id] ?? '';
    }
    try {
      const res = await apiRequest<{
        correctCount: number;
        maxScore: number;
        scorePercent: number;
        transcript: string | null;
        results: Array<{
          questionId: string;
          isCorrect: boolean;
          expected: string;
          explanation: LocalizedText;
        }>;
      }>(`/api/activities/${act.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ answers: actAnswers }),
      });

      setGradedByAct((prev) => ({ ...prev, [act.id]: res }));
      if (act.moduleType === 'LISTENING' && res.transcript) {
        setUnit((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            lessons: prev.lessons.map((les) => ({
              ...les,
              activities: les.activities.map((a) =>
                a.id === act.id
                  ? { ...a, transcriptLocked: false, transcript: res.transcript, completed: true }
                  : a,
              ),
            })),
          };
        });
      }
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Teslim edilemedi.');
    }
  }

  async function handleWritingSubmit(activityId: string) {
    setActionErr(null);
    if (!user) {
      setActionErr('Yazma değerlendirmesini kaydetmek için giriş yapın.');
      return;
    }
    try {
      const res = await apiRequest<{
        feedback: {
          overallScore: number;
          wordCount: number;
          minWords: number;
          skills: { taskCompletion: number; targetStructures: number; sentenceStructure: number };
          suggestions: string[];
        };
      }>('/api/writing/submit', {
        method: 'POST',
        body: JSON.stringify({ activityId, contentText: writingText }),
      });
      setWritingFeedback(res.feedback);
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Yazı gönderilemedi.');
    }
  }

  async function startRecording() {
    setActionErr(null);
    if (!consents.MICROPHONE_RECORDING) {
      setActionErr('Önce ayrı mikrofon kaydı izni vermeniz gerekir.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setRecordedAudioUrl(URL.createObjectURL(blob));
        setRecordSeconds(Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000)));
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recordStartRef.current = Date.now();
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setActionErr('Tarayıcı mikrofon cihazına erişemedi. Mikrofon olmadan rehberli pratikle devam edebilirsiniz.');
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  }

  async function handleSpeakingSubmit(activityId: string, usedMic: boolean) {
    setActionErr(null);
    setSpeakingStatus(null);
    if (!user) {
      setActionErr('Konuşma pratiğini kaydetmek için giriş yapın.');
      return;
    }
    try {
      const res = await apiRequest<{ mode: string }>('/api/speaking/submit', {
        method: 'POST',
        body: JSON.stringify({
          activityId,
          usedMicrophone: usedMic,
          durationSeconds: usedMic ? Math.max(1, recordSeconds) : 0,
          selfNote: speakingNote,
        }),
      });
      setSpeakingStatus(
        res.mode === 'AUDIO_RECORDED'
          ? 'Sesli konuşma pratiğiniz izin doğrulaması ile kaydedildi.'
          : 'Mikrofonsuz rehberli konuşma pratiğiniz kaydedildi.',
      );
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Konuşma kaydedilemedi.');
    }
  }

  async function handleMediationSubmit(activityId: string) {
    setActionErr(null);
    if (!user) {
      setActionErr('Arabuluculuk yanıtını kaydetmek için giriş yapın.');
      return;
    }
    try {
      const res = await apiRequest<{
        covered: number;
        totalKeyPoints: number;
        scorePercent: number;
        checklist: Array<{ keyPoint: string; covered: boolean }>;
      }>('/api/mediation/submit', {
        method: 'POST',
        body: JSON.stringify({ activityId, responseText: mediationText }),
      });
      setMediationResult(res);
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Gönderilemedi.');
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm">Ünite yükleniyor…</div>;
  }
  if (error || !unit) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-4">
        <p className="text-[var(--tk-danger)] font-semibold">{error ?? 'Ünite bulunamadı.'}</p>
        <Link to="/" className="tk-btn-crimson inline-block px-4 py-2 text-sm">
          Ana Sayfaya Dön
        </Link>
      </div>
    );
  }

  const lesson = unit.lessons[0];
  const activities = lesson?.activities ?? [];
  const activeAct = activities.find((a) => a.moduleType === activeTab);
  const currentVocab = unit.vocabulary[cardIdx];
  const langSpeechTag =
    unit.languageCode === 'de-for-tr'
      ? 'de-DE'
      : unit.languageCode === 'en-for-tr'
        ? 'en-GB'
        : 'tr-TR';

  const moduleTabs = [
    { key: 'VOCABULARY', label: 'Kelime (SM-2)', icon: Repeat },
    { key: 'GRAMMAR', label: 'Dilbilgisi', icon: BookOpen },
    { key: 'LISTENING', label: 'Dinleme', icon: Headphones },
    { key: 'READING', label: 'Okuma', icon: FileText },
    { key: 'WRITING', label: 'Yazma', icon: PenTool },
    { key: 'SPEAKING', label: 'Konuşma', icon: Mic },
    { key: 'MEDIATION', label: 'Etkileşim & Arabuluculuk', icon: MessageCircle },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--tk-muted)] hover:text-[var(--tk-ink)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>18 Öğrenme Yoluna Dön</span>
        </Link>
        <span className="font-mono-label rounded-lg bg-[var(--tk-navy)] px-3 py-1 text-xs font-bold text-[#FFF0A6]">
          {unit.languageName[uiLocale]} · {unit.levelCode}
        </span>
      </div>

      <div className="tk-card p-6">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{unit.title[uiLocale]}</h1>
        <p className="mt-1 text-sm text-[var(--tk-muted)]">{lesson?.objective[uiLocale] ?? unit.theme[uiLocale]}</p>

        {/* 7 Module Tabs */}
        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Unit modules">
          {moduleTabs.map((tab) => {
            const Icon = tab.icon;
            const actMatch = activities.find((a) => a.moduleType === tab.key);
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`module-tab-${tab.key}`}
                onClick={() => {
                  setActiveTab(tab.key);
                  setActionErr(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  selected
                    ? 'bg-[var(--tk-crimson)] text-white border-[var(--tk-crimson)]'
                    : 'bg-[var(--tk-surface-alt)] text-[var(--tk-ink)] hover:border-[var(--tk-muted)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {actMatch?.completed && <CheckCircle2 className="h-3.5 w-3.5 text-[#4CC38A]" />}
              </button>
            );
          })}
        </div>
      </div>

      {actionErr && (
        <div
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
        >
          {actionErr}
        </div>
      )}

      {/* 1. VOCABULARY + SM-2 */}
      {activeTab === 'VOCABULARY' && currentVocab && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 tk-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-xs font-bold text-[var(--tk-muted)]">
                KART {cardIdx + 1} / {unit.vocabulary.length} · #{currentVocab.topicTag}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `${currentVocab.article && currentVocab.article !== '—' && currentVocab.article !== 'verb' && currentVocab.article !== 'adj' ? `${currentVocab.article} ` : ''}${currentVocab.term}. ${currentVocab.exampleSentence}`,
                      langSpeechTag,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Dinle</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleVocabFav(currentVocab)}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${currentVocab.isFavorite ? 'fill-[#E5A910] text-[#E5A910]' : ''}`}
                  />
                  <span>{currentVocab.isFavorite ? 'Favoride' : 'Favori'}</span>
                </button>
              </div>
            </div>

            <div
              onClick={() => setFlipped((f) => !f)}
              data-testid="vocab-flashcard"
              className="rounded-2xl border p-8 text-center cursor-pointer transition hover:border-[var(--tk-crimson)]"
              style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
            >
              {currentVocab.article && currentVocab.article !== '—' && (
                <span className="font-mono-label inline-block rounded-md bg-[var(--tk-navy)] px-2.5 py-0.5 text-xs font-bold text-[#FFF0A6]">
                  {currentVocab.article}
                </span>
              )}
              <div className="mt-2 text-3xl font-extrabold">{currentVocab.term}</div>
              {currentVocab.phoneticIpa && (
                <div className="font-mono-label mt-1 text-xs text-[var(--tk-muted)]">
                  {currentVocab.phoneticIpa}
                </div>
              )}
              {currentVocab.plural && currentVocab.plural !== '—' && (
                <div className="mt-1 text-xs text-[var(--tk-muted)]">
                  Çoğul: <strong>{currentVocab.plural}</strong>
                </div>
              )}

              {flipped ? (
                <div className="mt-5 pt-5 border-t space-y-2" style={{ borderColor: 'var(--tk-border)' }}>
                  <div className="text-lg font-bold text-[var(--tk-crimson)]">
                    {currentVocab.translation[uiLocale]}
                  </div>
                  <p className="text-sm italic">“{currentVocab.exampleSentence}”</p>
                  <p className="text-xs text-[var(--tk-muted)]">
                    {currentVocab.exampleTranslation[uiLocale]}
                  </p>
                </div>
              ) : (
                <p className="mt-5 text-xs font-semibold text-[var(--tk-muted)]">
                  Anlam ve örnek cümle için karta tıklayın
                </p>
              )}
            </div>

            {/* SM-2 Spaced Repetition Buttons */}
            <div className="space-y-2">
              <div className="font-mono-label text-[11px] font-bold uppercase text-[var(--tk-muted)]">
                Aralıklı Tekrar (SM-2) — Ne kadar kolay hatırladın?
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { q: 1, label: 'Tekrar (1g)' },
                  { q: 3, label: 'Zor' },
                  { q: 4, label: 'İyi' },
                  { q: 5, label: 'Kolay' },
                ].map((opt) => (
                  <button
                    key={opt.q}
                    type="button"
                    data-testid={`srs-btn-${opt.q}`}
                    onClick={() => void handleSrsRate(currentVocab.id, opt.q)}
                    className="rounded-xl border py-2 text-xs font-bold cursor-pointer hover:bg-[var(--tk-navy)] hover:text-[#FFF0A6]"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {srsMsg && (
                <p data-testid="srs-feedback" className="text-xs font-semibold text-[var(--tk-success)]">
                  {srsMsg}
                </p>
              )}
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                disabled={cardIdx === 0}
                onClick={() => {
                  setCardIdx((i) => Math.max(0, i - 1));
                  setFlipped(false);
                }}
                className="rounded-xl border px-4 py-2 text-xs font-bold disabled:opacity-40 cursor-pointer"
                style={{ borderColor: 'var(--tk-border)' }}
              >
                ← Önceki
              </button>
              <button
                type="button"
                disabled={cardIdx === unit.vocabulary.length - 1}
                onClick={() => {
                  setCardIdx((i) => Math.min(unit.vocabulary.length - 1, i + 1));
                  setFlipped(false);
                }}
                className="tk-btn-crimson px-4 py-2 text-xs disabled:opacity-40 cursor-pointer"
              >
                Sonraki →
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 tk-card p-5 space-y-2.5">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--tk-muted)]">
              Ünite Sözlüğü ({unit.vocabulary.length})
            </h2>
            {unit.vocabulary.map((v, i) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setCardIdx(i);
                  setFlipped(true);
                }}
                className={`w-full text-left rounded-xl border p-3 text-sm cursor-pointer ${
                  i === cardIdx ? 'border-[var(--tk-crimson)] bg-[var(--tk-surface-alt)]' : ''
                }`}
                style={i !== cardIdx ? { borderColor: 'var(--tk-border)' } : undefined}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">
                    {v.article && v.article !== '—' ? `${v.article} ` : ''}
                    {v.term}
                  </span>
                  <span className="text-xs text-[var(--tk-muted)]">{v.translation[uiLocale]}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. GRAMMAR / 3. LISTENING / 4. READING */}
      {(activeTab === 'GRAMMAR' || activeTab === 'LISTENING' || activeTab === 'READING') &&
        activeAct && (
          <div className="tk-card p-6 space-y-6">
            <div>
              <h2 className="text-xl font-extrabold">{activeAct.title[uiLocale]}</h2>
              <p className="mt-1 text-sm text-[var(--tk-muted)]">
                {activeAct.instructions[uiLocale]}
              </p>
            </div>

            {/* Grammar Lesson Explanation */}
            {activeTab === 'GRAMMAR' && lesson?.grammarNote && (
              <div className="space-y-4">
                <div className="tk-card-alt p-4 text-sm leading-relaxed">
                  {lesson.grammarNote.explanation[uiLocale]}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--tk-border)' }}>
                    <div className="font-mono-label text-xs font-bold uppercase text-[var(--tk-success)]">
                      Örnek Cümleler
                    </div>
                    {lesson.grammarNote.examples.map((ex, idx) => (
                      <div key={idx} className="text-sm">
                        <div className="font-bold">{ex.target}</div>
                        <div className="text-xs text-[var(--tk-muted)]">{ex.translation}</div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--tk-border)' }}>
                    <div className="font-mono-label text-xs font-bold uppercase text-[var(--tk-danger)]">
                      Sık Yapılan Hatalar
                    </div>
                    {lesson.grammarNote.commonMistakes.map((m, idx) => (
                      <div key={idx} className="text-sm space-y-0.5">
                        <div className="line-through text-xs text-[var(--tk-danger)]">{m.wrong}</div>
                        <div className="font-bold text-[var(--tk-success)]">✓ {m.right}</div>
                        <div className="text-xs text-[var(--tk-muted)]">{m.why[uiLocale]}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Listening Player + Locked Transcript */}
            {activeTab === 'LISTENING' && (
              <div className="space-y-4">
                <div className="tk-card-alt p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono-label text-xs font-bold uppercase">
                      Özgün Dinleme Sesi
                    </span>
                    <span className="font-mono-label text-[11px] text-[var(--tk-muted)]">
                      WAV + Sesli Anlatım
                    </span>
                  </div>
                  {activeAct.audioAssetUrl && (
                    <audio controls src={activeAct.audioAssetUrl} className="w-full" />
                  )}
                </div>

                {activeAct.transcriptLocked ? (
                  <div
                    data-testid="transcript-locked"
                    className="flex items-center gap-3 rounded-xl border border-dashed p-4 text-sm text-[var(--tk-muted)]"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    <Lock className="h-5 w-5 shrink-0 text-[var(--tk-crimson)]" />
                    <span>
                      <strong>Transkript Kilitli:</strong> Dinleme metni yalnızca aşağıdaki soruları teslim ettikten sonra sunucu tarafından açılır.
                    </span>
                  </div>
                ) : (
                  <div
                    data-testid="transcript-unlocked"
                    className="rounded-xl border p-4 space-y-1"
                    style={{
                      borderColor: 'var(--tk-success)',
                      background: 'var(--tk-success-soft)',
                    }}
                  >
                    <div className="font-mono-label text-xs font-bold uppercase text-[var(--tk-success)]">
                      ✓ Teslim Sonrası Transkript Açıldı
                    </div>
                    <p className="text-sm leading-relaxed">{activeAct.transcript}</p>
                    <button
                      type="button"
                      onClick={() => speakText(activeAct.transcript ?? '', langSpeechTag)}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[var(--tk-navy)] px-3 py-1 text-xs font-bold text-[#FFF0A6] cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Metni Sesli Oku</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Reading Passage */}
            {activeTab === 'READING' && (
              <div className="tk-card-alt p-5 text-base leading-relaxed font-medium">
                {String(activeAct.payload.passage ?? '')}
              </div>
            )}

            {/* Questions */}
            <div className="space-y-4">
              {activeAct.questions.map((q, idx) => {
                const graded = gradedByAct[activeAct.id]?.results.find(
                  (r) => r.questionId === q.id,
                );
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border p-4 space-y-2.5"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    <div className="font-bold text-sm">
                      {idx + 1}. {q.prompt.text}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {q.options.map((opt) => {
                        const selected = answers[q.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            data-testid={`q-${q.id}-opt-${opt}`}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`rounded-lg border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                              selected
                                ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                                : 'bg-[var(--tk-surface-alt)] hover:border-[var(--tk-muted)]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {graded && (
                      <div
                        className="rounded-lg p-2.5 text-xs"
                        style={{
                          background: graded.isCorrect
                            ? 'var(--tk-success-soft)'
                            : 'var(--tk-danger-soft)',
                          color: graded.isCorrect ? 'var(--tk-success)' : 'var(--tk-danger)',
                        }}
                      >
                        <strong>
                          {graded.isCorrect
                            ? '✓ Doğru!'
                            : `✗ Yanlış (Doğru yanıt: ${graded.expected})`}
                        </strong>{' '}
                        — {graded.explanation[uiLocale]}
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                data-testid={`submit-activity-${activeAct.moduleType}`}
                onClick={() => void handleSubmitObjective(activeAct)}
                className="tk-btn-crimson px-6 py-2.5 text-sm cursor-pointer"
              >
                Yanıtları Teslim Et ve Kontrol Et
              </button>

              {gradedByAct[activeAct.id] && (
                <div className="font-mono-label text-sm font-bold text-[var(--tk-success)]">
                  Skor: {gradedByAct[activeAct.id]!.correctCount} /{' '}
                  {gradedByAct[activeAct.id]!.maxScore} (%{gradedByAct[activeAct.id]!.scorePercent})
                </div>
              )}
            </div>
          </div>
        )}

      {/* 5. WRITING EDITOR */}
      {activeTab === 'WRITING' && activeAct && (
        <div className="tk-card p-6 space-y-4">
          <h2 className="text-xl font-extrabold">{activeAct.title[uiLocale]}</h2>
          <p className="text-sm text-[var(--tk-muted)]">{activeAct.instructions[uiLocale]}</p>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-[var(--tk-muted)] mr-1">Özel Karakterler:</span>
            {SPECIAL_CHARS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setWritingText((prev) => prev + ch)}
                className="font-mono-label rounded-md border px-2 py-1 text-xs font-bold cursor-pointer hover:bg-[var(--tk-surface-alt)]"
                style={{ borderColor: 'var(--tk-border)' }}
              >
                {ch}
              </button>
            ))}
          </div>

          <textarea
            rows={6}
            data-testid="writing-editor"
            value={writingText}
            onChange={(e) => setWritingText(e.target.value)}
            placeholder="Yanıtınızı buraya yazın…"
            className="tk-input"
          />

          <div className="flex items-center justify-between text-xs text-[var(--tk-muted)]">
            <span>
              Kelime sayısı:{' '}
              <strong>{writingText.trim() ? writingText.trim().split(/\s+/).length : 0}</strong> /{' '}
              Hedef: {String(activeAct.payload.minWords ?? 20)}+
            </span>
            <button
              type="button"
              data-testid="submit-writing"
              onClick={() => void handleWritingSubmit(activeAct.id)}
              className="tk-btn-crimson px-5 py-2 text-xs cursor-pointer"
            >
              Gönder ve Beceri Geri Bildirimi Al
            </button>
          </div>

          {writingFeedback && (
            <div
              data-testid="writing-feedback"
              className="rounded-xl border p-4 space-y-2 text-sm"
              style={{ borderColor: 'var(--tk-success)', background: 'var(--tk-success-soft)' }}
            >
              <div className="font-bold">
                Genel Ön Değerlendirme: %{writingFeedback.overallScore} (Görev: %
                {writingFeedback.skills.taskCompletion} · Hedef Yapılar: %
                {writingFeedback.skills.targetStructures} · Cümle Yapısı: %
                {writingFeedback.skills.sentenceStructure})
              </div>
              <ul className="list-disc pl-5 text-xs space-y-1">
                {writingFeedback.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 6. SPEAKING + EXPLICIT MICROPHONE CONSENT */}
      {activeTab === 'SPEAKING' && activeAct && (
        <div className="tk-card p-6 space-y-5">
          <h2 className="text-xl font-extrabold">{activeAct.title[uiLocale]}</h2>
          <p className="text-sm text-[var(--tk-muted)]">{activeAct.instructions[uiLocale]}</p>

          {/* Roleplay Script */}
          <div className="space-y-2">
            {(
              (activeAct.payload.modelLines as Array<{
                speaker: string;
                text: string;
                ipaHint?: string;
              }>) ?? []
            ).map((line, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 rounded-xl border p-3.5"
                style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
              >
                <div>
                  <span className="font-mono-label text-[11px] font-bold uppercase text-[var(--tk-crimson)]">
                    {line.speaker}
                  </span>
                  <div className="font-semibold text-sm mt-0.5">{line.text}</div>
                  {line.ipaHint && (
                    <div className="font-mono-label text-[11px] text-[var(--tk-muted)]">
                      {line.ipaHint}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => speakText(line.text, langSpeechTag)}
                  className="shrink-0 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Separate Microphone Consent Gate */}
          <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--tk-border)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm">Mikrofon / Ses Kaydı (Ayrı İzin Gerekli)</div>
              {user && !consents.MICROPHONE_RECORDING && (
                <button
                  type="button"
                  data-testid="grant-mic-inline"
                  onClick={() => void updateConsent('MICROPHONE_RECORDING', true)}
                  className="tk-btn-gold px-3 py-1.5 text-xs cursor-pointer"
                >
                  Mikrofon İzni Ver
                </button>
              )}
            </div>
            {consents.MICROPHONE_RECORDING ? (
              <div className="flex flex-wrap items-center gap-3">
                {!recording ? (
                  <button
                    type="button"
                    onClick={() => void startRecording()}
                    className="tk-btn-crimson inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>Kaydı Başlat</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Kaydı Durdur</span>
                  </button>
                )}
                {recordedAudioUrl && <audio controls src={recordedAudioUrl} className="h-9" />}
              </div>
            ) : (
              <p className="text-xs text-[var(--tk-muted)]">
                Mikrofon izni kapalıdır. İzin vermeden de aşağıdaki rehberli pratik notuyla konuşma görevinizi tamamlayabilirsiniz.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="speaking-note" className="block text-xs font-bold uppercase text-[var(--tk-muted)]">
              Öz Değerlendirme / Telaffuz Notu
            </label>
            <input
              id="speaking-note"
              value={speakingNote}
              onChange={(e) => setSpeakingNote(e.target.value)}
              placeholder="Hangi cümlede rahat hissettin, hangisini tekrar edeceksin?"
              className="tk-input"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleSpeakingSubmit(activeAct.id, false)}
                className="rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer"
                style={{ borderColor: 'var(--tk-border)' }}
              >
                Rehberli Pratiği Kaydet (Mikrofonsuz)
              </button>
              {consents.MICROPHONE_RECORDING && (
                <button
                  type="button"
                  onClick={() => void handleSpeakingSubmit(activeAct.id, true)}
                  className="tk-btn-crimson px-4 py-2 text-xs cursor-pointer"
                >
                  Sesli Pratiği Kaydet
                </button>
              )}
            </div>
            {speakingStatus && (
              <p className="text-xs font-semibold text-[var(--tk-success)]">{speakingStatus}</p>
            )}
          </div>
        </div>
      )}

      {/* 7. INTERACTION & MEDIATION */}
      {activeTab === 'MEDIATION' && activeAct && (
        <div className="tk-card p-6 space-y-4">
          <h2 className="text-xl font-extrabold">{activeAct.title[uiLocale]}</h2>
          <div className="tk-card-alt p-4 border-l-4" style={{ borderLeftColor: 'var(--tk-crimson)' }}>
            <div className="font-mono-label text-[11px] font-bold uppercase text-[var(--tk-muted)] mb-1">
              Kaynak Bilgi (Özetle / Açıkla / Aktar)
            </div>
            <p className="text-sm font-semibold">{String(activeAct.payload.sourceText ?? '')}</p>
          </div>
          <p className="text-sm text-[var(--tk-muted)]">{activeAct.instructions[uiLocale]}</p>
          <textarea
            rows={4}
            data-testid="mediation-input"
            value={mediationText}
            onChange={(e) => setMediationText(e.target.value)}
            placeholder="Temel bilgileri kendi sözlerinizle aktarın…"
            className="tk-input"
          />
          <button
            type="button"
            data-testid="submit-mediation"
            onClick={() => void handleMediationSubmit(activeAct.id)}
            className="tk-btn-crimson px-5 py-2.5 text-sm cursor-pointer"
          >
            Arabuluculuk Yanıtını Değerlendir
          </button>

          {mediationResult && (
            <div
              data-testid="mediation-result"
              className="rounded-xl border p-4 space-y-2 text-sm"
              style={{ borderColor: 'var(--tk-success)', background: 'var(--tk-success-soft)' }}
            >
              <div className="font-bold">
                Aktarılan Anahtar Bilgi: {mediationResult.covered} / {mediationResult.totalKeyPoints}{' '}
                (%{mediationResult.scorePercent})
              </div>
              <div className="flex flex-wrap gap-2">
                {mediationResult.checklist.map((item, i) => (
                  <span
                    key={i}
                    className={`font-mono-label rounded-md px-2 py-1 text-xs font-bold ${
                      item.covered
                        ? 'bg-[var(--tk-success)] text-white'
                        : 'bg-[var(--tk-surface)] text-[var(--tk-muted)]'
                    }`}
                  >
                    {item.covered ? '✓' : '○'} {item.keyPoint}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

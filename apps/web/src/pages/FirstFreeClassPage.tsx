import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Download, Lock, Sparkles, Unlock, Volume2 } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';

interface FfcBookMeta {
  id: string;
  slug: string;
  languageCode: string;
  levelBand: string;
  editionLocale: string;
  title: string;
  subtitle: string;
  sampleTopic: string;
  stagesCount: number;
  sectionsCount: number;
}

interface FfcSection {
  id: string;
  stageNumber: number;
  sectionCode: string;
  stageTitle: string;
  sectionTitle: string;
  bodyText: string;
  promptText: string;
  interactiveType: string;
  options: string[];
}

interface FfcAnswerKey {
  listeningScript35: string;
  answers: Record<string, string>;
  evaluationGuide: string;
}

export function FirstFreeClassPage() {
  const [books, setBooks] = useState<FfcBookMeta[]>([]);
  const [activeSlug, setActiveSlug] = useState('de-a1-a2-tr');
  const [sections, setSections] = useState<FfcSection[]>([]);
  const [activeStage, setActiveStage] = useState(1);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [answerKeyUnlocked, setAnswerKeyUnlocked] = useState(false);
  const [answerKey, setAnswerKey] = useState<FfcAnswerKey | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ books: FfcBookMeta[] }>('/api/ffc/books')
      .then((res) => setBooks(res.books))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!activeSlug) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setAnswerKey(null);
    setAnswerKeyUnlocked(false);

    Promise.all([
      apiRequest<{ sections: FfcSection[] }>(`/api/ffc/books/${activeSlug}`),
      apiRequest<{
        session: {
          id: string;
          responses: Record<string, string>;
          answerKeyUnlocked: boolean;
        };
      }>('/api/ffc/sessions', {
        method: 'POST',
        body: JSON.stringify({ bookSlug: activeSlug }),
      }),
    ])
      .then(async ([bookData, sesData]) => {
        setSections(bookData.sections);
        setSessionId(sesData.session.id);
        setResponses(sesData.session.responses ?? {});
        setAnswerKeyUnlocked(sesData.session.answerKeyUnlocked);
        if (sesData.session.answerKeyUnlocked) {
          const ak = await apiRequest<{ answerKey: FfcAnswerKey }>(
            `/api/ffc/sessions/${sesData.session.id}/answer-key`,
          ).catch(() => null);
          if (ak) setAnswerKey(ak.answerKey);
        }
      })
      .catch((e: Error) => setErrorMsg(e.message));
  }, [activeSlug]);

  const activeBook = books.find((b) => b.slug === activeSlug);
  const stageList = Array.from({ length: 9 }, (_, i) => {
    const num = i + 1;
    const stageSecs = sections.filter((s) => s.stageNumber === num);
    return {
      stageNumber: num,
      title: stageSecs[0]?.stageTitle ?? `Aşama ${num}`,
      count: stageSecs.length,
    };
  });
  const visibleSections = sections.filter((s) => s.stageNumber === activeStage);

  function updateField(code: string, val: string) {
    setResponses((prev) => ({ ...prev, [code]: val }));
  }

  async function saveNotes() {
    if (!sessionId) return;
    setErrorMsg(null);
    await apiRequest(`/api/ffc/sessions/${sessionId}`, {
      method: 'PUT',
      body: JSON.stringify({ responses }),
    });
    setStatusMsg('Notlarınız sunucuya kaydedildi.');
  }

  async function submitAndUnlockKey() {
    if (!sessionId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiRequest(`/api/ffc/sessions/${sessionId}/submit-exercises`, {
        method: 'POST',
        body: JSON.stringify({ responses }),
      });
      const ak = await apiRequest<{ answerKey: FfcAnswerKey }>(
        `/api/ffc/sessions/${sessionId}/answer-key`,
      );
      setAnswerKeyUnlocked(true);
      setAnswerKey(ak.answerKey);
      setStatusMsg('Aşama 3 & 5 teslim edildi — ayrı Cevap Anahtarı ve 3.5 Dinleme Metni açıldı.');
    } catch (e) {
      setErrorMsg(e instanceof ApiError ? e.message : 'Cevap anahtarı açılamadı.');
    }
  }

  function downloadSummary() {
    if (!activeBook) return;
    const lines = [
      `TEACHERS KINGDOM — FIRST FREE CLASS ÇALIŞMA ÖZETİ`,
      `Kitap: ${activeBook.title}`,
      `Kural: Süre sınırı yok · Devam zorunluluğu yok · 9 Aşama / 60 Alt Başlık`,
      '',
      ...sections
        .filter((s) => (responses[s.sectionCode] ?? '').trim().length > 0)
        .map((s) => `[${s.sectionCode} ${s.sectionTitle}] ${responses[s.sectionCode]}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teachers-kingdom-ffc-${activeBook.slug}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function speakListening(text: string) {
    if ('speechSynthesis' in window && activeBook) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang =
        activeBook.languageCode === 'de-for-tr'
          ? 'de-DE'
          : activeBook.languageCode === 'en-for-tr'
            ? 'en-GB'
            : 'tr-TR';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
            <Sparkles className="h-4 w-4" />
            9 Aşama · 60 Alt Başlık · 6 Dijital Öğrenci Kitabı + 6 Ayrı Cevap Anahtarı
          </span>
          <h1 className="mt-1 text-3xl font-extrabold">First Free Class Dijital Atölyesi</h1>
          <p className="mt-1 text-sm text-[var(--tk-muted)]">
            İlk ücretsiz derste <strong>süre sınırı ve devam zorunluluğu yoktur</strong>. Aşağıdan 6 baskıdan birini seçerek 60 alt başlığı etkileşimli doldurabilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadSummary}
          className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer"
          style={{ borderColor: 'var(--tk-border)' }}
        >
          <Download className="h-4 w-4" />
          <span>Çalışma Özetini İndir (.txt)</span>
        </button>
      </div>

      {/* 6 Book Editions Selector */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3" role="tablist" aria-label="6 FFC Editions">
        {books.map((b) => (
          <button
            key={b.id}
            type="button"
            role="tab"
            aria-selected={b.slug === activeSlug}
            data-testid={`ffc-book-${b.slug}`}
            onClick={() => {
              setActiveSlug(b.slug);
              setActiveStage(1);
            }}
            className={`text-left rounded-xl border p-3.5 transition cursor-pointer ${
              b.slug === activeSlug
                ? 'border-[var(--tk-crimson)] bg-[var(--tk-surface)] ring-2 ring-[var(--tk-crimson)]/20'
                : 'bg-[var(--tk-surface-alt)]'
            }`}
            style={b.slug !== activeSlug ? { borderColor: 'var(--tk-border)' } : undefined}
          >
            <div className="flex items-center justify-between text-[11px] font-mono-label font-bold text-[var(--tk-crimson)]">
              <span>
                {b.levelBand} · {b.editionLocale.toUpperCase()} BASKI
              </span>
              <span>{b.sectionsCount} alt başlık</span>
            </div>
            <div className="mt-1 font-bold text-sm">{b.title}</div>
            <div className="text-xs text-[var(--tk-muted)] mt-0.5 truncate">{b.sampleTopic}</div>
          </button>
        ))}
      </div>

      {/* 9-Stage Strip */}
      <div className="grid gap-2 grid-cols-3 sm:grid-cols-9">
        {stageList.map((st) => (
          <button
            key={st.stageNumber}
            type="button"
            data-testid={`ffc-stage-${st.stageNumber}`}
            onClick={() => setActiveStage(st.stageNumber)}
            className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
              activeStage === st.stageNumber
                ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                : 'bg-[var(--tk-surface)]'
            }`}
            style={activeStage !== st.stageNumber ? { borderColor: 'var(--tk-border)' } : undefined}
          >
            <div className="font-mono-label text-[10px] font-bold opacity-80">
              0{st.stageNumber} · {st.count}
            </div>
            <div className="text-xs font-bold truncate mt-0.5">{st.title}</div>
          </button>
        ))}
      </div>

      {statusMsg && (
        <div
          data-testid="ffc-status-msg"
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-success-soft)', color: 'var(--tk-success)' }}
        >
          ✓ {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
        >
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Current Stage Subsections */}
        <div className="lg:col-span-8 tk-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--tk-border)' }}>
            <h2 className="text-xl font-extrabold flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[var(--tk-crimson)]" />
              <span>
                Aşama {activeStage}: {stageList[activeStage - 1]?.title}
              </span>
            </h2>
            <button
              type="button"
              onClick={() => void saveNotes()}
              className="rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer"
              style={{ borderColor: 'var(--tk-border)' }}
            >
              Notları Kaydet
            </button>
          </div>

          <div className="space-y-4">
            {visibleSections.map((sec) => (
              <div
                key={sec.id}
                className="rounded-xl border p-4 space-y-2"
                style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-xs font-bold text-[var(--tk-crimson)]">
                    {sec.sectionCode} · {sec.sectionTitle}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{sec.bodyText}</p>
                <div className="text-xs font-bold text-[var(--tk-ink)]">{sec.promptText}</div>

                {sec.options.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sec.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        data-testid={`ffc-opt-${sec.sectionCode}-${opt}`}
                        onClick={() => updateField(sec.sectionCode, opt)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                          responses[sec.sectionCode] === opt
                            ? 'bg-[var(--tk-navy)] text-[#FFF0A6] border-[var(--tk-navy)]'
                            : 'bg-[var(--tk-surface)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={2}
                    value={responses[sec.sectionCode] ?? ''}
                    onChange={(e) => updateField(sec.sectionCode, e.target.value)}
                    placeholder="Yanıtınızı veya notunuzu buraya yazın…"
                    className="tk-input text-xs"
                  />
                )}

                {answerKey && answerKey.answers[sec.sectionCode] && (
                  <div className="rounded-lg p-2.5 text-xs bg-[var(--tk-success-soft)] text-[var(--tk-success)] font-semibold">
                    ✓ Ayrı Cevap Anahtarı: {answerKey.answers[sec.sectionCode]}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Separate Locked Answer Key + 3.5 Listening Script */}
        <div className="lg:col-span-4 space-y-4">
          <div className="tk-card p-6 space-y-4" data-testid="ffc-answer-key-card">
            <div className="flex items-center gap-2 font-mono-label text-xs font-bold uppercase text-[var(--tk-crimson)]">
              {answerKeyUnlocked ? <Unlock className="h-4 w-4 text-[var(--tk-success)]" /> : <Lock className="h-4 w-4" />}
              <span>Ayrı Cevap Anahtarı &amp; 3.5 Dinleme Metni</span>
            </div>

            {!answerKeyUnlocked || !answerKey ? (
              <>
                <p className="text-xs leading-relaxed text-[var(--tk-muted)]">
                  Teachers Kingdom FFC kuralı gereği cevap anahtarı ve 3.5 dinleme metni öğrenci kitabından ayrı tutulur. Önce <strong>Aşama 3 (3.2, 3.3)</strong> ve <strong>Aşama 5 (5.5, 5.6)</strong> görevlerinden en az ikisini yanıtlayıp teslim edin.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveStage(3)}
                    className="flex-1 rounded-lg border py-2 text-xs font-bold cursor-pointer"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    Aşama 3’e Git
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStage(5)}
                    className="flex-1 rounded-lg border py-2 text-xs font-bold cursor-pointer"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    Aşama 5’e Git
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="ffc-unlock-key-btn"
                  onClick={() => void submitAndUnlockKey()}
                  className="tk-btn-crimson w-full py-2.5 text-xs cursor-pointer"
                >
                  Alıştırmaları Teslim Et ve Cevap Anahtarını Aç
                </button>
              </>
            ) : (
              <div className="space-y-3 text-xs" data-testid="ffc-answer-key-unlocked">
                <div className="inline-flex items-center gap-1 font-bold text-[var(--tk-success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Cevap Anahtarı Açıldı</span>
                </div>
                <div className="rounded-xl p-3 bg-[var(--tk-surface-alt)] space-y-1.5">
                  <div className="font-mono-label text-[10px] font-bold uppercase text-[var(--tk-crimson)]">
                    3.5 Dinleme Metni (Öğretmen Okuması)
                  </div>
                  <p className="italic font-semibold">“{answerKey.listeningScript35}”</p>
                  <button
                    type="button"
                    onClick={() => speakListening(answerKey.listeningScript35)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--tk-navy)] px-2.5 py-1 text-[11px] font-bold text-[#FFF0A6] cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Sesli Dinle</span>
                  </button>
                </div>
                <div className="space-y-1">
                  {Object.entries(answerKey.answers).map(([k, v]) => (
                    <div key={k} className="rounded-lg border p-2" style={{ borderColor: 'var(--tk-border)' }}>
                      <strong className="font-mono-label">{k}:</strong> {v}
                    </div>
                  ))}
                </div>
                <p className="text-[var(--tk-muted)] leading-relaxed">
                  <strong>Değerlendirme Kılavuzu:</strong> {answerKey.evaluationGuide}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

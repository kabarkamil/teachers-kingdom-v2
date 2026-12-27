import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  FilePlus2,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  CEFR_LEVELS,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type CefrLevel,
  type LanguageTrackCode,
} from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';

interface StudioOverview {
  classes: Array<{
    id: string;
    title: string;
    description: string | null;
    language_code: string;
    level_code: string;
    invite_code: string;
    student_count: number;
    assignment_count: number;
  }>;
  submissions: Array<{
    id: string;
    assignment_title: string;
    class_title: string;
    student_name: string;
    submission_text: string;
    status: string;
    teacher_feedback: string | null;
    skill_score: number | null;
  }>;
  recommendations: Array<{
    id: string;
    student_name: string;
    language_code: string;
    level_code: string;
    focus_skill: string;
    recommendation_text: string;
    status: string;
    teacher_note: string | null;
  }>;
  studentAnalytics: Array<{
    id: string;
    display_name: string;
    active_language_code: string;
    active_level_code: string;
    completed_activities: number;
    open_mistakes: number;
    avg_exam_score: number | null;
  }>;
  offerings: Array<{
    languageCode: LanguageTrackCode;
    activeLevels: CefrLevel[];
    onlineEnabled: boolean;
    inPersonAntalyaEnabled: boolean;
    smallGroupEnabled: boolean;
  }>;
}

interface ApplicationRow {
  id: string;
  fullName: string;
  contactInfo: string;
  languageCode: string;
  preferredFormat: string;
  lessonMode: string;
  status: string;
}

export function TeacherStudioPage() {
  const { user, uiLocale } = useApp();
  const [tab, setTab] = useState<'CLASSES' | 'CONTENT' | 'AI_ANALYTICS' | 'OFFERINGS'>('CLASSES');
  const [overview, setOverview] = useState<StudioOverview | null>(null);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Create class form
  const [clsTitle, setClsTitle] = useState('');
  const [clsLang, setClsLang] = useState<LanguageTrackCode>('de-for-tr');
  const [clsLevel, setClsLevel] = useState<CefrLevel>('A1');

  // Create assignment form
  const [asgClassId, setAsgClassId] = useState('');
  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgSkill, setAsgSkill] = useState<'WRITING' | 'GRAMMAR' | 'READING' | 'MEDIATION'>('WRITING');

  // Create unit draft form
  const [unitLang, setUnitLang] = useState<LanguageTrackCode>('de-for-tr');
  const [unitLevel, setUnitLevel] = useState<CefrLevel>('A1');
  const [unitTitle, setUnitTitle] = useState('');
  const [unitTheme, setUnitTheme] = useState('');

  // Create Dijipedi article form
  const [dijTitle, setDijTitle] = useState('');
  const [dijTopic, setDijTopic] = useState('Dilbilgisi');
  const [dijSummary, setDijSummary] = useState('');
  const [dijBody, setDijBody] = useState('');

  // Grading inline state
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, { score: number; text: string }>>({});

  async function reload() {
    if (!user || (user.role !== 'TEACHER' && user.role !== 'ADMIN')) return;
    try {
      const [ov, apps] = await Promise.all([
        apiRequest<StudioOverview>('/api/studio/overview'),
        apiRequest<{ applications: ApplicationRow[] }>('/api/tutoring/applications'),
      ]);
      setOverview(ov);
      setApplications(apps.applications);
      if (!asgClassId && ov.classes[0]) setAsgClassId(ov.classes[0].id);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Veri yüklenemedi.');
    }
  }

  useEffect(() => {
    void reload();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <Lock className="h-10 w-10 mx-auto text-[var(--tk-crimson)]" />
        <h1 className="text-2xl font-extrabold">Öğretmen Girişi Gerekli</h1>
        <Link to="/giris" className="tk-btn-crimson inline-block px-5 py-2.5 text-sm">
          Giriş Yap
        </Link>
      </div>
    );
  }

  if (user.role !== 'TEACHER' && user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4" data-testid="rbac-forbidden">
        <ShieldCheck className="h-10 w-10 mx-auto text-[var(--tk-danger)]" />
        <h1 className="text-2xl font-extrabold">Yetkisiz Erişim (403)</h1>
        <p className="text-sm text-[var(--tk-muted)]">
          Öğretmen Stüdyosu yalnızca TEACHER ve ADMIN rollerine açıktır.
        </p>
      </div>
    );
  }

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await apiRequest<{ inviteCode: string }>('/api/classes', {
        method: 'POST',
        body: JSON.stringify({ title: clsTitle, languageCode: clsLang, levelCode: clsLevel }),
      });
      setMsg(`Sınıf oluşturuldu · Davet Kodu: ${res.inviteCode}`);
      setClsTitle('');
      await reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Sınıf oluşturulamadı.');
    }
  }

  async function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await apiRequest(`/api/classes/${asgClassId}/assignments`, {
        method: 'POST',
        body: JSON.stringify({
          title: asgTitle,
          instructions: asgInstructions,
          skillTag: asgSkill,
        }),
      });
      setMsg('Ödev sınıfa atandı.');
      setAsgTitle('');
      setAsgInstructions('');
      await reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Ödev oluşturulamadı.');
    }
  }

  async function handleCreateUnit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await apiRequest<{ status: string; slug: string }>('/api/studio/units', {
        method: 'POST',
        body: JSON.stringify({
          languageCode: unitLang,
          levelCode: unitLevel,
          titleTr: unitTitle,
          themeTr: unitTheme,
          submitForReview: true,
        }),
      });
      setMsg(`Özgün ünite kaydedildi (${res.slug} · Durum: ${res.status}).`);
      setUnitTitle('');
      setUnitTheme('');
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Ünite oluşturulamadı.');
    }
  }

  async function handleCreateDijipedi(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await apiRequest<{ status: string }>('/api/studio/dijipedi', {
        method: 'POST',
        body: JSON.stringify({
          languageCode: unitLang,
          levelCode: unitLevel,
          topic: dijTopic,
          titleTr: dijTitle,
          summaryTr: dijSummary,
          bodyTr: dijBody,
        }),
      });
      setMsg(`Dijipedi makalesi gönderildi (Durum: ${res.status}).`);
      setDijTitle('');
      setDijSummary('');
      setDijBody('');
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Makale oluşturulamadı.');
    }
  }

  async function toggleOfferingLevel(langCode: LanguageTrackCode, currentLevels: CefrLevel[], lvl: CefrLevel) {
    const exists = currentLevels.includes(lvl);
    const next = exists
      ? currentLevels.filter((x) => x !== lvl)
      : [...currentLevels, lvl];
    if (next.length === 0) return;
    await apiRequest(`/api/studio/tutoring-offerings/${langCode}`, {
      method: 'PATCH',
      body: JSON.stringify({ activeLevels: next }),
    });
    setMsg(`${langCode} birebir/grup aktif seviyeleri güncellendi.`);
    await reload();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
            <GraduationCap className="h-4 w-4" />
            Öğretmen Stüdyosu · Sunucu RBAC Doğrulandı ({user.role})
          </span>
          <h1 className="mt-1 text-3xl font-extrabold">Eğitmen Çalışma Alanı</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'CLASSES', label: 'Sınıflar & Ödevler', icon: KeyRound },
            { id: 'CONTENT', label: 'Özgün İçerik Üret', icon: FilePlus2 },
            { id: 'AI_ANALYTICS', label: 'Öğrenci & AI Kontrolü', icon: Bot },
            { id: 'OFFERINGS', label: 'Birebir Seviyeler & Başvurular', icon: Users },
          ].map((tItem) => {
            const Icon = tItem.icon;
            return (
              <button
                key={tItem.id}
                type="button"
                data-testid={`studio-tab-${tItem.id}`}
                onClick={() => setTab(tItem.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                  tab === tItem.id
                    ? 'bg-[var(--tk-crimson)] text-white border-[var(--tk-crimson)]'
                    : 'bg-[var(--tk-surface)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tItem.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {msg && (
        <div
          data-testid="studio-message"
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-success-soft)', color: 'var(--tk-success)' }}
        >
          ✓ {msg}
        </div>
      )}
      {err && (
        <div
          className="rounded-xl p-3 text-sm font-semibold"
          style={{ background: 'var(--tk-danger-soft)', color: 'var(--tk-danger)' }}
        >
          {err}
        </div>
      )}

      {/* TAB 1: CLASSES, INVITE CODES & ASSIGNMENTS */}
      {tab === 'CLASSES' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleCreateClass} className="tk-card p-6 space-y-3">
              <h2 className="text-lg font-extrabold">Yeni Sınıf ve Davet Kodu Oluştur</h2>
              <input
                required
                data-testid="class-title-input"
                value={clsTitle}
                onChange={(e) => setClsTitle(e.target.value)}
                placeholder="Sınıf adı (Örn: Antalya Almanca A1 Grubu)"
                className="tk-input"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={clsLang}
                  onChange={(e) => setClsLang(e.target.value as LanguageTrackCode)}
                  className="tk-input"
                >
                  {LANGUAGE_TRACK_CODES.map((c) => (
                    <option key={c} value={c}>
                      {LANGUAGE_TRACKS[c].name[uiLocale]}
                    </option>
                  ))}
                </select>
                <select
                  value={clsLevel}
                  onChange={(e) => setClsLevel(e.target.value as CefrLevel)}
                  className="tk-input"
                >
                  {CEFR_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                data-testid="create-class-btn"
                className="tk-btn-crimson px-5 py-2.5 text-xs cursor-pointer"
              >
                Sınıf Oluştur
              </button>
            </form>

            <form onSubmit={handleCreateAssignment} className="tk-card p-6 space-y-3">
              <h2 className="text-lg font-extrabold">Sınıfa Ödev Oluştur</h2>
              <select
                required
                value={asgClassId}
                onChange={(e) => setAsgClassId(e.target.value)}
                className="tk-input"
              >
                <option value="">Sınıf seçin…</option>
                {(overview?.classes ?? []).map((cl) => (
                  <option key={cl.id} value={cl.id}>
                    {cl.title} ({cl.invite_code})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  data-testid="asg-title-input"
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  placeholder="Ödev başlığı"
                  className="tk-input"
                />
                <select
                  value={asgSkill}
                  onChange={(e) => setAsgSkill(e.target.value as typeof asgSkill)}
                  className="tk-input"
                >
                  <option value="WRITING">Yazma</option>
                  <option value="GRAMMAR">Dilbilgisi</option>
                  <option value="READING">Okuma</option>
                  <option value="MEDIATION">Arabuluculuk</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                data-testid="asg-instructions-input"
                value={asgInstructions}
                onChange={(e) => setAsgInstructions(e.target.value)}
                placeholder="Ödev yönergesi…"
                className="tk-input"
              />
              <button
                type="submit"
                data-testid="create-asg-btn"
                className="tk-btn-crimson px-5 py-2.5 text-xs cursor-pointer"
              >
                Ödevi Ata
              </button>
            </form>
          </div>

          {/* Active Classes Table */}
          <div className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">
              Sınıflarım ve Davet Kodları ({overview?.classes.length ?? 0})
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {(overview?.classes ?? []).map((cl) => (
                <div
                  key={cl.id}
                  className="rounded-xl border p-4 flex items-center justify-between gap-3"
                  style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
                >
                  <div>
                    <div className="font-bold">{cl.title}</div>
                    <div className="text-xs text-[var(--tk-muted)]">
                      {cl.language_code} · {cl.level_code} · {cl.student_count} öğrenci ·{' '}
                      {cl.assignment_count} ödev
                    </div>
                  </div>
                  <span
                    data-testid={`invite-code-${cl.id}`}
                    className="font-mono-label rounded-lg bg-[var(--tk-navy)] px-3 py-1.5 text-xs font-bold text-[#FFF0A6]"
                  >
                    {cl.invite_code}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Assignment Submissions & Grading */}
          <div className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">
              Ödev Teslimleri ve Geri Bildirim ({overview?.submissions.length ?? 0})
            </h2>
            {(overview?.submissions ?? []).map((s) => {
              const draft = feedbackDrafts[s.id] ?? {
                score: s.skill_score ?? 90,
                text: s.teacher_feedback ?? '',
              };
              return (
                <div
                  key={s.id}
                  className="rounded-xl border p-4 space-y-2.5 text-sm"
                  style={{ borderColor: 'var(--tk-border)' }}
                >
                  <div className="flex flex-wrap justify-between gap-2 text-xs">
                    <span className="font-bold">
                      {s.student_name} — {s.assignment_title} ({s.class_title})
                    </span>
                    <span className="font-mono-label font-bold text-[var(--tk-crimson)]">
                      {s.status} {s.skill_score !== null ? `· ${s.skill_score}/100` : ''}
                    </span>
                  </div>
                  <p className="rounded-lg p-3 text-xs bg-[var(--tk-surface-alt)]">
                    {s.submission_text}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draft.score}
                      onChange={(e) =>
                        setFeedbackDrafts((p) => ({
                          ...p,
                          [s.id]: { ...draft, score: Number(e.target.value) },
                        }))
                      }
                      className="tk-input w-24"
                    />
                    <input
                      value={draft.text}
                      onChange={(e) =>
                        setFeedbackDrafts((p) => ({
                          ...p,
                          [s.id]: { ...draft, text: e.target.value },
                        }))
                      }
                      placeholder="Beceri bazlı öğretmen geri bildirimi…"
                      className="tk-input flex-1"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/assignments/submissions/${s.id}/review`, {
                          method: 'PATCH',
                          body: JSON.stringify({
                            skillScore: draft.score,
                            teacherFeedback: draft.text || 'Tebrikler, incelendi.',
                            status: 'REVIEWED',
                          }),
                        });
                        setMsg('Ödev geri bildirimi kaydedildi.');
                        await reload();
                      }}
                      className="tk-btn-crimson px-4 py-2 text-xs cursor-pointer"
                    >
                      Değerlendir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: ORIGINAL CONTENT AUTHORING (SUBMITTED TO ADMIN APPROVAL QUEUE) */}
      {tab === 'CONTENT' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateUnit} className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">Yeni Özgün Ünite Taslağı (Onay Akışlı)</h2>
            <p className="text-xs text-[var(--tk-muted)]">
              Öğretmen tarafından üretilen yeni üniteler Yönetici İçerik Onay Kuyruğu’na (`PENDING_REVIEW`) düşer.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={unitLang}
                onChange={(e) => setUnitLang(e.target.value as LanguageTrackCode)}
                className="tk-input"
              >
                {LANGUAGE_TRACK_CODES.map((c) => (
                  <option key={c} value={c}>
                    {LANGUAGE_TRACKS[c].name[uiLocale]}
                  </option>
                ))}
              </select>
              <select
                value={unitLevel}
                onChange={(e) => setUnitLevel(e.target.value as CefrLevel)}
                className="tk-input"
              >
                {CEFR_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              data-testid="draft-unit-title"
              value={unitTitle}
              onChange={(e) => setUnitTitle(e.target.value)}
              placeholder="Ünite başlığı (Örn: Ünite 2: Alışveriş ve Sayılar)"
              className="tk-input"
            />
            <textarea
              required
              rows={3}
              data-testid="draft-unit-theme"
              value={unitTheme}
              onChange={(e) => setUnitTheme(e.target.value)}
              placeholder="CEFR can-do kazanım ve tema özeti…"
              className="tk-input"
            />
            <button
              type="submit"
              data-testid="submit-unit-draft-btn"
              className="tk-btn-crimson px-5 py-2.5 text-xs cursor-pointer"
            >
              Onaya Gönder
            </button>
          </form>

          <form onSubmit={handleCreateDijipedi} className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">Yeni Dijipedi Makalesi Üret</h2>
            <input
              required
              value={dijTitle}
              onChange={(e) => setDijTitle(e.target.value)}
              placeholder="Makale başlığı"
              className="tk-input"
            />
            <input
              required
              value={dijTopic}
              onChange={(e) => setDijTopic(e.target.value)}
              placeholder="Konu etiketi"
              className="tk-input"
            />
            <input
              required
              value={dijSummary}
              onChange={(e) => setDijSummary(e.target.value)}
              placeholder="Kısa özet (en az 10 karakter)"
              className="tk-input"
            />
            <textarea
              required
              rows={3}
              value={dijBody}
              onChange={(e) => setDijBody(e.target.value)}
              placeholder="Özgün makale içeriği (en az 20 karakter)…"
              className="tk-input"
            />
            <button type="submit" className="tk-btn-crimson px-5 py-2.5 text-xs cursor-pointer">
              Makaleyi Onaya Gönder
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: STUDENT ANALYTICS & AI TRAINER RECOMMENDATION CONTROL */}
      {tab === 'AI_ANALYTICS' && (
        <div className="space-y-6">
          <div className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">
              Persönlicher Trainer Önerileri — Öğretmen Denetim Kuyruğu
            </h2>
            <p className="text-xs text-[var(--tk-muted)]">
              AI eğitmeninin öğrenciler için ürettiği önerileri onaylayabilir, öğretmen notuyla düzenleyebilir veya kapatabilirsiniz.
            </p>
            {(overview?.recommendations ?? []).length === 0 ? (
              <p className="text-xs text-[var(--tk-muted)]">Bekleyen AI önerisi yok.</p>
            ) : (
              (overview?.recommendations ?? []).map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  style={{ borderColor: 'var(--tk-border)', background: 'var(--tk-surface-alt)' }}
                >
                  <div className="space-y-1">
                    <div className="font-bold">
                      {r.student_name} · {r.language_code} {r.level_code} · {r.focus_skill}{' '}
                      <span className="font-mono-label text-[var(--tk-crimson)]">[{r.status}]</span>
                    </div>
                    <div>{r.recommendation_text}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/studio/trainer-recommendations/${r.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({
                            status: 'APPROVED',
                            teacherNote: 'Öğretmen tarafından onaylandı — bir sonraki derste pekiştireceğiz.',
                          }),
                        });
                        setMsg('AI önerisi öğretmen tarafından onaylandı.');
                        await reload();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--tk-success)] px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Onayla</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/studio/trainer-recommendations/${r.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: 'DISMISSED', teacherNote: 'Şu an öncelikli değil.' }),
                        });
                        setMsg('AI önerisi kapatıldı.');
                        await reload();
                      }}
                      className="rounded-lg border px-3 py-1.5 font-bold cursor-pointer"
                      style={{ borderColor: 'var(--tk-border)' }}
                    >
                      Kapat
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">Öğrenci Performans Özeti</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-[var(--tk-muted)]" style={{ borderColor: 'var(--tk-border)' }}>
                    <th className="py-2 pr-4">Öğrenci</th>
                    <th className="py-2 pr-4">Aktif Yol</th>
                    <th className="py-2 pr-4">Tamamlanan Modül</th>
                    <th className="py-2 pr-4">Açık Hata</th>
                    <th className="py-2">Ort. Sınav</th>
                  </tr>
                </thead>
                <tbody>
                  {(overview?.studentAnalytics ?? []).map((st) => (
                    <tr key={st.id} className="border-b" style={{ borderColor: 'var(--tk-border)' }}>
                      <td className="py-2 pr-4 font-semibold">{st.display_name}</td>
                      <td className="py-2 pr-4 text-xs">
                        {st.active_language_code} · {st.active_level_code}
                      </td>
                      <td className="py-2 pr-4 font-mono-label">{st.completed_activities}</td>
                      <td className="py-2 pr-4 font-mono-label">{st.open_mistakes}</td>
                      <td className="py-2 font-mono-label">
                        {st.avg_exam_score !== null ? `%${st.avg_exam_score}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LIVE TUTORING LEVELS (INDEPENDENT OF MANDATORY DIGITAL A1-C2) & APPLICATIONS */}
      {tab === 'OFFERINGS' && (
        <div className="space-y-6">
          <div className="tk-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold">
              Gerçek Birebir / Grup Hizmet Seviyeleri (Dijital A1–C2 Kapsamından Bağımsız)
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {(overview?.offerings ?? []).map((off) => (
                <div key={off.languageCode} className="tk-card-alt p-4 space-y-3">
                  <div className="font-bold text-sm">
                    {LANGUAGE_TRACKS[off.languageCode].name[uiLocale]}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CEFR_LEVELS.map((lvl) => {
                      const active = off.activeLevels.includes(lvl);
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => void toggleOfferingLevel(off.languageCode, off.activeLevels, lvl)}
                          className={`font-mono-label rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                            active
                              ? 'bg-[var(--tk-navy)] text-[#FFF0A6]'
                              : 'bg-[var(--tk-surface)] text-[var(--tk-muted)] border'
                          }`}
                        >
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="tk-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">Gelen Özel Ders Başvuruları ({applications.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-[var(--tk-muted)]" style={{ borderColor: 'var(--tk-border)' }}>
                    <th className="py-2 pr-4">Ad</th>
                    <th className="py-2 pr-4">İletişim</th>
                    <th className="py-2 pr-4">Dil / Format</th>
                    <th className="py-2">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a.id} className="border-b" style={{ borderColor: 'var(--tk-border)' }}>
                      <td className="py-2 pr-4 font-semibold">{a.fullName}</td>
                      <td className="py-2 pr-4 text-xs">{a.contactInfo}</td>
                      <td className="py-2 pr-4 text-xs">
                        {a.languageCode} · {a.preferredFormat} · {a.lessonMode}
                      </td>
                      <td className="py-2">
                        <select
                          value={a.status}
                          onChange={async (e) => {
                            await apiRequest(`/api/admin/applications/${a.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: e.target.value }),
                            });
                            setMsg('Başvuru durumu güncellendi.');
                            await reload();
                          }}
                          className="tk-input py-1 text-xs"
                        >
                          {['NEW', 'CONTACTED', 'FFC_SCHEDULED', 'ENROLLED', 'CLOSED'].map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

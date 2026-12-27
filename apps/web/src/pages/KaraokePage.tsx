import { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, RotateCcw } from 'lucide-react';
import { CEFR_LEVELS, LANGUAGE_TRACK_CODES, LANGUAGE_TRACKS } from '@tk/shared';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

interface KaraokeTrack {
  id: string;
  languageCode: string;
  levelCode: string;
  title: string;
  durationSeconds: number;
  bpm: number;
  audioAssetUrl: string;
  lines: Array<{ startSec: number; endSec: number; text: string; translation: string }>;
  licenseNote: string;
}

export function KaraokePage() {
  const { uiLocale } = useApp();
  const [tracks, setTracks] = useState<KaraokeTrack[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [langFilter, setLangFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<number>(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (langFilter) p.set('lang', langFilter);
    if (levelFilter) p.set('level', levelFilter);
    apiRequest<{ tracks: KaraokeTrack[] }>(`/api/karaoke?${p.toString()}`)
      .then((res) => {
        setTracks(res.tracks);
        if (res.tracks[0]) setSelectedId(res.tracks[0].id);
      })
      .catch(() => undefined);
  }, [langFilter, levelFilter]);

  const active = tracks.find((t) => t.id === selectedId) ?? tracks[0];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, [rate, selectedId]);

  function togglePlay() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  function jumpToLine(sec: number) {
    if (!audioRef.current) return;
    audioRef.current.currentTime = sec;
    setCurrentTime(sec);
    void audioRef.current.play();
    setPlaying(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--tk-crimson)]">
            <Music className="h-4 w-4" />
            Özgün Senkronize Ses Stüdyosu
          </span>
          <h1 className="mt-1 text-3xl font-extrabold">Karaoke Stüdyosu</h1>
        </div>
        <div className="flex gap-2">
          <select value={langFilter} onChange={(e) => setLangFilter(e.target.value)} className="tk-input">
            <option value="">Tüm Diller</option>
            {LANGUAGE_TRACK_CODES.map((c) => (
              <option key={c} value={c}>
                {LANGUAGE_TRACKS[c].name[uiLocale]}
              </option>
            ))}
          </select>
          <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="tk-input">
            <option value="">A1–C2</option>
            {CEFR_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2.5">
          {tracks.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => {
                setSelectedId(tr.id);
                setPlaying(false);
                setCurrentTime(0);
              }}
              className={`w-full text-left tk-card p-4 cursor-pointer ${
                active?.id === tr.id ? 'border-[var(--tk-crimson)] ring-2 ring-[var(--tk-crimson)]/20' : ''
              }`}
            >
              <span className="font-mono-label text-[11px] font-bold text-[var(--tk-crimson)]">
                {tr.languageCode} · {tr.levelCode} · {tr.durationSeconds}s
              </span>
              <div className="font-bold mt-0.5">{tr.title}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 tk-card p-6 space-y-5">
          {active ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--tk-border)' }}>
                <div>
                  <h2 className="text-xl font-extrabold">{active.title}</h2>
                  <p className="text-xs text-[var(--tk-muted)]">{active.licenseNote}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="karaoke-play-btn"
                    onClick={togglePlay}
                    className="tk-btn-crimson inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
                  >
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{playing ? 'Duraklat' : 'Oynat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToLine(0)}
                    className="rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRate((r) => (r === 1 ? 0.75 : 1))}
                    className="font-mono-label rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer"
                    style={{ borderColor: 'var(--tk-border)' }}
                  >
                    {rate}x
                  </button>
                </div>
              </div>

              <audio
                ref={audioRef}
                key={active.id}
                controls
                src={active.audioAssetUrl}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => setPlaying(false)}
                className="w-full"
              />

              <div className="space-y-2.5" data-testid="karaoke-lyrics">
                {active.lines.map((line, idx) => {
                  const isActive = currentTime >= line.startSec && currentTime < line.endSec;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => jumpToLine(line.startSec)}
                      className={`w-full text-left rounded-xl border p-4 transition cursor-pointer ${
                        isActive
                          ? 'bg-[var(--tk-navy)] text-white border-[var(--tk-navy)] scale-[1.01]'
                          : 'bg-[var(--tk-surface-alt)]'
                      }`}
                      style={!isActive ? { borderColor: 'var(--tk-border)' } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-base">{line.text}</span>
                        <span className="font-mono-label text-[11px] opacity-75">
                          0:{String(line.startSec).padStart(2, '0')}
                        </span>
                      </div>
                      <div className={`text-xs mt-1 ${isActive ? 'text-[#FFF0A6]' : 'text-[var(--tk-muted)]'}`}>
                        {line.translation}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--tk-muted)]">Seçilen filtrede parça bulunamadı.</p>
          )}
        </div>
      </div>
    </div>
  );
}

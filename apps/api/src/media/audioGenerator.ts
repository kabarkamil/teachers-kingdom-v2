/**
 * Pure TypeScript 16-bit PCM WAV synthesizer for 100% original, copyright-free
 * educational audio (Karaoke rhythmic melodies & Listening cue tracks).
 */

const SAMPLE_RATE = 16000;

function writeString(buf: Buffer, offset: number, value: string): void {
  buf.write(value, offset, 'ascii');
}

function encodeWavMono16(samples: Float32Array): Buffer {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  writeString(buffer, 0, 'RIFF');
  buffer.writeUInt32LE(36 + dataSize, 4);
  writeString(buffer, 8, 'WAVE');
  writeString(buffer, 12, 'fmt ');
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32); // block align
  buffer.writeUInt16LE(16, 34); // bits per sample
  writeString(buffer, 36, 'data');
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  return buffer;
}

const SCALES: number[][] = [
  [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66], // C pentatonic warm
  [293.66, 329.63, 392.0, 440.0, 493.88, 440.0, 392.0, 329.63], // D folk
  [220.0, 261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 261.63], // A minor mellow
  [329.63, 392.0, 440.0, 523.25, 493.88, 440.0, 392.0, 329.63], // E bright
];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function synthesizeEducationalWav(options: {
  seed: string;
  durationSeconds: number;
  bpm?: number;
  kind: 'karaoke' | 'listening';
}): Buffer {
  const duration = Math.max(3, Math.min(30, options.durationSeconds));
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);
  const h = hashSeed(options.seed);
  const notes = SCALES[h % SCALES.length] ?? SCALES[0]!;
  const bpm = options.bpm ?? (options.kind === 'karaoke' ? 96 : 84);
  const stepSec = 60 / bpm;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const stepIndex = Math.floor(t / stepSec);
    const localT = t - stepIndex * stepSec;
    const env = Math.sin(Math.min(1, localT / 0.04) * (Math.PI / 2)) * Math.exp(-localT * 3.2);
    const freq = notes[(stepIndex + h) % notes.length]!;

    if (options.kind === 'karaoke') {
      // Soft electric-piano style melody + gentle bass pulse
      const bassFreq = (notes[0]! / 2);
      const melody = Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * freq * 2 * t);
      const bass = 0.28 * Math.sin(2 * Math.PI * bassFreq * t) * Math.exp(-((t % (stepSec * 2)) * 2.5));
      samples[i] = 0.22 * (melody * env + bass);
    } else {
      // Subtle educational chime markers for listening cue track
      const chime = Math.sin(2 * Math.PI * freq * t) * env * (stepIndex % 2 === 0 ? 1 : 0.45);
      samples[i] = 0.16 * chime;
    }
  }

  return encodeWavMono16(samples);
}

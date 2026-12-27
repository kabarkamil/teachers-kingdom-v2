export function CharadesIllustration({ svgKey }: { svgKey: string }) {
  const common = 'w-32 h-32 mx-auto';
  switch (svgKey) {
    case 'coffee':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <rect x="26" y="42" width="54" height="46" rx="10" fill="#7E1321" />
          <path d="M80 50h12a12 12 0 0 1 0 24H80" stroke="#7E1321" strokeWidth="7" fill="none" />
          <path d="M40 32c0-7 6-9 6-15M56 32c0-7 6-9 6-15M70 32c0-7 6-9 6-15" stroke="#E5A910" strokeWidth="4" strokeLinecap="round" fill="none" />
          <rect x="20" y="92" width="76" height="8" rx="4" fill="#0C1526" />
        </svg>
      );
    case 'train':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <rect x="24" y="24" width="72" height="58" rx="14" fill="#0C1526" />
          <rect x="34" y="34" width="52" height="24" rx="6" fill="#FFF0A6" />
          <circle cx="40" cy="70" r="5" fill="#E5A910" />
          <circle cx="80" cy="70" r="5" fill="#E5A910" />
          <path d="M36 86l-10 18M84 86l10 18M28 98h64" stroke="#7E1321" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'bicycle':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <circle cx="32" cy="78" r="20" stroke="#0C1526" strokeWidth="6" fill="none" />
          <circle cx="88" cy="78" r="20" stroke="#0C1526" strokeWidth="6" fill="none" />
          <path d="M32 78L52 46h24l12 32M52 46l8 32H32M72 38h14M44 40h14" stroke="#7E1321" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'envelope':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <rect x="16" y="32" width="88" height="58" rx="8" fill="#FFF0A6" stroke="#0C1526" strokeWidth="5" />
          <path d="M18 36l42 32 42-32" stroke="#7E1321" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <path d="M18 30c18-6 34-2 42 8 8-10 24-14 42-8v58c-18-6-34-2-42 8-8-10-24-14-42-8V30z" fill="#FFF0A6" stroke="#0C1526" strokeWidth="5" />
          <path d="M60 38v58" stroke="#7E1321" strokeWidth="4" />
        </svg>
      );
    case 'microphone':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <rect x="44" y="18" width="32" height="48" rx="16" fill="#7E1321" />
          <path d="M30 56a30 30 0 0 0 60 0M60 86v18M42 104h36" stroke="#0C1526" strokeWidth="6" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <circle cx="60" cy="60" r="42" fill="#FFF0A6" stroke="#0C1526" strokeWidth="6" />
          <path d="M60 32v28l20 12" stroke="#7E1321" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="60" cy="60" r="5" fill="#0C1526" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <circle cx="60" cy="60" r="24" fill="#E5A910" />
          <path d="M60 12v14M60 94v14M12 60h14M94 60h14M26 26l10 10M84 84l10 10M94 26L84 36M36 84L26 94" stroke="#E5A910" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );
    case 'plane':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <path d="M18 64l84-32-26 70-18-24-22 8 6-20-24-2z" fill="#0C1526" stroke="#E5A910" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      );
    case 'rain':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <path d="M26 62a34 34 0 0 1 68 0z" fill="#7E1321" />
          <path d="M60 62v34a10 10 0 0 1-20 0" stroke="#0C1526" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M36 24l-4 10M60 16l-4 10M86 24l-4 10" stroke="#3B82F6" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <circle cx="60" cy="60" r="42" fill="#FFF0A6" stroke="#0C1526" strokeWidth="6" />
          <polygon points="60,24 72,60 60,96 48,60" fill="#7E1321" />
          <circle cx="60" cy="60" r="6" fill="#FFF0A6" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 120" className={common} aria-hidden="true">
          <rect x="18" y="24" width="58" height="40" rx="12" fill="#0C1526" />
          <rect x="44" y="54" width="58" height="40" rx="12" fill="#7E1321" />
          <circle cx="62" cy="74" r="4" fill="#FFF0A6" />
          <circle cx="74" cy="74" r="4" fill="#FFF0A6" />
          <circle cx="86" cy="74" r="4" fill="#FFF0A6" />
        </svg>
      );
  }
}

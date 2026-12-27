export function TkLogo({
  size = 36,
  showWordmark = true,
  inverted = false,
}: {
  size?: number;
  showWordmark?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={Math.round(size * 0.78)}
        viewBox="0 0 120 94"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Symmetrical crimson winged TK monogram crest inspired by teacherskingdom.com */}
        <path
          d="M4 6H48C56 6 62 11 67 17L88 43H72L54 20C51 17 48 16 44 16H24L33 28H50L43 38H24L4 6Z"
          fill={inverted ? '#E63B50' : 'var(--tk-crimson)'}
        />
        <path
          d="M116 6H72C64 6 58 11 53 17L32 43H48L66 20C69 17 72 16 76 16H96L87 28H70L77 38H96L116 6Z"
          fill={inverted ? '#E63B50' : 'var(--tk-crimson)'}
        />
        <path
          d="M45 48H56V71L60 88L45 73V48Z"
          fill={inverted ? '#E63B50' : 'var(--tk-crimson)'}
        />
        <path
          d="M75 48H64V71L60 88L75 73V48Z"
          fill={inverted ? '#E63B50' : 'var(--tk-crimson)'}
        />
      </svg>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className="text-base font-extrabold tracking-tight"
            style={{ color: inverted ? '#FFFFFF' : 'var(--tk-ink)' }}
          >
            Teachers Kingdom
          </span>
          <span
            className="font-mono-label mt-0.5 text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: inverted ? '#FFF0A6' : 'var(--tk-crimson)' }}
          >
            Education Universe v2.0
          </span>
        </span>
      )}
    </span>
  );
}

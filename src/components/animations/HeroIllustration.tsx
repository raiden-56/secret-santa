'use client'
/** Festive hero scene: a stylised tree, floating gifts and twinkling stars. Pure SVG + CSS. */
function MiniGift({ x, y, w, h, body, lid, ribbon = '#D8B56D', delay = 0 }: { x: number; y: number; w: number; h: number; body: string; lid: string; ribbon?: string; delay?: number }) {
  const cx = x + w / 2
  return (
    <g className="animate-float" style={{ animationDelay: `${delay}s`, transformBox: 'fill-box' }}>
      <rect x={x} y={y + h * 0.22} width={w} height={h * 0.78} rx={6} fill={body} />
      <rect x={x - 5} y={y} width={w + 10} height={h * 0.26} rx={5} fill={lid} />
      <rect x={cx - w * 0.07} y={y} width={w * 0.14} height={h} fill={ribbon} />
      <path d={`M${cx} ${y} c -${w * 0.18} -${h * 0.3} -${w * 0.42} -${h * 0.2} -${w * 0.3} 0 z M${cx} ${y} c ${w * 0.18} -${h * 0.3} ${w * 0.42} -${h * 0.2} ${w * 0.3} 0 z`} fill={ribbon} />
    </g>
  )
}

export function HeroIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 480" className={className} role="img" aria-label="A decorated Christmas tree surrounded by floating gifts">
      <defs>
        <radialGradient id="hero-bg" cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor="#F8EFDC" />
          <stop offset="1" stopColor="#F8EFDC" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tree-a" x1="0" x2="1">
          <stop offset="0" stopColor="#1D5A42" />
          <stop offset="1" stopColor="#164B38" />
        </linearGradient>
      </defs>
      <circle cx="260" cy="230" r="230" fill="url(#hero-bg)" />
      <circle cx="260" cy="250" r="168" fill="#164B38" opacity="0.06" />

      {/* Tree */}
      <g>
        <rect x="248" y="372" width="24" height="34" rx="4" fill="#8A5A2B" />
        <path d="M260 230 L 360 380 Q 260 396 160 380 Z" fill="url(#tree-a)" />
        <path d="M260 168 L 340 300 Q 260 316 180 300 Z" fill="#1D5A42" />
        <path d="M260 104 L 318 222 Q 260 236 202 222 Z" fill="#2A6B50" />
        {/* Garlands */}
        <path d="M206 214 Q 262 248 314 210" stroke="#D8B56D" strokeWidth="3" fill="none" strokeDasharray="1 9" strokeLinecap="round" />
        <path d="M188 292 Q 262 334 334 286" stroke="#D8B56D" strokeWidth="3" fill="none" strokeDasharray="1 9" strokeLinecap="round" />
        <path d="M172 368 Q 262 412 352 362" stroke="#D8B56D" strokeWidth="3" fill="none" strokeDasharray="1 9" strokeLinecap="round" />
        {/* Ornaments */}
        {[
          [236, 196, '#A83245'],
          [288, 182, '#D8B56D'],
          [226, 270, '#D8B56D'],
          [296, 262, '#A83245'],
          [262, 296, '#FAF7F0'],
          [208, 346, '#A83245'],
          [262, 352, '#D8B56D'],
          [318, 340, '#FAF7F0'],
        ].map(([x, y, c], i) => (
          <g key={i}>
            <circle cx={x as number} cy={y as number} r="8" fill={c as string} />
            <circle cx={(x as number) - 2.5} cy={(y as number) - 2.5} r="2.2" fill="#fff" opacity="0.55" />
          </g>
        ))}
        {/* Star */}
        <g className="animate-twinkle" style={{ transformOrigin: '260px 96px', transformBox: 'view-box' }}>
          <circle cx="260" cy="96" r="26" fill="#E5C98E" opacity="0.35" />
          <path d="M260 74 l6.5 15.5 16.8 1.3 -12.8 11 4 16.4 -14.5 -8.9 -14.5 8.9 4 -16.4 -12.8 -11 16.8 -1.3z" fill="#D8B56D" />
        </g>
      </g>

      {/* Gifts */}
      <MiniGift x={96} y={346} w={70} h={58} body="#A83245" lid="#C23B51" />
      <MiniGift x={120} y={300} w={44} h={40} body="#D8B56D" lid="#E5C98E" ribbon="#A83245" delay={0.6} />
      <MiniGift x={352} y={352} w={64} h={52} body="#164B38" lid="#2A6B50" delay={1.1} />
      <MiniGift x={410} y={378} w={40} h={28} body="#FAF7F0" lid="#EFE6D4" ribbon="#A83245" delay={1.8} />
      <MiniGift x={392} y={150} w={46} h={40} body="#A83245" lid="#C23B51" delay={0.3} />
      <MiniGift x={84} y={170} w={40} h={34} body="#164B38" lid="#2A6B50" delay={1.4} />

      {/* Stars */}
      {[
        [70, 96, 0],
        [450, 92, 0.8],
        [420, 260, 1.6],
        [96, 268, 2.2],
        [176, 60, 1.2],
        [360, 64, 2.6],
      ].map(([x, y, d], i) => (
        <path
          key={i}
          className="animate-twinkle"
          style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' }}
          d={`M${x} ${(y as number) - 8} L${(x as number) + 2} ${(y as number) - 2} L${(x as number) + 8} ${y} L${(x as number) + 2} ${(y as number) + 2} L${x} ${(y as number) + 8} L${(x as number) - 2} ${(y as number) + 2} L${(x as number) - 8} ${y} L${(x as number) - 2} ${(y as number) - 2} Z`}
          fill="#D8B56D"
        />
      ))}
      <ellipse cx="262" cy="412" rx="200" ry="12" fill="#164B38" opacity="0.08" />
    </svg>
  )
}

/** Small decorative sprig used in section corners and empty states. */
export function HollySprig({ className = '', size = 64 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <path d="M32 34 C 18 30, 10 18, 12 8 C 18 14, 22 12, 26 16 C 26 22, 32 24, 32 34 Z" fill="#1D5A42" />
      <path d="M32 34 C 46 30, 54 18, 52 8 C 46 14, 42 12, 38 16 C 38 22, 32 24, 32 34 Z" fill="#2A6B50" />
      <circle cx="28" cy="38" r="5" fill="#A83245" />
      <circle cx="37" cy="39" r="5" fill="#B93C52" />
      <circle cx="32" cy="45" r="5" fill="#A83245" />
      <circle cx="26.5" cy="36.5" r="1.4" fill="#fff" opacity="0.6" />
    </svg>
  )
}

export function OrnamentGarland({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 60" className={className} preserveAspectRatio="none" aria-hidden>
      <path d="M0 6 Q 100 46 200 10 T 400 6" stroke="#D8B56D" strokeWidth="2" fill="none" opacity="0.7" />
      {[
        [40, 22, '#A83245'],
        [110, 34, '#D8B56D'],
        [200, 12, '#164B38'],
        [290, 30, '#A83245'],
        [360, 16, '#D8B56D'],
      ].map(([x, y, c], i) => (
        <g key={i}>
          <line x1={x as number} y1={(y as number) - 8} x2={x as number} y2={(y as number) - 2} stroke="#A07C33" strokeWidth="2" />
          <circle cx={x as number} cy={(y as number) + 6} r="8" fill={c as string} />
        </g>
      ))}
    </svg>
  )
}

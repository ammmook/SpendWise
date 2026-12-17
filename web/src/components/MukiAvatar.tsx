// มุกิมันนี่ — the chat mascot: same pink blob family as the app's coin mascot, with big shiny eyes, blush and a coin hair-clip.
export type MukiMood = 'happy' | 'think' | 'wink'

const INK = '#14231c'

/** `full` adds arms, feet and a held coin (for the greeting); otherwise just the face (bubbles, buttons). */
export function MukiAvatar({ size = 40, mood = 'happy', full = false, className = '' }: { size?: number; mood?: MukiMood; full?: boolean; className?: string }) {
  const look = mood === 'think' ? -2.5 : 0 // pupils glance up while thinking
  return (
    <svg className={'muki ' + className} viewBox={full ? '0 0 120 128' : '4 6 112 104'} width={size} height={full ? size * (128 / 120) : size * (104 / 112)} aria-hidden="true">
      {full && (
        <g stroke={INK} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 70q-9 5 -8 17" fill="none" /><circle cx="8" cy="90" r="6.5" fill="#ffd23f" />
          <path d="M104 70q9 5 8 17" fill="none" /><circle cx="112" cy="90" r="6.5" fill="#ffd23f" />
          <rect x="38" y="100" width="14" height="14" rx="5.5" fill={INK} /><rect x="68" y="100" width="14" height="14" rx="5.5" fill={INK} />
        </g>
      )}
      <rect x="14" y="20" width="92" height="84" rx="32" fill="#ff6aa2" stroke={INK} strokeWidth="3.4" />
      <path d="M26 34q7 -8 19 -8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
      {/* coin hair-clip + sparkle */}
      <g transform="rotate(14 92 26)" stroke={INK} strokeWidth="3" strokeLinecap="round">
        <circle cx="92" cy="26" r="12.5" fill="#ffd23f" /><circle cx="92" cy="26" r="7" fill="none" strokeWidth="2.2" />
      </g>
      <path d="M17 14q0 6 6 6q-6 0 -6 6q0 -6 -6 -6q6 0 6 -6Z" fill="#fff" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      {/* eyes */}
      <g className="muki-eyes">
        <ellipse cx="42" cy="60" rx="6.8" ry="8.4" fill={INK} />
        {mood === 'wink'
          ? <path d="M68 61q7 -8 14 0" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
          : <ellipse cx="78" cy="60" rx="6.8" ry="8.4" fill={INK} />}
        <circle cx="44.4" cy={56.5 + look} r="2.7" fill="#fff" /><circle cx="40" cy={64 + look / 2} r="1.3" fill="#fff" />
        {mood !== 'wink' && <><circle cx="80.4" cy={56.5 + look} r="2.7" fill="#fff" /><circle cx="76" cy={64 + look / 2} r="1.3" fill="#fff" /></>}
      </g>
      <ellipse cx="29" cy="75" rx="8" ry="5" fill="#ffc2da" /><ellipse cx="91" cy="75" rx="8" ry="5" fill="#ffc2da" />
      {mood === 'think'
        ? <circle cx="60" cy="77" r="3.3" fill="none" stroke={INK} strokeWidth="3" />
        : <path d="M51 73q4.5 7 9 0q4.5 7 9 0" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />}
      {full && (
        <g transform="rotate(-10 106 112)" stroke={INK} strokeWidth="3" strokeLinecap="round">
          <circle cx="106" cy="112" r="11" fill="#ffd23f" /><circle cx="106" cy="112" r="6" fill="none" strokeWidth="2" />
        </g>
      )}
    </svg>
  )
}

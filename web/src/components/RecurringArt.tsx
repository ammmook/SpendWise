/** Illustration: a tear-off wall calendar with a "repeat" badge and empty date slots — the no-recurring-entries state. */
export function RecurringArt({ size = 160 }: { size?: number }) {
  return (
    <svg className="mk-illus" viewBox="0 0 200 200" width={size} height={size} role="img" aria-label="ยังไม่มีรายการประจำ">
      <ellipse cx="100" cy="178" rx="62" ry="9" fill="#14231c" opacity=".12" />
      {/* next month's page peeking out */}
      <rect x="50" y="44" width="108" height="128" rx="12" fill="#fff" stroke="#14231c" strokeWidth="3" transform="rotate(6 100 100)" />
      <path d="M68 150h52" stroke="#cfc6b2" strokeWidth="4" strokeLinecap="round" transform="rotate(6 100 100)" />
      <g transform="rotate(-5 100 100)">
        {/* page */}
        <rect x="42" y="36" width="116" height="132" rx="14" fill="#fff8e1" stroke="#14231c" strokeWidth="3" />
        {/* header band */}
        <path d="M42 70V50a14 14 0 0 1 14-14h88a14 14 0 0 1 14 14v20z" fill="#ff6aa2" stroke="#14231c" strokeWidth="3" strokeLinejoin="round" />
        <path d="M58 54h34" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        {/* binder rings */}
        <rect x="68" y="26" width="9" height="20" rx="4.5" fill="#fff" stroke="#14231c" strokeWidth="3" />
        <rect x="123" y="26" width="9" height="20" rx="4.5" fill="#fff" stroke="#14231c" strokeWidth="3" />
        {/* face */}
        <circle cx="86" cy="97" r="3.2" fill="#14231c" /><circle cx="114" cy="97" r="3.2" fill="#14231c" />
        <ellipse cx="78" cy="107" rx="5" ry="3" fill="#ff6aa2" opacity=".5" /><ellipse cx="122" cy="107" rx="5" ry="3" fill="#ff6aa2" opacity=".5" />
        <path d="M93 112q7 -5 14 0" fill="none" stroke="#14231c" strokeWidth="3" strokeLinecap="round" />
        {/* empty date slots */}
        {[64, 100, 136].map((x) => <circle key={x} cx={x} cy="144" r="9" fill="none" stroke="#b9ae92" strokeWidth="2.5" strokeDasharray="3.5 4.5" strokeLinecap="round" />)}
      </g>
      {/* repeat badge */}
      <circle cx="154" cy="46" r="19" fill="#ffd23f" stroke="#14231c" strokeWidth="3" />
      <g fill="none" stroke="#14231c" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M146.1 44.6A8 8 0 0 1 161.5 43.3" /><path d="M163 39l-1.5 4.4-4.6-1.4" />
        <path d="M161.9 47.4A8 8 0 0 1 146.5 48.7" /><path d="M145 53l1.5-4.4 4.6 1.4" />
      </g>
      <path d="M30 76l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#2ec4a0" stroke="#14231c" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

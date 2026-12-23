/** Illustration: a bank passbook (สมุดบัญชี) with a smiley, in the app's hard-outline style. Pass `empty` for the no-account version. */
export function PassbookArt({ size = 160, empty = false }: { size?: number; empty?: boolean }) {
  return (
    <svg className="mk-illus" viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={empty ? 'ยังไม่มีบัญชี' : 'สมุดบัญชี'}>
      <ellipse cx="100" cy="176" rx="64" ry="9" fill="#14231c" opacity=".12" />
      {/* pages peeking out */}
      <rect x="52" y="34" width="104" height="132" rx="10" fill="#fff" stroke="#14231c" strokeWidth="3" transform="rotate(5 100 100)" />
      <path d="M66 52h60M66 66h44" stroke="#cfc6b2" strokeWidth="4" strokeLinecap="round" transform="rotate(5 100 100)" />
      {/* cover */}
      <g transform="rotate(-6 100 100)">
        <rect x="46" y="28" width="108" height="140" rx="12" fill={empty ? '#ffe3ee' : '#ff6aa2'} stroke="#14231c" strokeWidth="3" />
        <rect x="46" y="28" width="22" height="140" rx="12" fill="#14231c" />
        <path d="M57 48v100" stroke="#fff" strokeWidth="2.5" strokeDasharray="2 8" strokeLinecap="round" />
        <rect x="80" y="44" width="62" height="22" rx="8" fill="#fff" stroke="#14231c" strokeWidth="2.5" />
        <path d="M88 55h30" stroke="#14231c" strokeWidth="3" strokeLinecap="round" />
        {/* face */}
        <circle cx="96" cy="104" r="3.2" fill="#14231c" /><circle cx="124" cy="104" r="3.2" fill="#14231c" />
        <ellipse cx="88" cy="114" rx="5" ry="3" fill="#ff6aa2" opacity={empty ? 0.5 : 0.9} /><ellipse cx="132" cy="114" rx="5" ry="3" fill="#ff6aa2" opacity={empty ? 0.5 : 0.9} />
        {empty
          ? <path d="M103 120q7 -5 14 0" fill="none" stroke="#14231c" strokeWidth="3" strokeLinecap="round" />
          : <path d="M102 116q8 8 16 0" fill="none" stroke="#14231c" strokeWidth="3" strokeLinecap="round" />}
        <path d="M80 142h60" stroke="#14231c" strokeWidth="3" strokeLinecap="round" opacity=".35" />
      </g>
      {/* coin / question mark */}
      <circle cx="152" cy="48" r="17" fill="#ffd23f" stroke="#14231c" strokeWidth="3" />
      {empty
        ? <text x="152" y="55" textAnchor="middle" fontSize="20" fontWeight="700" fill="#14231c" fontFamily="Kodchasan, sans-serif">?</text>
        : <text x="152" y="55" textAnchor="middle" fontSize="19" fontWeight="700" fill="#14231c" fontFamily="Kodchasan, sans-serif">฿</text>}
      <path d="M30 70l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#2ec4a0" stroke="#14231c" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

const books = import.meta.glob<string>('../assets/passbooks/*.webp', { eager: true, query: '?url', import: 'default' })

/** 3D passbook in the account's colour. */
export function PassbookIcon({ tone, size = 24 }: { tone: string; size?: number }) {
  return <img className="pb-ico" src={books[`../assets/passbooks/${tone}.webp`]} width={size} height={size} alt="" draggable={false} />
}

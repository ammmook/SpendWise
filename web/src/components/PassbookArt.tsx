const books = import.meta.glob<string>('../assets/passbooks/*.webp', { eager: true, query: '?url', import: 'default' })

/** 3D passbook in the account's colour. */
export function PassbookIcon({ tone, size = 24 }: { tone: string; size?: number }) {
  return <img className="pb-ico" src={books[`../assets/passbooks/${tone}.webp`]} width={size} height={size} alt="" draggable={false} />
}

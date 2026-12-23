import { useEffect, useState } from 'react'
import { Mukky, type Pose } from './Mukky'

/**
 * The Mukky standing on a yellow card. Tap it: it bounces, cheers and says one of `lines` in turn, then goes back after 2.6 s.
 * It also bounces when `on` changes (e.g. another day is picked). A worried Mukky talks but does not cheer.
 */
export function MukkyCheer({ pose, lines, on }: { pose: Pose; lines: string[]; on: string }) {
  const [taps, setTaps] = useState(0)
  const [moves, setMoves] = useState(0)
  const [talking, setTalking] = useState(false)
  const [seen, setSeen] = useState(on)
  if (seen !== on) { setSeen(on); setMoves(moves + 1); setTalking(false) }
  useEffect(() => {
    if (!talking) return
    const t = window.setTimeout(() => setTalking(false), 2600)
    return () => window.clearTimeout(t)
  }, [talking, taps])
  return (
    <>
      <span className="stk"><Mukky pose={talking && pose !== 'worry' ? 'cheer' : pose} move size={284} beat={taps + moves} /></span>
      <button type="button" className="poke" aria-label="แตะ Mukky" onClick={() => { setTaps(taps + 1); setTalking(true) }} />
      <span role="status">{talking && <span className="say" key={taps}>{lines[(taps - 1) % lines.length]}</span>}</span>
    </>
  )
}

import { animate } from 'motion/react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

const SLICES = 4 // pieces of the page that bend round the roll; more is smoother and costs more
const SECONDS = 0.78
const OVER = 0.74 // share of the time until the fold reaches the rings; after that the sheet drops behind them
const { PI, sin, tan, max, min } = Math

/**
 * A sheet of paper turning over the calendar's rings. The bottom edge rolls up along a slightly slanted fold, the blank
 * back passes over the rings, then falls behind them. `back` plays it the other way round, laying the sheet down.
 *
 * Everything is measured from the fold: above it the page is flat, `SLICES` thin copies of it are squeezed round the roll,
 * and past that only the blank back shows, mirrored across the fold.
 */
export function PageCurl({ back, onDone, children }: { back: boolean; onDone: () => void; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  done.current = onDone

  useLayoutEffect(() => {
    const el = root.current!
    const part = (c: string) => el.querySelector<HTMLElement>('.' + c)!
    const flat = part('curl-flat'), cast = part('curl-cast'), fold = part('curl-fold'), rear = part('curl-rear'), blank = part('curl-blank'), shade = part('curl-shade')
    const slices = [...el.querySelectorAll<HTMLElement>('.curl-slice')]
    const w = el.offsetWidth, len = el.offsetHeight

    const draw = (t: number) => {
      const p = min(1, t / OVER), drop = max(0, (t - OVER) / (1 - OVER))
      const f = len * (1 - p) ** 1.4 // where the page starts to bend
      const deg = drop ? 0 : 5 * sin(PI * p ** 0.6) // slant of the fold: the right side leads
      const r = len * (0.015 + 0.05 * sin(PI * p)) * (1 - drop) // radius of the roll
      const lean = max(0.001, drop ? 0.45 * (1 - drop ** 1.6) : 1 - 0.55 * p) // the back tips away from the viewer
      const wide = 1 + 0.035 * sin(PI * min(1, t * 1.1)) // nearer to the viewer, so a little larger
      const toFold = `rotate(${deg}deg) translateY(${-f}px)`
      const slope = tan((deg * PI) / 180) * w * 0.7

      el.style.zIndex = drop ? '1' : '3' // over the rings, then behind them
      flat.style.clipPath = `polygon(-20% -5%, 120% -5%, 120% ${f - slope + 0.5}px, -20% ${f + slope + 0.5}px)`
      fold.style.transform = `translateY(${f}px) rotate(${-deg}deg)`
      cast.style.transform = `translateY(${f}px) rotate(${-deg}deg) translateY(${r - 2}px)`
      cast.style.opacity = String(1 - drop)
      slices.forEach((s, k) => {
        const a = (PI / 2) * (k / SLICES), b = (PI / 2) * ((k + 1) / SLICES)
        const h = sin(b) - sin(a)
        s.style.transform = `translateY(${r * sin(a)}px)`
        s.style.height = `${r * h + 0.6}px`
        ;(s.firstElementChild as HTMLElement).style.transform = `scale(${wide}, ${h / (b - a)}) translateY(${-r * a}px) ${toFold}`
      })
      rear.style.transform = `translateY(${r}px) translateY(-100%)`
      blank.style.transform = `translateY(${rear.offsetHeight - r + PI * r * lean}px) scale(${wide}, ${-lean}) ${toFold}`
      shade.style.transform = `translateY(${f}px) rotate(${-deg}deg) translateY(${PI * r - r / lean}px)`
    }

    draw(back ? 1 : 0)
    const run = animate(0, 1, { duration: SECONDS, ease: back ? [0.3, 0, 0.5, 1] : 'linear', onUpdate: (t) => draw(back ? 1 - t : t), onComplete: () => done.current() })
    return () => run.stop()
  }, [back])

  return (
    <div className="curl" ref={root} aria-hidden="true" inert>
      <div className="curl-under"><div className="curl-cast" /></div>
      <div className="curl-flat">{children}</div>
      <div className="curl-fold">
        {Array.from({ length: SLICES }, (_, k) => (
          <div key={k} className="curl-slice"><div className="curl-page">{children}<i style={{ opacity: 0.02 + 0.16 * (k / SLICES) ** 2 }} /></div></div>
        ))}
        <div className="curl-rear"><div className="curl-page curl-blank"><div className="curl-shade" /></div></div>
      </div>
    </div>
  )
}

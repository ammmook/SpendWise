import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'

// urls only: a picture is downloaded when a Mukky using it is on screen
const urls = import.meta.glob<string>('../assets/mukky/*.webp', { eager: true, query: '?url', import: 'default' })
const url = (name: string) => urls[`../assets/mukky/${name}.webp`]

export type Pose = 'hero' | 'wave' | 'save' | 'cheer' | 'worry' | 'sleep' | 'hold' | 'mic'
  | 'face-smile' | 'face-joy' | 'face-wow' | 'face-sleep' | 'face-wink' | 'face-worry'
  | 'chat-hello' | 'chat-face' | 'chat-think' | 'chat-talk'

/** Two poses only exist as moving pictures; this is what stands in for them when still. */
const STILL: Partial<Record<Pose, Pose>> = { cheer: 'save', 'chat-talk': 'chat-face' }

/* A page dimmed behind a sheet stops moving. Every open sheet counts one; a Mukky is covered when more sheets are open than it sits inside. */
let openSheets = 0
const listeners = new Set<() => void>()
const change = (by: 1 | -1) => { openSheets += by; listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
const Depth = createContext(0)

export function useCoversPage(open: boolean) {
  useEffect(() => {
    if (!open) return
    change(1)
    return () => change(-1)
  }, [open])
}

export function SheetLayer({ children }: { children: React.ReactNode }) {
  return <Depth.Provider value={useContext(Depth) + 1}>{children}</Depth.Provider>
}

interface Props {
  pose: Pose
  /** Play the looping picture. Ignored when the device asks for less motion, or while a sheet covers this Mukky. */
  move?: boolean
  size: number
  alt?: string
  className?: string
  /** Squash and bounce when tapped. */
  pet?: boolean
  /** Any number that changes makes it bounce once, e.g. a count of typed digits. */
  beat?: number
}

export function Mukky({ pose, move = false, size, alt = '', className = '', pet = false, beat = 0 }: Props) {
  const covered = useSyncExternalStore(subscribe, () => openSheets) > useContext(Depth)
  const [taps, setTaps] = useState(0)
  const still = url(STILL[pose] ?? pose)
  const moving = move && !covered
  // two identical keyframes take turns, so the bounce restarts on every change
  const bounce = pet || beat ? ` pet b${(taps + beat) % 2}` : ''
  return (
    <picture className="mukky" onClick={pet ? () => setTaps((n) => n + 1) : undefined}>
      {moving && <source media="(prefers-reduced-motion: reduce)" srcSet={still} />}
      <img className={(className + bounce).trim()} src={moving ? url(`${pose}-move`) : still} width={size} height={size} alt={alt} draggable={false} />
    </picture>
  )
}

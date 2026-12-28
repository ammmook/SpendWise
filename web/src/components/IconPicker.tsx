import { useId, useMemo, useState } from 'react'
import { CATEGORY_ART, categoryArt, findIcons } from '../lib/categoryArt'
import { Ico } from './Ui'

/** Every category picture by group, with a search. Real radio buttons underneath, so the arrow keys move between them. */
export function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  const [q, setQ] = useState('')
  const name = useId()
  const groups = useMemo(() => findIcons(q), [q])
  return (
    <div className="ip">
      <div className="mk-search"><Ico n="search" size={22} />
        <input value={q} aria-label="ค้นหาไอคอน" placeholder="ค้นหา เช่น กาแฟ" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
        {q && <button type="button" className="clear" onClick={() => setQ('')} aria-label="ล้างคำค้น"><Ico n="x" size={18} /></button>}
      </div>
      <div className="ip-list" role="radiogroup" aria-label="ไอคอน">
        {groups.map((g) => (
          <section key={g.group}>
            <h3>{g.label}</h3>
            <div className="ip-grid">
              {g.icons.map((id) => (
                <label key={id} className="ip-ic" title={CATEGORY_ART[id].name}>
                  <input type="radio" name={name} checked={id === value} aria-label={CATEGORY_ART[id].name} onChange={() => onChange(id)} />
                  <img src={categoryArt(id).src} width={60} height={60} loading="lazy" alt="" draggable={false} />
                </label>
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 && <p className="muted">ไม่พบไอคอนนี้ ลองคำอื่นดูนะ</p>}
      </div>
    </div>
  )
}

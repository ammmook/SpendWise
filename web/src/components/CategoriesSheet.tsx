import { useEffect, useRef, useState } from 'react'
import { MAX_CUSTOM_CATEGORIES, useCategories } from '../lib/categories'
import type { CategoryDraft, CategoryFull, Kind } from '../lib/types'
import { IconPicker } from './IconPicker'
import { Mukky } from './Mukky'
import { Sheet } from './Sheet'
import { CatIcon, Field, Ico, Seg } from './Ui'

const KINDS = [['expense', 'รายจ่าย'], ['income', 'รายรับ']] as const
/** Two defaults feed a number elsewhere in the app, whatever they are called. */
const COUNTED: Record<string, string> = { food: 'อาหารเฉลี่ย/วัน', saving: 'ยอดเงินออม' }

function CategoryForm({ cat, kind: startKind, busy, onSave, onReset, onDelete, onBack }: {
  cat: CategoryFull | null; kind: Kind; busy: boolean
  onSave: (d: CategoryDraft) => void; onReset: () => void; onDelete: () => void; onBack: () => void
}) {
  const [name, setName] = useState(cat?.name ?? '')
  const [icon, setIcon] = useState(cat?.icon ?? 'other')
  const [kind, setKind] = useState<Kind>(cat?.kind ?? startKind)
  const top = useRef<HTMLFormElement>(null)
  useEffect(() => { top.current?.closest('.sheet')?.scrollTo?.(0, 0) }, []) // the list may have been scrolled down
  const trimmed = name.trim()
  const same = !!cat && trimmed === cat.name && icon === cat.icon
  return (
    <form ref={top} className="sheet-body" onSubmit={(e) => { e.preventDefault(); if (trimmed && !same && !busy) onSave({ name: trimmed, kind, icon }) }}>
      <div className="voice-head">
        <button type="button" className="mk-iconbtn" onClick={onBack} aria-label="กลับ"><Ico n="left" size={22} /></button>
        <h2 className="title" style={{ margin: 0 }}>{cat ? 'แก้หมวด' : 'เพิ่มหมวด'}</h2>
      </div>
      <div className="duo">
        <div className="form-col">
          <div className="cat-show"><CatIcon k={icon} size={148} title="" /></div>
          {!cat && <Seg label="ประเภท" value={kind} onChange={setKind} options={KINDS} />}
          <Field label="ชื่อหมวด" id="cat-name" help={cat && COUNTED[cat.key] ? `หมวดนี้ใช้คำนวณ “${COUNTED[cat.key]}” เสมอ แม้เปลี่ยนชื่อ ถ้าจะจดเรื่องอื่น สร้างหมวดใหม่ดีกว่านะ` : undefined}>
            <div className="mk-input"><input id="cat-name" value={name} maxLength={24} autoComplete="off" placeholder="เช่น ค่าแมว" onChange={(e) => setName(e.target.value)} /></div>
          </Field>
        </div>
        <Field label="เลือกไอคอน"><IconPicker value={icon} onChange={setIcon} /></Field>
      </div>
      <div className="add-acts">
        <button className="mk-btn wide" type="submit" disabled={!trimmed || same || busy}>บันทึกเลย</button>
        {cat?.edited && <button className="mk-btn soft wide" type="button" disabled={busy} onClick={onReset}>คืนค่าเดิม</button>}
        {cat?.custom && <button className="mk-btn stop wide" type="button" disabled={busy} onClick={onDelete}>ลบหมวดนี้</button>}
      </div>
    </form>
  )
}

/** Asks before deleting. When the category still has entries it turns into "where should they go?". */
function DeleteCategory({ cat, others, busy, onRemove, onDone, onBack }: {
  cat: CategoryFull; others: CategoryFull[]; busy: boolean
  onRemove: (moveTo?: string) => Promise<boolean>; onDone: () => void; onBack: () => void
}) {
  const [move, setMove] = useState(false)
  const [to, setTo] = useState('')
  const go = () => onRemove(to || undefined).then((gone) => (gone ? onDone() : setMove(true)), () => {})
  return (
    <div className="sheet-body confirm keep-x" role="alertdialog" aria-label={`ยืนยันลบหมวด ${cat.name}`}>
      {!move && <Mukky pose="face-worry" move size={132} />}
      <h2 className="title" style={{ margin: 0 }}>{move ? 'ย้ายรายการไปหมวดไหนดี?' : `ลบหมวด “${cat.name}” ใช่ไหม?`}</h2>
      <p className="muted" style={{ margin: 0 }}>{move ? `“${cat.name}” ยังมีรายการอยู่ รายการทั้งหมดและรายการประจำจะย้ายไปหมวดที่เลือก แล้วหมวดนี้จะถูกลบ` : 'ถ้ามีรายการอยู่ในหมวดนี้ จะให้เลือกหมวดที่จะย้ายไปก่อน'}</p>
      {move && (
        <div className="mk-cats cat-move">
          {others.map((c) => (
            <button type="button" key={c.id} className={'mk-cat' + (to === c.id ? ' on' : '')} aria-pressed={to === c.id} onClick={() => setTo(c.id)}><CatIcon k={c.icon} size={64} title="" />{c.name}</button>
          ))}
        </div>
      )}
      <div className="ask-btns">
        <button type="button" className="mk-btn soft" autoFocus onClick={onBack}>ยกเลิก</button>
        <button type="button" className="mk-btn danger" disabled={busy || (move && !to)} onClick={go}>{move ? 'ย้ายแล้วลบ' : 'ลบ'}</button>
      </div>
    </div>
  )
}

/** Manage categories: rename and re-picture the defaults, add, change and delete your own. */
export function CategoriesSheet({ open, onClose, startKind = 'expense', onCreated }: {
  open: boolean; onClose: () => void; startKind?: Kind
  /** Called with a new category instead of going back to the list (the add page picks it straight away). */
  onCreated?: (c: CategoryFull) => void
}) {
  const { categories, full, saving, add, update, reset, remove } = useCategories()
  const [kind, setKind] = useState<Kind>(startKind)
  const [mode, setMode] = useState<'list' | 'new' | string>('list') // string = id of the category being edited
  const [ask, setAsk] = useState(false)
  useEffect(() => { if (open) { setKind(startKind); setMode('list'); setAsk(false) } }, [open, startKind])
  const cat = categories.find((c) => c.id === mode) ?? null
  const list = () => { setAsk(false); setMode('list') }
  const quiet = () => {} // the toast has said what went wrong; stay on the form

  if (open && cat && ask) return (
    <Sheet open={open} onClose={onClose} title="ลบหมวด">
      <DeleteCategory cat={cat} others={categories.filter((c) => c.kind === cat.kind && c.id !== cat.id)} busy={saving}
        onRemove={(to) => remove(cat.id, to)} onDone={list} onBack={() => setAsk(false)} />
    </Sheet>
  )
  if (open && (mode === 'new' || cat)) return (
    <Sheet open={open} onClose={onClose} title={cat ? 'แก้หมวด' : 'เพิ่มหมวด'} kind="wide">
      <CategoryForm key={mode} cat={cat} kind={kind} busy={saving} onBack={list} onDelete={() => setAsk(true)}
        onReset={() => reset(cat!.id).then(list, quiet)}
        onSave={(d) => {
          if (cat) update(cat.id, { ...(d.name !== cat.name ? { name: d.name } : {}), ...(d.icon !== cat.icon ? { icon: d.icon } : {}) }).then(list, quiet)
          else add(d).then((c) => { if (onCreated) onCreated(c); else { setKind(c.kind); list() } }, quiet)
        }} />
    </Sheet>
  )
  return (
    <Sheet open={open} onClose={onClose} title="หมวดหมู่ของฉัน" kind="mid">
      <div className="sheet-body">
        <div>
          <h2 className="title" style={{ margin: 0 }}>หมวดหมู่ของฉัน</h2>
          <p className="muted" style={{ margin: '2px 0 0' }}>แตะหมวดเพื่อเปลี่ยนชื่อหรือไอคอน คนอื่นไม่เห็นที่คุณปรับ</p>
        </div>
        <Seg label="ประเภท" value={kind} onChange={setKind} options={KINDS} />
        <button type="button" className="mk-btn wide" disabled={full} onClick={() => setMode('new')}><Ico n="plus" size={22} />{full ? `สร้างเองครบ ${MAX_CUSTOM_CATEGORIES} หมวดแล้ว` : 'เพิ่มหมวด'}</button>
        <ul className="rc-list">
          {categories.filter((c) => c.kind === kind).map((c) => (
            <li key={c.id}>
              <button type="button" className="rc-item" onClick={() => setMode(c.id)} aria-label={`แก้หมวด ${c.name}`}>
                <CatIcon k={c.icon} size={52} tile title="" />
                <span className="t"><b>{c.name}</b>{(c.custom || c.edited) && <small>{c.custom ? 'สร้างเอง' : 'ปรับแล้ว'}</small>}</span>
                <Ico n="right" size={18} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  )
}

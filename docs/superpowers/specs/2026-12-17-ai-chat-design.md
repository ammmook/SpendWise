# แชทบอทวางแผนเงิน (AI Chat) — Design

สถานะ: **รออนุมัติ** (ยังไม่มีโค้ดผลิตภัณฑ์ใดถูกเขียน)

## เจตนา
ผู้ใช้อยากคุยกับ AI ฟรีเพื่อวางแผนเงิน เช่น "ถ้าเดือนหน้าฉัน… จะเป็นยังไง" โดย AI เห็นข้อมูลการใช้จ่าย การออม และแผนออม/เงินเดือนของ **ผู้ใช้คนนั้นคนเดียว**. แชทต้อง **ไม่ถูกเก็บลง database และไม่จำข้ามครั้ง** (ปิดหน้า/รีเฟรชแล้วหาย).

## เป้าหมาย / ไม่ใช่เป้าหมาย
- เป้าหมาย: ถามแนว what-if ได้, ตอบไทยกันเอง, เห็นตัวเลขจริงของผู้ใช้, ฟรี, ไม่เก็บอะไรถาวร
- ไม่ใช่เป้าหมาย: AI แก้/เพิ่มรายการแทนผู้ใช้, tool calling, เก็บประวัติ, ใช้ในโหมดเดโม
- Anti-goal: ตัวเลขผิดแต่ดูมั่นใจ; key หลุดไปฝั่ง browser; ข้อความแชทโผล่ใน log/DB

## แนวทางที่เลือก (A)
เว็บสรุปข้อมูลเป็นข้อความสั้น (ตัวเลขที่คำนวณแล้ว) แนบไปกับประวัติแชท → `POST /api/v1/chat` → server ต่อ Gemini (free) → สตรีมข้อความกลับ.
ที่ไม่เลือก: B (AI เรียก tool เอง: ซับซ้อน เปลืองโควตา โมเดลฟรีไม่เสถียร), C (เว็บคำนวณทุกสถานการณ์: ถามได้แค่แบบที่เขียนไว้).
ข้อตัดสินใจของผู้ใช้: เลือก A; ลงมือเรียง frontend → backend/API → AI → test → end.

## ส่วนที่ 1 — Frontend (เฟสแรก)

**ไฟล์ใหม่ (`web/src/`)**
- `lib/chatContext.ts` — ฟังก์ชันบริสุทธิ์ `buildChatContext(input): string` รับข้อมูลที่ดึงแล้ว (profile, summary 3 เดือน, accounts, recurring) คืนสรุปภาษาไทยแบบกระชับ + `planSalary()` ที่มีอยู่แล้ว. ตัวเลขทั้งหมดคำนวณฝั่งเว็บ AI ไม่ต้องคิดเลขเอง
- `lib/chatApi.ts` — `streamChat(messages, context, onChunk, signal)` เรียก `POST {VITE_API_URL}/api/v1/chat` ด้วย Bearer เดียวกับ `realApi` อ่านสตรีมด้วย `fetch` + `ReadableStream`; ยกเลิกได้ด้วย `AbortController`
- `lib/useChat.ts` — hook เก็บ `messages` ใน `useState` เท่านั้น (ไม่แตะ localStorage/sessionStorage/react-query cache): `send`, `stop`, `reset`, สถานะ `idle|loading|streaming|error`, ตัดเหลือ 10 ข้อความล่างสุดตอนส่ง
- `components/ChatSheet.tsx` — ใช้ `Sheet` เดิม (bottom sheet บนมือถือ, dialog บนเดสก์ท็อป) ประกอบด้วยรายการข้อความ, ช่องพิมพ์, ปุ่มส่ง/หยุด, ปุ่ม "เริ่มคุยใหม่", แชทชิป (ข้อความตัวอย่าง), ข้อความเล็ก "แชทนี้ไม่ถูกบันทึก ปิดแล้วหายหมด · AI ไม่ใช่นักวางแผนการเงินมืออาชีพ"
- `components/ChatFab.tsx` — ปุ่มลอยเปิดแชท (วางใน `Shell.tsx` ข้าง FAB เพิ่มรายการ; บนเดสก์ท็อปเป็นปุ่มใน sidebar)
- สไตล์ใน `styles/` ตาม token/คลาส `mk-*` เดิม

**พฤติกรรม**
- เปิดแชท → ดึง `me`, `summary` (เดือนนี้ + 2 เดือนก่อน), `accounts`, `recurring` ผ่าน react-query (ใช้ cache เดิมถ้ามี) แล้วสร้าง context ครั้งเดียวต่อการเปิด; ส่งใหม่เมื่อเริ่มคุยใหม่
- โหมดเดโม (`isDemo`): ไม่แสดง FAB; (ถ้าเข้าตรง) แสดงข้อความ "ต้องเชื่อมต่อ backend ก่อนถึงจะใช้แชทได้"
- สตรีมข้อความทีละส่วนพร้อม typing indicator; ตัวหนา/รายการแบบเรียบง่าย (render เป็น text + ขึ้นบรรทัดใหม่, ไม่เพิ่ม markdown lib ในรอบแรก)
- Error ที่เป็นมิตร: โควตาหมด (429) → "วันนี้ AI ฟรีใช้เต็มโควตาแล้ว ลองใหม่ภายหลัง"; ออฟไลน์/ล้มเหลว → ปุ่มลองใหม่
- Accessibility: `aria-live="polite"` บนรายการข้อความ, โฟกัสช่องพิมพ์ตอนเปิด, ปิดด้วย Esc (Sheet ทำให้แล้ว), เคารพ reduced-motion

**ชิปตัวอย่าง:** "ถ้าเดือนหน้าอยากออม 5,000 ต้องลดอะไร?", "เดือนนี้ใช้เกินหมวดไหน?", "แบ่งเงินเดือนยังไงดี?"

## ส่วนที่ 2 — Backend / API
- `POST /api/v1/chat` ใต้กลุ่ม auth เดิม; body `{ messages: [{role: 'user'|'assistant', content}], context }`
- validate: ≤ 10 ข้อความ, ความยาวรวมจำกัด (เช่น 8,000 ตัวอักษร), context ≤ ~4,000 ตัวอักษร
- **ไม่แตะ DB, ไม่ log เนื้อหา** (log แค่ status/ระยะเวลา); ปิด body logging ของ gin สำหรับ route นี้
- rate limit ต่อ user (in-memory, ~20 ข้อความ/นาที) → 429 พร้อมข้อความไทย
- config ใหม่: `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `AI_MODEL` (default Gemini Flash) ใน `config.go`, `.env.example`, `render.yaml`
- CORS: ไม่ต้องเปลี่ยน (POST/Authorization/Content-Type อนุญาตอยู่แล้ว)

## ส่วนที่ 3 — AI
- แพ็กเกจ `internal/ai`: interface `Provider { Stream(ctx, system, messages) (<-chan string, error) }` + implement Gemini (REST `streamGenerateContent`) เพื่อสลับ provider ภายหลังได้
- system prompt (ไทย): บทบาทผู้ช่วยวางแผนเงิน, ใช้ตัวเลขใน context เท่านั้น ห้ามเดาตัวเลขที่ไม่มี, แสดงวิธีคิดสั้นๆ, ถ้าข้อมูลไม่พอให้บอก, ไม่ให้คำแนะนำลงทุนรายตัว, มีคำเตือนสั้นๆ
- ส่ง context ในรูป system/ข้อความแรก ไม่ปนกับข้อความผู้ใช้ (ลด prompt injection จากชื่อรายการ: ชื่อรายการถูกครอบเป็นข้อมูลและตัดความยาว)

## ส่วนที่ 4 — Test
- Frontend (vitest): `buildChatContext` (เดือนว่าง, ไม่มีเงินเดือน, หลายบัญชี), `useChat` (ส่ง/ตัดเหลือ 10/reset/stop/ข้อผิดพลาด), `ChatSheet` render + a11y พื้นฐาน, ยืนยันว่าไม่มีการเขียน storage
- Backend (go test): validation, rate limit, controller ด้วย fake `Provider` (สตรีม/ข้อผิดพลาด/429), ยืนยันว่า route ไม่เรียก Store
- Provider Gemini: ทดสอบด้วย httptest server จำลอง
- ทดสอบมือจริง 1 รอบด้วย key จริงก่อนปิดงาน

## ส่วนที่ 5 — End (ส่งมอบ)
- อัปเดต `README.md` (วิธีตั้ง `GEMINI_API_KEY`, ข้อจำกัดโควตา, เรื่องความเป็นส่วนตัว)
- ตั้ง env บน Render; ตรวจ CSP/CORS ของ production
- verify ในเบราว์เซอร์: มือถือ + เดสก์ท็อป, สตรีม, ปิดแล้วหาย, ไม่มี request/DB write อื่น

## ข้อจำกัดที่ผู้ใช้รับทราบ
- ต้องสมัคร API key ฟรี (Google AI Studio) เอง
- ข้อมูลสรุปการเงินถูกส่งไป Google; free tier อาจถูกใช้ปรับปรุงโมเดล (ผู้ใช้ยังไม่ได้ตอบว่ารับได้ไหม — **ต้องยืนยันก่อนเฟส AI**)
- ใช้ไม่ได้ในโหมดเดโม

## การตัดสินใจของผู้สร้าง (แก้ได้)
Gemini Flash เป็นค่าเริ่มต้น · 10 ข้อความล่าสุด · rate limit 20/นาที · ไม่เพิ่ม markdown library · สตรีมเป็น text ธรรมดา (ไม่ใช้ SSE format)

## ลำดับลงมือ
1) Frontend ทั้งหมด (ใช้ mock `streamChat` ก่อนเพื่อดู/ทดสอบ UI) → 2) Backend + endpoint (fake provider) → 3) Gemini provider + prompt → 4) Test ครบ → 5) End

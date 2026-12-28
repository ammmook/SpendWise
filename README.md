# Mukky Money

แอปจดรายรับ-รายจ่าย (mobile first) — React + Go (MVC) + Supabase PostgreSQL

```
web/      React + Vite + TS, motion, TanStack Query, PWA
server/   Go + Gin — MVC: models (DB) · views (JSON) · controllers · routes · middleware
```

## รันแบบทดลอง (ไม่ต้องมี backend)
```
cd web && npm i && npm run dev
```
ปล่อย `VITE_*` ว่างไว้ → โหมดเดโม ข้อมูลเก็บใน localStorage (login: `mukky@example.com` / `mukky1234`)

## รันของจริง
1. Supabase: สร้างโปรเจกต์ (ไม่ต้องรัน SQL เอง)
2. `server/.env` (ดู `.env.example`) → `cd server && go run ./cmd/api` — API จะ apply migration ทั้งหมด ให้เองทุกครั้งที่เริ่ม (รันซ้ำได้ปลอดภัย) หรือใช้ `-migrate` เพื่อ apply แล้วออก
3. `web/.env.local` → `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## API (`/api/v1`, Bearer = Supabase JWT)
`GET /me` `PATCH /me` · `GET|POST /categories` `PATCH|DELETE /categories/:id` `POST /categories/:id/reset` (ชื่อ/รูปที่แก้เป็นของผู้ใช้คนนั้น; ลบหมวดที่มีรายการต้องส่ง `?moveTo=<id>`) · `GET|POST /transactions` `PATCH|DELETE /transactions/:id` ·
`GET /days/:date` · `GET /summary?month=YYYY-MM` · `GET /export?month=YYYY-MM` (xlsx) ·
`POST /chat` (แชท AI, สตรีมข้อความ — ดูหัวข้อด้านล่าง)

ตอน `APP_ENV=development` ใช้ `Authorization: Bearer dev-<uuid>` ได้เพื่อทดสอบโดยไม่ต้องมี Supabase (ปิดอัตโนมัติใน production)

## ทดสอบ
`cd server && go test ./...` · `cd web && npm test`

เทสต์ SQL ของหมวดหมู่จะถูกข้าม ถ้าไม่ตั้ง `TEST_DATABASE_URL` เป็น Postgres เปล่าในเครื่อง (ห้ามใช้ฐานจริง; เทสต์รับเฉพาะ localhost)

## แชท AI วางแผนเงิน
ปุ่มแชท "มุกิมันนี่" (มุมจอบนมือถือ / ใน sidebar บนเดสก์ท็อป) คุยกับ Gemini (ฟรี) เรื่อง "ถ้าเดือนหน้า…" โดย AI เห็นสรุปรายรับรายจ่าย 3 เดือน เงินออม แผน 50/30/20 ยอดบัญชี และรายการประจำของผู้ใช้คนนั้น

- **ไม่เก็บแชท:** ประวัติอยู่ใน state ของหน้าเว็บเท่านั้น ปิดแล้วหาย; `POST /chat` ไม่แตะ database และไม่ log เนื้อหา
- **ตั้งค่า:** สมัคร key ฟรีที่ Google AI Studio แล้วใส่ใน `server/.env` (บน Render ใส่ใน dashboard)
  ```
  AI_PROVIDER=gemini
  GEMINI_API_KEY=...
  AI_MODEL=gemini-flash-lite-latest   # เปลี่ยนได้ถ้าโมเดลนี้ใช้กับ key ของคุณไม่ได้
  ```
  ตอน dev ใช้ `AI_PROVIDER=echo` ทดลองได้โดยไม่ต้องมี key (AI ตอบทวนคำถาม)
- **ความเป็นส่วนตัว:** สรุปข้อมูลการเงินถูกส่งไป Google ทุกข้อความ และ free tier ของ Google อาจใช้ข้อมูลปรับปรุงโมเดล
- **ข้อจำกัด:** ใช้ไม่ได้ในโหมดเดโม (ไม่มี backend เก็บ key); จำกัด 20 ข้อความ/นาที/คน; โควตาฟรีหมด → แจ้ง "ลองใหม่ภายหลัง"

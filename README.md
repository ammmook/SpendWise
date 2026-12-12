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
1. Supabase: สร้างโปรเจกต์ แล้วรัน `server/internal/database/migrations/001_init.sql` ใน SQL editor
2. `server/.env` (ดู `.env.example`) → `cd server && go run ./cmd/api` (ใช้ `-migrate` เพื่อ apply SQL)
3. `web/.env.local` → `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## API (`/api/v1`, Bearer = Supabase JWT)
`GET /me` `PATCH /me` · `GET /categories` · `GET|POST /transactions` `PATCH|DELETE /transactions/:id` ·
`GET /days/:date` · `GET /summary?month=YYYY-MM` · `GET /export?month=YYYY-MM` (xlsx)

ตอน `APP_ENV=development` ใช้ `Authorization: Bearer dev-<uuid>` ได้เพื่อทดสอบโดยไม่ต้องมี Supabase (ปิดอัตโนมัติใน production)

## ทดสอบ
`cd server && go test ./...` · `cd web && npm test`

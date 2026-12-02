# CareQueue+

ต้นแบบ Frontend ระบบนัดหมายแพทย์และบริหารจัดการคิวโรงพยาบาล รองรับการเชื่อมต่อ Local AI ภายในโรงพยาบาล (On-Premises)

**Stack:** React 18 + Vite 5 · Tailwind CSS 3 · Framer Motion 11 · React Router 6 · lucide-react

## เริ่มต้นใช้งาน

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # สร้างไฟล์ใน dist/
npm run preview  # ทดสอบ build จริง http://localhost:4173
```

## Deploy

เป็น Single-Page App แบบ static: อัปโหลดโฟลเดอร์ `dist/` ไปยัง static host ใดก็ได้

- **Vercel:** มี `vercel.json` (rewrite ทุก path ไป `index.html`) — Framework preset: Vite
- **Netlify / Cloudflare Pages:** มี `public/_redirects` — Build command `npm run build`, output `dist`
- **Nginx:** `try_files $uri /index.html;`

## เส้นทางและสิทธิ์ (Role-Based Routing)

| แท็บ Login | การยืนยันตัวตน | ปลายทาง | role |
|---|---|---|---|
| ผู้ป่วย (ค่าเริ่มต้น) | เบอร์มือถือ + OTP 6 หลัก / LINE Login / ลงทะเบียนใหม่ | `/patient/dashboard` | `patient` |
| แพทย์ | อีเมลองค์กร หรือ ว.xxxxx + รหัสผ่าน | `/doctor/dashboard` | `doctor` |
| ผู้ดูแลระบบ | อีเมลเจ้าหน้าที่ + รหัสผ่าน | `/admin/staff-management` | `admin` |

`ProtectedRoute` ส่งผู้ใช้กลับหน้าหลักของ role ตนเองหากเข้าหน้าที่ไม่มีสิทธิ์ (แอดมินเข้า `/doctor/dashboard` ได้เพื่อจัดตารางแพทย์)

> **ต้นแบบ:** ยังไม่มี Identity Provider จริง — ตรวจสอบเฉพาะรูปแบบข้อมูล OTP ถูกสร้างในเบราว์เซอร์และแสดงใน toast (ไม่มี SMS gateway) เมื่อเชื่อม Backend ให้แทนที่ `src/lib/useOtp.js` และ `login()` ใน `src/context/AuthContext.jsx`

## โครงสร้างโปรเจกต์

```
src/
  schemas/mockEntities.js      # Single-Persona: mockPatient, mockDoctor, mockAdmin (บทบาทละ 1 คน)
  services/localAiConnector.js # ตั้งค่า/ทดสอบ/สตรีม Local AI + Ingestion & Output schema
  context/                     # Language (TH/EN), Toast, CareStore (ข้อมูล+LocalStorage), Auth, Ai
  components/                  # Liquid Glass UI: Modal, Navbar, Bell, LanguageSwitcher, ShareButton, ...
  components/patient/          # ค้นหาแพทย์, ปฏิทิน, จองคิว, คิวสด, ประวัติ
  components/doctor/           # แผงคิว, Pre-visit + AI summary, ตารางออกตรวจ
  pages/                       # Login, Register, PatientDashboard, DoctorDashboard, AdminStaffManagement
  i18n/translations.js         # ข้อความ TH/EN ทั้งหมด
```

## ข้อมูลและการบันทึก

- ข้อมูลทั้งหมดเก็บใน `localStorage` (คีย์ `cq_*`) ไม่หายเมื่อรีเฟรช และซิงก์ข้ามแท็บ — แพทย์เปลี่ยนสถานะคิวในแท็บหนึ่ง หน้าจอผู้ป่วยอีกแท็บอัปเดตทันที
- ทุกฟอร์มที่จะส่ง Backend เรียก `submitPayload()` (`src/lib/payloadLog.js`) ซึ่งตอนนี้ log JSON ลง console — ลงทะเบียนผู้ป่วย, ข้อมูลสุขภาพ, จอง/เลื่อน/ยกเลิกนัด, เพิ่มบุคลากร ล้วนแนบ `pdpa_accepted: true`
- รหัสผ่านไม่ถูกบันทึกลง LocalStorage และถูกปิดบังใน payload log
- ล้างข้อมูลทดลอง: `localStorage` → ลบคีย์ที่ขึ้นต้นด้วย `cq_`

## Local AI

กดปุ่มสถานะ AI บน Navbar (ทุกหน้า) เพื่อเปิดหน้าต่างตั้งค่า

| โหมด | Endpoint เริ่มต้น | ทดสอบการเชื่อมต่อ | สรุปทางคลินิก |
|---|---|---|---|
| Offline / Demo (ค่าเริ่มต้น) | — | จำลอง Pending / Loading / Online | ไม่สร้างผล AI ปลอม |
| Ollama | `http://localhost:11434` | `GET /api/tags` | `POST /api/chat` (stream, `format: json`) |
| LM Studio / vLLM / llama.cpp | `http://localhost:1234/v1` | `GET /models` | `POST /chat/completions` (SSE stream) |
| Hospital Backend API | `http://localhost:8000/api/v1` | `GET /ai/models` | `POST /ai/clinical-summary` body `{ model, input }` |

ค่าเริ่มต้นอ่านจาก `.env` (`VITE_LOCAL_AI_ENDPOINT`, `VITE_API_BASE_URL` — ดู `.env.example`) และค่าที่บันทึกใน Modal จะ Override API Key (ถ้ามี) เก็บใน `sessionStorage` ของแท็บเท่านั้น

**CORS:** Ollama ต้องตั้ง `OLLAMA_ORIGINS="*"` · LM Studio ต้องเปิด *Enable CORS* ในแท็บ Developer / Local Server
**HTTPS:** ถ้าเว็บ deploy บน HTTPS เบราว์เซอร์อนุญาต `http://localhost` แต่จะบล็อก `http://<IP ใน LAN>` (mixed content) — ให้เปิด AI server ผ่าน HTTPS หรือ host เว็บภายในเครือข่าย

Input (ส่งให้ AI):
```json
{ "patient_hn": "HN-69001", "age_and_gender": "42 / ชาย", "chief_complaint": "...", "duration": "...",
  "drug_allergies": ["Penicillin"], "chronic_diseases": ["ความดันโลหิตสูง"] }
```
Output (AI ต้องส่งกลับ; `normalizeOutput()` ตรวจสอบให้):
```json
{ "clinical_summary": "...", "urgency_level": "Normal | Urgent | Emergency",
  "recommended_department": "...", "allergy_warning": "..." }
```

**On-Premises Privacy Rule:** คำขอทั้งหมดไปยัง Endpoint ที่ทีมตั้งเท่านั้น ไม่มีการส่งข้อมูลเวชระเบียนไปยัง Cloud ภายนอก

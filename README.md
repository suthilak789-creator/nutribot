# 🥗 NutriBot LINE OA

ส่งรูปฉลากอาหาร → Claude AI วิเคราะห์ → บันทึก DB → สรุปก่อนนอน 21:00

## ขั้นตอนติดตั้ง (ทำตามลำดับ)

### ขั้นที่ 1 — Supabase (Database)
1. สมัครที่ https://supabase.com → New Project
2. ไป SQL Editor → วาง scripts/setup-db.sql → Run
3. ไป Settings → API → เก็บ Project URL และ service_role key

### ขั้นที่ 2 — LINE Official Account
1. ไป https://developers.line.biz → Create Provider
2. Create Channel → เลือก Messaging API
3. ไป Messaging API tab → เก็บ Channel Secret และ Channel Access Token
4. ปิด Auto-reply messages

### ขั้นที่ 3 — Anthropic API Key
1. ไป https://console.anthropic.com → API Keys → Create Key
2. เก็บ key ไว้

### ขั้นที่ 4 — Deploy บน Railway
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```
4. ไป Railway Dashboard → Variables → เพิ่มทุกค่าจาก .env.example
5. เอา URL ของ Railway (https://xxx.railway.app)

### ขั้นที่ 5 — เชื่อม LINE Webhook
1. ไป LINE Developers → Messaging API → Webhook URL
2. ใส่: https://xxx.railway.app/webhook
3. กด Verify → ✅ เสร็จ!

## การใช้งาน
- ส่งรูปฉลากอาหาร → วิเคราะห์ทันที
- พิมพ์ "สรุป" → ดูสรุปวันนี้
- 21:00 ทุกวัน → ระบบส่งสรุปให้อัตโนมัติ

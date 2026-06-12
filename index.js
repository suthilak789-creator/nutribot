require('dotenv').config();
const express = require('express');
const { middleware, Client } = require('@line/bot-sdk');
const { handleImage } = require('./handlers/image');
const { handleSummary } = require('./handlers/summary');
const { startCron } = require('./handlers/cron');
const { upsertUser } = require('./handlers/db');

const app = express();

const lineConfig = {
  channelSecret: process.env.LINE_CHANNEL_SECRET,
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
};
const client = new Client(lineConfig);

// Health check
app.get('/', (req, res) => res.json({ status: 'NutriBot running 🥗' }));

// LINE Webhook
app.post('/webhook', middleware(lineConfig), async (req, res) => {
  // ต้องตอบ 200 ทันทีก่อน ไม่งั้น LINE จะ timeout
  res.sendStatus(200);

  await Promise.all(req.body.events.map(event => handleEvent(event)));
});

async function handleEvent(event) {
  if (event.type !== 'message') return;

  const userId = event.source.userId;

  try {
    // บันทึก / อัปเดตข้อมูลผู้ใช้
    await upsertUser(userId, client);

    if (event.message.type === 'image') {
      // ผู้ใช้ส่งรูปฉลากอาหาร
      await handleImage(event, client);

    } else if (event.message.type === 'text') {
      const text = event.message.text.trim().toLowerCase();

      if (text.includes('สรุป') || text === 'summary' || text === 'รายงาน') {
        await handleSummary(userId, client, event.replyToken);

      } else if (text === 'help' || text === 'ช่วยเหลือ' || text === '?') {
        await client.replyMessage(event.replyToken, {
          type: 'text',
          text: '🥗 NutriBot ช่วยคุณได้:\n\n📸 ส่งรูปฉลากอาหาร → วิเคราะห์สารอาหารทันที\n📊 พิมพ์ "สรุป" → ดูสรุปสารอาหารวันนี้\n⏰ 21:00 น. → ระบบจะส่งสรุปให้อัตโนมัติ\n\nเริ่มได้เลยโดยการส่งรูปฉลากอาหาร! 😊'
        });
      } else {
        await client.replyMessage(event.replyToken, {
          type: 'text',
          text: '📸 ส่งรูปฉลากอาหารเพื่อวิเคราะห์สารอาหาร\nหรือพิมพ์ "สรุป" เพื่อดูสารอาหารวันนี้ครับ\n\nพิมพ์ "help" หากต้องการความช่วยเหลือ'
        });
      }
    }
  } catch (err) {
    console.error('handleEvent error:', err);
  }
}

startCron(client);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🥗 NutriBot running on port ${PORT}`);
  console.log(`🌏 Timezone: ${process.env.TZ}`);
});

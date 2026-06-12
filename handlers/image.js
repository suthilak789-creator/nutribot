const { GoogleGenerativeAI } = require('@google/generative-ai');
const { saveMeal } = require('./db');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function handleImage(event, client) {
  const userId = event.source.userId;

  await client.replyMessage(event.replyToken, {
    type: 'text',
    text: '⏳ กำลังวิเคราะห์ฉลากโภชนาการ กรุณารอสักครู่...'
  });

  try {
    // ดาวน์โหลดรูปจาก LINE
    const stream = await client.getMessageContent(event.message.id);
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const imageBase64 = Buffer.concat(chunks).toString('base64');

    // ส่งให้ Gemini วิเคราะห์
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageBase64,
        }
      },
      `วิเคราะห์ฉลากโภชนาการในรูปนี้ ตอบเป็น JSON เท่านั้น ไม่มีข้อความอื่น ไม่มี markdown:
{
  "meal_name": "ชื่ออาหารภาษาไทย",
  "serving_size": "ปริมาณต่อหน่วย เช่น 1 ซอง (60g)",
  "calories": 0,
  "protein": 0,
  "carbs": 0,
  "fat": 0,
  "fiber": 0,
  "sodium": 0,
  "sugar": 0
}
หากไม่ใช่ฉลากอาหาร: {"error": "กรุณาส่งรูปฉลากโภชนาการครับ"}
หน่วยทุกตัวเป็น กรัม (g) ยกเว้น calories เป็น kcal และ sodium เป็น mg`
    ]);

    const raw = result.response.text().trim().replace(/```json|```/g, '').trim();

    let nutrition;
    try {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      nutrition = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    } catch {
      await client.pushMessage(userId, {
        type: 'text',
        text: '❌ ไม่สามารถอ่านฉลากได้ครับ\nลองส่งรูปที่ชัดขึ้น หรือถ่ายตรงๆ บนฉลากนะครับ 📸'
      });
      return;
    }

    if (nutrition.error) {
      await client.pushMessage(userId, { type: 'text', text: `❌ ${nutrition.error}` });
      return;
    }

    // บันทึกลง DB
    await saveMeal(userId, {
      meal_name: nutrition.meal_name,
      serving_size: nutrition.serving_size || '',
      calories: nutrition.calories || 0,
      protein: nutrition.protein || 0,
      carbs: nutrition.carbs || 0,
      fat: nutrition.fat || 0,
      fiber: nutrition.fiber || 0,
      sodium: nutrition.sodium || 0,
      sugar: nutrition.sugar || 0,
    });

    const warn = [];
    if (nutrition.sodium > 600) warn.push('⚠️ โซเดียมสูง');
    if (nutrition.sugar > 25) warn.push('⚠️ น้ำตาลสูง');
    if (nutrition.protein >= 15) warn.push('✅ โปรตีนดี');

    const reply = `✅ บันทึกแล้ว: ${nutrition.meal_name}
${nutrition.serving_size ? `📦 ${nutrition.serving_size}` : ''}

🔥 แคลอรี่: ${nutrition.calories} kcal
🥩 โปรตีน: ${nutrition.protein}g
🍞 คาร์โบไฮเดรต: ${nutrition.carbs}g
🧈 ไขมัน: ${nutrition.fat}g
🌾 ไฟเบอร์: ${nutrition.fiber}g
🧂 โซเดียม: ${nutrition.sodium}mg
${nutrition.sugar ? `🍬 น้ำตาล: ${nutrition.sugar}g` : ''}
${warn.length > 0 ? '\n' + warn.join('\n') : ''}

💬 พิมพ์ "สรุป" เพื่อดูสารอาหารรวมวันนี้`;

    await client.pushMessage(userId, { type: 'text', text: reply.trim() });

  } catch (err) {
    console.error('handleImage error:', err);
    await client.pushMessage(userId, {
      type: 'text',
      text: '❌ เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้งครับ'
    });
  }
}

module.exports = { handleImage };

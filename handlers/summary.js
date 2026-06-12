const { getTodayMeals } = require('./db');

const DAILY_GOALS = { calories: 2000, protein: 50, carbs: 300, fat: 65, fiber: 25, sodium: 2300 };

function statusEmoji(value, goal) {
  const p = (value / goal) * 100;
  return p >= 90 ? '🟢' : p >= 60 ? '🟡' : '🔴';
}
function pct(value, goal) { return Math.round((value / goal) * 100); }

async function handleSummary(userId, client, replyToken = null) {
  try {
    const meals = await getTodayMeals(userId);

    if (meals.length === 0) {
      const msg = { type: 'text', text: '📋 วันนี้ยังไม่มีข้อมูลอาหารครับ\n📸 ส่งรูปฉลากอาหารมาได้เลยนะครับ!' };
      if (replyToken) await client.replyMessage(replyToken, msg);
      else await client.pushMessage(userId, msg);
      return;
    }

    const total = meals.reduce((acc, m) => ({
      calories: acc.calories + (m.calories || 0),
      protein: acc.protein + (m.protein || 0),
      carbs: acc.carbs + (m.carbs || 0),
      fat: acc.fat + (m.fat || 0),
      fiber: acc.fiber + (m.fiber || 0),
      sodium: acc.sodium + (m.sodium || 0),
    }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sodium: 0 });

    const mealList = meals.map((m, i) => `${i + 1}. ${m.meal_name} (${m.calories} kcal)`).join('\n');
    const allGood = ['protein','carbs','fat','fiber'].every(k => pct(total[k], DAILY_GOALS[k]) >= 70);
    const sodiumOk = total.sodium <= DAILY_GOALS.sodium;

    const tips = [];
    if (pct(total.protein, DAILY_GOALS.protein) < 70) tips.push('• เพิ่มโปรตีน เช่น ไข่ ไก่ ถั่ว');
    if (pct(total.fiber, DAILY_GOALS.fiber) < 70) tips.push('• เพิ่มผักผลไม้เพื่อไฟเบอร์');
    if (!sodiumOk) tips.push('• โซเดียมสูงเกิน ดื่มน้ำเยอะๆ นะครับ');

    const summary = `📊 สรุปสารอาหารวันนี้ (${meals.length} มื้อ)
━━━━━━━━━━━━━━
🔥 แคลอรี่: ${total.calories}/${DAILY_GOALS.calories} kcal ${statusEmoji(total.calories, DAILY_GOALS.calories)} ${pct(total.calories, DAILY_GOALS.calories)}%
🥩 โปรตีน: ${total.protein}/${DAILY_GOALS.protein}g ${statusEmoji(total.protein, DAILY_GOALS.protein)} ${pct(total.protein, DAILY_GOALS.protein)}%
🍞 คาร์บ: ${total.carbs}/${DAILY_GOALS.carbs}g ${statusEmoji(total.carbs, DAILY_GOALS.carbs)} ${pct(total.carbs, DAILY_GOALS.carbs)}%
🧈 ไขมัน: ${total.fat}/${DAILY_GOALS.fat}g ${statusEmoji(total.fat, DAILY_GOALS.fat)} ${pct(total.fat, DAILY_GOALS.fat)}%
🌾 ไฟเบอร์: ${total.fiber}/${DAILY_GOALS.fiber}g ${statusEmoji(total.fiber, DAILY_GOALS.fiber)} ${pct(total.fiber, DAILY_GOALS.fiber)}%
🧂 โซเดียม: ${total.sodium}/${DAILY_GOALS.sodium}mg ${sodiumOk ? '🟢' : '🔴'} ${pct(total.sodium, DAILY_GOALS.sodium)}%
━━━━━━━━━━━━━━
📝 มื้ออาหาร:
${mealList}
━━━━━━━━━━━━━━
${allGood && sodiumOk
  ? '✨ ยอดเยี่ยม! สารอาหารครบถ้วน\nนอนหลับพักผ่อนได้เลยครับ 😴'
  : '💡 คำแนะนำ:\n' + tips.join('\n')}`;

    const msg = { type: 'text', text: summary.trim() };
    if (replyToken) await client.replyMessage(replyToken, msg);
    else await client.pushMessage(userId, msg);

  } catch (err) {
    console.error('handleSummary error:', err);
  }
}

module.exports = { handleSummary };

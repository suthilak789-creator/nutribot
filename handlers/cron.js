const cron = require('node-cron');
const { getAllUsers } = require('./db');
const { handleSummary } = require('./summary');

function startCron(client) {
  cron.schedule('0 21 * * *', async () => {
    console.log(`[CRON] ส่งสรุปก่อนนอน ${new Date().toLocaleString('th-TH')}`);
    try {
      const users = await getAllUsers();
      for (const user of users) {
        try {
          await handleSummary(user.line_user_id, client);
          await new Promise(r => setTimeout(r, 300));
        } catch (err) {
          console.error(`[CRON] Error ${user.line_user_id}:`, err.message);
        }
      }
    } catch (err) {
      console.error('[CRON] Error:', err);
    }
  }, { timezone: 'Asia/Bangkok' });

  console.log('⏰ Cron: ส่งสรุปทุกวัน 21:00 น.');
}

module.exports = { startCron };

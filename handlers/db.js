const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

async function upsertUser(userId, client) {
  try {
    const profile = await client.getProfile(userId);
    await supabase.from('users').upsert({
      line_user_id: userId,
      display_name: profile.displayName,
      picture_url: profile.pictureUrl,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'line_user_id' });
  } catch (err) {
    console.error('upsertUser error:', err.message);
  }
}

async function saveMeal(userId, mealData) {
  const { data, error } = await supabase.from('meals').insert({
    line_user_id: userId,
    ...mealData,
    eaten_at: new Date().toISOString(),
  }).select().single();
  if (error) throw error;
  return data;
}

async function getTodayMeals(userId) {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('line_user_id', userId)
    .gte('eaten_at', `${today}T00:00:00+07:00`)
    .lte('eaten_at', `${today}T23:59:59+07:00`)
    .order('eaten_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

async function getAllUsers() {
  const { data, error } = await supabase.from('users').select('line_user_id, display_name');
  if (error) throw error;
  return data || [];
}

module.exports = { upsertUser, saveMeal, getTodayMeals, getAllUsers };

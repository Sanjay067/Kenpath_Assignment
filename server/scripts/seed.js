import bcrypt from 'bcrypt';
import { pool, connectDB } from '../src/config/db.js';
import { createUser, findUserByEmail } from '../src/models/userModel.js';
import { getTodayDateString, getReportDateRanges } from '../src/utils/dateUtils.js';

const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@sweety.app',
  password: 'password123',
};

function formatDate(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function buildSampleReadings() {
  const today = getTodayDateString();
  const [year, month, day] = today.split('-').map(Number);
  const { monthly } = getReportDateRanges(today);
  const [prevYear, prevMonth] = monthly.startDate.split('-').map(Number);

  // Today: 3 slots filled so 1 slot ('After dinner') remains available to test adding
  const samples = [
    { date: today, slot: 'Morning (fasting)', value: 94 },
    { date: today, slot: 'After breakfast', value: 138 },
    { date: today, slot: 'After lunch', value: 146 },
  ];

  // Earlier in the current month (for Month-to-date stats)
  if (day > 1) {
    const firstOfMonth = formatDate(year, month, 1);
    samples.push(
      { date: firstOfMonth, slot: 'Morning (fasting)', value: 90 },
      { date: firstOfMonth, slot: 'After dinner', value: 132 }
    );
  }
  if (day > 5) {
    const fifthOfMonth = formatDate(year, month, 5);
    samples.push(
      { date: fifthOfMonth, slot: 'Morning (fasting)', value: 99 },
      { date: fifthOfMonth, slot: 'After lunch', value: 155 }
    );
  }

  // Previous calendar month (for Monthly report stats)
  const prevDates = [
    formatDate(prevYear, prevMonth, 4),
    formatDate(prevYear, prevMonth, 14),
    formatDate(prevYear, prevMonth, 24),
  ];

  samples.push(
    { date: prevDates[0], slot: 'Morning (fasting)', value: 88 },
    { date: prevDates[0], slot: 'After breakfast', value: 129 },
    { date: prevDates[1], slot: 'After lunch', value: 162 },
    { date: prevDates[1], slot: 'After dinner', value: 141 },
    { date: prevDates[2], slot: 'Morning (fasting)', value: 96 },
    { date: prevDates[2], slot: 'After lunch', value: 135 }
  );

  return samples;
}

async function seed() {
  await connectDB();

  let user = await findUserByEmail(DEMO_USER.email);
  if (!user) {
    const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);
    user = await createUser({
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: hashedPassword,
    });
    console.log(`Created demo user: ${user.email}`);
  } else {
    console.log(`Demo user already exists: ${user.email}`);
  }

  const samples = buildSampleReadings();
  let insertedCount = 0;

  for (const item of samples) {
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
      [user.id, item.date, item.slot, item.value]
    );
    insertedCount += result.rowCount;
  }

  console.log(`Seed complete: inserted ${insertedCount} sample readings.`);
  console.log(`Demo login -> email: ${DEMO_USER.email} | password: ${DEMO_USER.password}`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

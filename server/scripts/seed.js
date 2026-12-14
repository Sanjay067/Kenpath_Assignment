import bcrypt from 'bcrypt';
import { pool, connectDB } from '../src/config/db.js';
import { assignPatientToDoctor } from '../src/models/doctorModel.js';
import { createUser, findUserByEmail } from '../src/models/userModel.js';
import { getTodayDateString, getReportDateRanges } from '../src/utils/dateUtils.js';

const DEMO_PATIENT = {
  name: 'Demo User',
  email: 'demo@gmail.com',
  password: 'password123',
  role: 'patient',
};

const SECOND_PATIENT = {
  name: 'arjun',
  email: 'arjun@gmail.com',
  password: 'password123',
  role: 'patient',
};

const DEMO_DOCTOR = {
  name: 'Dr.Srinivas',
  email: 'drsrinivas@bgt.com',
  password: 'password123',
  role: 'doctor',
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

async function ensureUser(account) {
  const existing = await findUserByEmail(account.email);
  if (existing) {
    return existing;
  }

  const hashedPassword = await bcrypt.hash(account.password, 10);
  const created = await createUser({
    name: account.name,
    email: account.email,
    password: hashedPassword,
    role: account.role,
  });
  console.log(`Created ${account.role}: ${created.email}`);
  return created;
}

async function insertReadingsForUser(userId, items) {
  let insertedCount = 0;

  for (const item of items) {
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
      [userId, item.date, item.slot, item.value]
    );
    insertedCount += result.rowCount;
  }

  return insertedCount;
}

async function seed() {
  await connectDB();

  const demoPatient = await ensureUser(DEMO_PATIENT);
  const secondPatient = await ensureUser(SECOND_PATIENT);
  const demoDoctor = await ensureUser(DEMO_DOCTOR);

  const today = getTodayDateString();
  const demoCount = await insertReadingsForUser(
    demoPatient.id,
    buildSampleReadings()
  );
  const alexCount = await insertReadingsForUser(secondPatient.id, [
    { date: today, slot: 'Morning (fasting)', value: 108 },
    { date: today, slot: 'After breakfast', value: 164 },
  ]);

  await assignPatientToDoctor({
    doctorId: demoDoctor.id,
    patientId: demoPatient.id,
  });
  await assignPatientToDoctor({
    doctorId: demoDoctor.id,
    patientId: secondPatient.id,
  });

  console.log(
    `Seed complete: inserted ${demoCount + alexCount} sample readings and linked patients to ${demoDoctor.email}.`
  );
  console.log(`Demo patient -> ${DEMO_PATIENT.email} | ${DEMO_PATIENT.password}`);
  console.log(`Demo doctor  -> ${DEMO_DOCTOR.email} | ${DEMO_DOCTOR.password}`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

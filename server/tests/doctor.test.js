import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = 'test-jwt-secret';

const users = [
  { id: 1, name: 'Dr. Priya', email: 'doctor@bgt.app', role: 'doctor' },
  { id: 2, name: 'Demo User', email: 'demo@bgt.app', role: 'patient' },
  { id: 3, name: 'Other Patient', email: 'other@bgt.app', role: 'patient' },
];

const assignments = [{ doctor_id: 1, patient_id: 2 }];
const readings = [
  { id: 1, user_id: 2, reading_date: '2026-10-15', slot: 'Morning (fasting)', value: 94 },
  { id: 2, user_id: 2, reading_date: '2026-10-15', slot: 'After lunch', value: 146 },
  { id: 3, user_id: 3, reading_date: '2026-10-15', slot: 'Morning (fasting)', value: 210 },
];

jest.unstable_mockModule('../src/models/userModel.js', () => ({
  createUser: jest.fn(),
  findUserByEmail: jest.fn(async (email) => users.find((u) => u.email === email) || null),
  findUserById: jest.fn(async (id) => users.find((u) => u.id === id) || null),
}));

jest.unstable_mockModule('../src/models/doctorModel.js', () => ({
  assignPatientToDoctor: jest.fn(async ({ doctorId, patientId }) => {
    const exists = assignments.some(
      (a) => a.doctor_id === doctorId && a.patient_id === patientId
    );
    if (!exists) assignments.push({ doctor_id: doctorId, patient_id: patientId });
  }),
  findPatientsByDoctorId: jest.fn(async (doctorId) =>
    assignments
      .filter((a) => a.doctor_id === doctorId)
      .map((a) => users.find((u) => u.id === a.patient_id))
      .filter(Boolean)
      .map(({ id, name, email }) => ({ id, name, email }))
  ),
  isPatientAssignedToDoctor: jest.fn(async ({ doctorId, patientId }) =>
    assignments.some((a) => a.doctor_id === doctorId && a.patient_id === patientId)
  ),
}));

jest.unstable_mockModule('../src/models/readingModel.js', () => ({
  READING_SLOTS: [
    'Morning (fasting)',
    'After breakfast',
    'After lunch',
    'After dinner',
  ],
  createReading: jest.fn(),
  findReadingsByUser: jest.fn(async ({ userId, startDate, endDate }) =>
    readings.filter(
      (r) =>
        r.user_id === userId &&
        (!startDate || r.reading_date >= startDate) &&
        (!endDate || r.reading_date <= endDate)
    )
  ),
  countReadingsByUser: jest.fn(),
  findReadingByIdForUser: jest.fn(),
  findReadingByUserDateSlot: jest.fn(),
  countReadingsByUserAndDate: jest.fn(),
  updateReadingForUser: jest.fn(),
  deleteReadingForUser: jest.fn(),
  getReportStats: jest.fn(async ({ userId, startDate, endDate }) => {
    const matches = readings.filter(
      (r) => r.user_id === userId && r.reading_date >= startDate && r.reading_date <= endDate
    );
    if (matches.length === 0) {
      return { count: 0, highest: null, lowest: null, average: null };
    }
    const values = matches.map((r) => r.value);
    const sum = values.reduce((acc, v) => acc + v, 0);
    return {
      count: values.length,
      highest: Math.max(...values),
      lowest: Math.min(...values),
      average: Number((sum / values.length).toFixed(1)),
    };
  }),
}));

jest.unstable_mockModule('../src/services/cacheService.js', () => ({
  buildReportCacheKey: jest.fn((userId, date) => `reports:${userId}:${date}`),
  getCachedJson: jest.fn(async () => null),
  setCachedJson: jest.fn(),
  clearUserReportCache: jest.fn(),
}));

const { default: app } = await import('../src/app.js');

function tokenFor(user) {
  return jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET);
}

describe('Doctor endpoints (/api/doctor)', () => {
  const doctorToken = tokenFor(users[0]);
  const patientToken = tokenFor(users[1]);

  test('blocks patient role from accessing doctor endpoints (403)', async () => {
    const listRes = await request(app)
      .get('/api/doctor/patients')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(listRes.status).toBe(403);

    const reportRes = await request(app)
      .get('/api/doctor/patients/2/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(reportRes.status).toBe(403);
  });

  test('returns only patients assigned to the logged-in doctor', async () => {
    const res = await request(app)
      .get('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.patients).toEqual([
      { id: 2, name: 'Demo User', email: 'demo@bgt.app' },
    ]);
  });

  test('denies reports for an unassigned patient (403)', async () => {
    const res = await request(app)
      .get('/api/doctor/patients/3/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${doctorToken}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('You are not assigned to this patient.');
  });

  test('returns reports for an assigned patient', async () => {
    const res = await request(app)
      .get('/api/doctor/patients/2/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${doctorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({
      count: 2,
      highest: 146,
      lowest: 94,
      average: 120,
    });
  });
});

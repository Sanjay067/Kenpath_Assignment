import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = 'test-jwt-secret';

const users = [
  { id: 1, name: 'Alice', email: 'alice@example.com', created_at: '2026-01-01T00:00:00Z' },
  { id: 2, name: 'Bob', email: 'bob@example.com', created_at: '2026-01-01T00:00:00Z' },
];
const readings = [];

jest.unstable_mockModule('../src/models/userModel.js', () => ({
  createUser: jest.fn(),
  findUserByEmail: jest.fn(),
  findUserById: jest.fn(async (id) => users.find((u) => u.id === id) || null),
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
    readings.filter((r) => {
      if (r.user_id !== userId) return false;
      if (startDate && r.reading_date < startDate) return false;
      if (endDate && r.reading_date > endDate) return false;
      return true;
    })
  ),
  findReadingByIdForUser: jest.fn(),
  countReadingsByUser: jest.fn(),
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

describe('Reports endpoint (/api/reports)', () => {
  const aliceToken = tokenFor(users[0]);

  beforeEach(() => {
    readings.length = 0;
    jest.clearAllMocks();
  });

  test('requires authentication', async () => {
    const res = await request(app).get('/api/reports?date=2026-10-15');
    expect(res.status).toBe(401);
  });

  test('rejects invalid date query parameter', async () => {
    const res = await request(app)
      .get('/api/reports?date=2026-02-30')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Please select a valid date');
  });

  test('returns empty state stats and correct date ranges when user has no readings', async () => {
    const res = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      date: '2026-10-15',
      daily: {
        startDate: '2026-10-15',
        endDate: '2026-10-15',
        count: 0,
        highest: null,
        lowest: null,
        average: null,
        readings: [],
      },
      monthToDate: {
        startDate: '2026-10-01',
        endDate: '2026-10-15',
        count: 0,
        highest: null,
        lowest: null,
        average: null,
        readings: [],
      },
      monthly: {
        startDate: '2026-09-01',
        endDate: '2026-09-30',
        count: 0,
        highest: null,
        lowest: null,
        average: null,
      },
    });
  });

  test('handles January year rollover and leap-year February ranges', async () => {
    const janRes = await request(app)
      .get('/api/reports?date=2026-01-10')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(janRes.status).toBe(200);
    expect(janRes.body.monthly).toMatchObject({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });

    const marLeapRes = await request(app)
      .get('/api/reports?date=2024-03-05')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(marLeapRes.status).toBe(200);
    expect(marLeapRes.body.monthly).toMatchObject({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });
  });

  test('calculates daily, month-to-date, and previous-month stats scoped to the user', async () => {
    readings.push(
      // Alice - selected date (2026-10-15)
      { id: 1, user_id: 1, reading_date: '2026-10-15', slot: 'After lunch', value: 141 },
      { id: 2, user_id: 1, reading_date: '2026-10-15', slot: 'Morning (fasting)', value: 95 },
      { id: 3, user_id: 1, reading_date: '2026-10-15', slot: 'After dinner', value: 130 },
      // Alice - earlier in October (included in monthToDate, excluded from daily)
      { id: 4, user_id: 1, reading_date: '2026-10-01', slot: 'Morning (fasting)', value: 90 },
      // Alice - after selected date (excluded from daily and monthToDate)
      { id: 5, user_id: 1, reading_date: '2026-10-20', slot: 'Morning (fasting)', value: 250 },
      // Alice - previous month (September)
      { id: 6, user_id: 1, reading_date: '2026-09-12', slot: 'Morning (fasting)', value: 100 },
      { id: 7, user_id: 1, reading_date: '2026-09-25', slot: 'After lunch', value: 151 },
      // Bob - should never be included in Alice's reports
      { id: 8, user_id: 2, reading_date: '2026-10-15', slot: 'Morning (fasting)', value: 500 }
    );

    const res = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(res.status).toBe(200);

    // Daily: 95, 141, 130 -> avg = 366 / 3 = 122.0, ordered by slot
    expect(res.body.daily).toEqual({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      count: 3,
      highest: 141,
      lowest: 95,
      average: 122,
      readings: [
        { id: 2, date: '2026-10-15', slot: 'Morning (fasting)', value: 95 },
        { id: 1, date: '2026-10-15', slot: 'After lunch', value: 141 },
        { id: 3, date: '2026-10-15', slot: 'After dinner', value: 130 },
      ],
    });

    // Month-to-date: 90, 95, 141, 130 -> avg = 456 / 4 = 114
    expect(res.body.monthToDate).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      count: 4,
      highest: 141,
      lowest: 90,
      average: 114,
      readings: [
        { id: 4, date: '2026-10-01', slot: 'Morning (fasting)', value: 90 },
        { id: 2, date: '2026-10-15', slot: 'Morning (fasting)', value: 95 },
        { id: 1, date: '2026-10-15', slot: 'After lunch', value: 141 },
        { id: 3, date: '2026-10-15', slot: 'After dinner', value: 130 },
      ],
    });

    // Monthly (Sep): 100, 151 -> avg = 251 / 2 = 125.5
    expect(res.body.monthly).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      count: 2,
      highest: 151,
      lowest: 100,
      average: 125.5,
    });
  });
});

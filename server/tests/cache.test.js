import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = 'test-jwt-secret';
process.env.REDIS_URL = 'redis://mock-redis:6379';

const redisStore = new Map();

const mockRedisClient = {
  get: jest.fn(async (key) => redisStore.get(key) ?? null),
  set: jest.fn(async (key, value) => {
    redisStore.set(key, value);
    return 'OK';
  }),
  scan: jest.fn(async (_cursor, _matchFlag, pattern) => {
    const prefix = pattern.replace('*', '');
    const keys = Array.from(redisStore.keys()).filter((k) => k.startsWith(prefix));
    return ['0', keys];
  }),
  del: jest.fn(async (...keys) => {
    let deleted = 0;
    for (const key of keys) {
      if (redisStore.delete(key)) deleted += 1;
    }
    return deleted;
  }),
};

jest.unstable_mockModule('../src/config/redis.js', () => ({
  getRedisClient: jest.fn(() => mockRedisClient),
  getReadyRedisClient: jest.fn(async () => mockRedisClient),
  closeRedis: jest.fn(),
}));

const users = [
  { id: 1, name: 'Alice', email: 'alice@example.com', created_at: '2026-01-01T00:00:00Z' },
];
const readings = [];
let nextId = 1;

jest.unstable_mockModule('../src/models/userModel.js', () => ({
  createUser: jest.fn(),
  findUserByEmail: jest.fn(),
  findUserById: jest.fn(async (id) => users.find((u) => u.id === id) || null),
}));

const mockGetReportStats = jest.fn(async ({ userId, startDate, endDate }) => {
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
});

jest.unstable_mockModule('../src/models/readingModel.js', () => ({
  READING_SLOTS: [
    'Morning (fasting)',
    'After breakfast',
    'After lunch',
    'After dinner',
  ],
  createReading: jest.fn(async ({ userId, readingDate, slot, value }) => {
    const row = {
      id: nextId++,
      user_id: userId,
      reading_date: readingDate,
      slot,
      value,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    readings.push(row);
    return row;
  }),
  findReadingsByUser: jest.fn(async ({ userId, startDate, endDate }) =>
    readings.filter(
      (r) =>
        r.user_id === userId &&
        (!startDate || r.reading_date >= startDate) &&
        (!endDate || r.reading_date <= endDate)
    )
  ),
  countReadingsByUser: jest.fn(),
  findReadingByIdForUser: jest.fn(
    async ({ id, userId }) =>
      readings.find((r) => r.id === id && r.user_id === userId) || null
  ),
  findReadingByUserDateSlot: jest.fn(
    async ({ userId, readingDate, slot }) =>
      readings.find(
        (r) => r.user_id === userId && r.reading_date === readingDate && r.slot === slot
      ) || null
  ),
  countReadingsByUserAndDate: jest.fn(
    async ({ userId, readingDate }) =>
      readings.filter((r) => r.user_id === userId && r.reading_date === readingDate).length
  ),
  updateReadingForUser: jest.fn(async ({ id, userId, readingDate, slot, value }) => {
    const row = readings.find((r) => r.id === id && r.user_id === userId);
    if (!row) return null;
    row.reading_date = readingDate;
    row.slot = slot;
    row.value = value;
    return row;
  }),
  deleteReadingForUser: jest.fn(async ({ id, userId }) => {
    const idx = readings.findIndex((r) => r.id === id && r.user_id === userId);
    if (idx === -1) return null;
    const [deleted] = readings.splice(idx, 1);
    return deleted;
  }),
  getReportStats: mockGetReportStats,
}));

const { default: app } = await import('../src/app.js');

function getTodayDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

describe('Redis report caching and invalidation', () => {
  const token = jwt.sign(
    { sub: users[0].id, email: users[0].email },
    process.env.JWT_SECRET
  );
  const today = getTodayDate();

  beforeEach(() => {
    redisStore.clear();
    readings.length = 0;
    nextId = 1;
    jest.clearAllMocks();
  });

  test('caches report results and skips DB queries on subsequent requests', async () => {
    readings.push({
      id: 1,
      user_id: 1,
      reading_date: today,
      slot: 'Morning (fasting)',
      value: 95,
    });

    const firstRes = await request(app)
      .get(`/api/reports?date=${today}`)
      .set('Authorization', `Bearer ${token}`);
    expect(firstRes.status).toBe(200);
    expect(firstRes.body.daily.count).toBe(1);
    expect(mockGetReportStats).toHaveBeenCalledTimes(3);
    expect(redisStore.has(`reports:1:${today}`)).toBe(true);

    const secondRes = await request(app)
      .get(`/api/reports?date=${today}`)
      .set('Authorization', `Bearer ${token}`);
    expect(secondRes.status).toBe(200);
    expect(secondRes.body).toEqual(firstRes.body);
    // DB was not queried again because Redis returned the cached report
    expect(mockGetReportStats).toHaveBeenCalledTimes(3);
  });

  test('clears user report cache when a reading is added, updated, or deleted', async () => {
    // Seed initial cached report
    await request(app)
      .get(`/api/reports?date=${today}`)
      .set('Authorization', `Bearer ${token}`);
    expect(redisStore.has(`reports:1:${today}`)).toBe(true);

    // Create clears cache
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'Morning (fasting)', value: 100 });
    expect(createRes.status).toBe(201);
    expect(redisStore.has(`reports:1:${today}`)).toBe(false);

    // Re-populate cache with updated count (1)
    const afterCreateReport = await request(app)
      .get(`/api/reports?date=${today}`)
      .set('Authorization', `Bearer ${token}`);
    expect(afterCreateReport.body.daily.count).toBe(1);
    expect(afterCreateReport.body.daily.average).toBe(100);
    expect(redisStore.has(`reports:1:${today}`)).toBe(true);

    // Update clears cache
    const id = createRes.body.reading.id;
    const updateRes = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'Morning (fasting)', value: 120 });
    expect(updateRes.status).toBe(200);
    expect(redisStore.has(`reports:1:${today}`)).toBe(false);

    // Re-populate cache with new average (120)
    const afterUpdateReport = await request(app)
      .get(`/api/reports?date=${today}`)
      .set('Authorization', `Bearer ${token}`);
    expect(afterUpdateReport.body.daily.average).toBe(120);
    expect(redisStore.has(`reports:1:${today}`)).toBe(true);

    // Delete clears cache
    const deleteRes = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(200);
    expect(redisStore.has(`reports:1:${today}`)).toBe(false);
  });
});

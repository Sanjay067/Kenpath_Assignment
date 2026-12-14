import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = 'test-jwt-secret';

const users = [
  { id: 1, name: 'Alice', email: 'alice@example.com', created_at: '2026-01-01T00:00:00Z' },
  { id: 2, name: 'Bob', email: 'bob@example.com', created_at: '2026-01-01T00:00:00Z' },
];
const readings = [];
let nextId = 1;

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
  findReadingsByUser: jest.fn(async ({ userId, startDate, endDate, limit = null, offset = 0 }) => {
    const filtered = readings
      .filter((r) => {
        if (r.user_id !== userId) return false;
        if (startDate && r.reading_date < startDate) return false;
        if (endDate && r.reading_date > endDate) return false;
        return true;
      })
      .sort((a, b) => b.reading_date.localeCompare(a.reading_date) || b.id - a.id);

    if (limit === null) return filtered;
    return filtered.slice(offset, offset + limit);
  }),
  countReadingsByUser: jest.fn(async ({ userId, startDate, endDate }) =>
    readings.filter((r) => {
      if (r.user_id !== userId) return false;
      if (startDate && r.reading_date < startDate) return false;
      if (endDate && r.reading_date > endDate) return false;
      return true;
    }).length
  ),
  findReadingByIdForUser: jest.fn(
    async ({ id, userId }) => readings.find((r) => r.id === id && r.user_id === userId) || null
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
    row.updated_at = '2026-01-02T00:00:00Z';
    return row;
  }),
  deleteReadingForUser: jest.fn(async ({ id, userId }) => {
    const idx = readings.findIndex((r) => r.id === id && r.user_id === userId);
    if (idx === -1) return null;
    const [deleted] = readings.splice(idx, 1);
    return deleted;
  }),
  getReportStats: jest.fn(),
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

function getLocalDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('Readings endpoints (/api/readings)', () => {
  const aliceToken = tokenFor(users[0]);
  const bobToken = tokenFor(users[1]);
  const today = getLocalDateOffset(0);
  const tomorrow = getLocalDateOffset(1);

  beforeEach(() => {
    readings.length = 0;
    nextId = 1;
    jest.clearAllMocks();
  });

  test('requires authentication', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  test('validates required glucose value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ date: today, slot: 'Morning (fasting)' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Please enter a glucose value!');
  });

  test('validates whole number between 40 and 600', async () => {
    for (const badValue of [39, 601, 110.5, 'abc']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ date: today, slot: 'Morning (fasting)', value: badValue });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl');
    }
  });

  test('rejects future dates', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ date: tomorrow, slot: 'Morning (fasting)', value: 110 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future!');
  });

  test('rejects duplicate slot on the same date', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ date: today, slot: 'After lunch', value: 140 });

    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ date: today, slot: 'After lunch', value: 145 });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You already have an After lunch reading for this date.');
  });

  test('enforces maximum 4 readings per day', async () => {
    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
    ];

    for (const slot of slots) {
      const ok = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ date: today, slot, value: 120 });
      expect(ok.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ date: today, slot: 'After lunch', value: 130 });

    expect(fifth.status).toBe(400);
    expect(fifth.body.message).toBe('You can add only 4 readings per day.');
  });

  test('scopes readings to the logged-in user and supports edit and delete', async () => {
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ date: today, slot: 'Morning (fasting)', value: 98 });

    expect(createRes.status).toBe(201);
    const id = createRes.body.reading.id;

    // Bob should not see, edit, or delete Alice's reading
    const bobList = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobList.status).toBe(200);
    expect(bobList.body.readings).toHaveLength(0);

    const bobEdit = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ date: today, slot: 'Morning (fasting)', value: 105 });
    expect(bobEdit.status).toBe(404);

    // Alice can update her own reading in the same slot
    const aliceEdit = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ date: today, slot: 'Morning (fasting)', value: 105 });
    expect(aliceEdit.status).toBe(200);
    expect(aliceEdit.body.reading.value).toBe(105);

    // Alice can delete her reading
    const aliceDelete = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceDelete.status).toBe(200);

    const afterDelete = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(afterDelete.body.readings).toHaveLength(0);
    expect(afterDelete.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
  });

  test('supports pagination on GET /api/readings (?page=&limit=)', async () => {
    const yesterday = getLocalDateOffset(-1);
    const items = [
      { date: yesterday, slot: 'Morning (fasting)', value: 91 },
      { date: yesterday, slot: 'After lunch', value: 132 },
      { date: today, slot: 'Morning (fasting)', value: 95 },
      { date: today, slot: 'After lunch', value: 140 },
      { date: today, slot: 'After dinner', value: 128 },
    ];

    for (const item of items) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send(item);
    }

    const page2 = await request(app)
      .get('/api/readings?page=2&limit=2')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(page2.status).toBe(200);
    expect(page2.body.readings).toHaveLength(2);
    expect(page2.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });

    const badPage = await request(app)
      .get('/api/readings?page=0')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(badPage.status).toBe(400);

    const badLimit = await request(app)
      .get('/api/readings?limit=150')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(badLimit.status).toBe(400);
  });
});

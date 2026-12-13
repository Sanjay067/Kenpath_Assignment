import { jest } from '@jest/globals';
import bcrypt from 'bcrypt';
import request from 'supertest';

process.env.JWT_SECRET = 'test-jwt-secret';

const users = [];

const mockCreateUser = jest.fn(async ({ name, email, password }) => {
  const user = {
    id: users.length + 1,
    name,
    email,
    password,
    created_at: new Date().toISOString(),
  };
  users.push(user);
  const { password: _removed, ...publicUser } = user;
  return publicUser;
});

const mockFindUserByEmail = jest.fn(async (email) => {
  return users.find((u) => u.email === email) || null;
});

const mockFindUserById = jest.fn(async (id) => {
  const user = users.find((u) => u.id === id);
  if (!user) return null;
  const { password: _removed, ...publicUser } = user;
  return publicUser;
});

jest.unstable_mockModule('../src/models/userModel.js', () => ({
  createUser: mockCreateUser,
  findUserByEmail: mockFindUserByEmail,
  findUserById: mockFindUserById,
}));

const { default: app } = await import('../src/app.js');

describe('Auth endpoints (/api/auth)', () => {
  beforeEach(() => {
    users.length = 0;
    jest.clearAllMocks();
  });

  test('POST /api/auth/register hashes password with bcrypt and returns token + user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sanjay',
      email: 'Sanjay@Example.com',
      password: 'secret123',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      id: 1,
      name: 'Sanjay',
      email: 'sanjay@example.com',
    });
    expect(res.body.user.password).toBeUndefined();

    expect(users).toHaveLength(1);
    expect(users[0].password).not.toBe('secret123');
    expect(await bcrypt.compare('secret123', users[0].password)).toBe(true);
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Sanjay',
      email: 'sanjay@example.com',
      password: 'secret123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Sanjay Two',
      email: 'sanjay@example.com',
      password: 'secret123',
    });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Email is already registered!');
  });

  test('POST /api/auth/register rejects short password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sanjay',
      email: 'sanjay@example.com',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Password must be at least 6 characters.');
  });

  test('POST /api/auth/login returns token for valid credentials and 401 for wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Sanjay',
      email: 'sanjay@example.com',
      password: 'secret123',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'sanjay@example.com',
      password: 'wrongpassword',
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.message).toBe('Invalid email or password!');

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'sanjay@example.com',
      password: 'secret123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toEqual(expect.any(String));
    expect(okRes.body.user.email).toBe('sanjay@example.com');
    expect(okRes.body.user.password).toBeUndefined();
  });

  test('GET /api/auth/me requires valid Bearer token', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Sanjay',
      email: 'sanjay@example.com',
      password: 'secret123',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toMatchObject({
      id: 1,
      name: 'Sanjay',
      email: 'sanjay@example.com',
    });
  });
});

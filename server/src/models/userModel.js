import { query } from '../config/db.js';

/**
 * Insert a new user and return public user fields (excluding password).
 */
export async function createUser({ name, email, password }) {
  const { rows } = await query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [name, email.toLowerCase().trim(), password]
  );
  return rows[0];
}

/**
 * Look up a user by email (includes hashed password for login verification).
 */
export async function findUserByEmail(email) {
  const { rows } = await query(
    `SELECT id, name, email, password, created_at
     FROM users
     WHERE email = $1`,
    [email.toLowerCase().trim()]
  );
  return rows[0] || null;
}

/**
 * Look up a user by ID (returns public fields only).
 */
export async function findUserById(id) {
  const { rows } = await query(
    `SELECT id, name, email, created_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

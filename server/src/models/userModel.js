import { query } from '../config/db.js';

// Insert a new user and return public user fields (excluding password).
export async function createUser({ name, email, password, role = 'patient' }) {
  const { rows } = await query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email.toLowerCase().trim(), password, role]
  );
  return rows[0];
}

// Look up a user by email (includes hashed password for login verification).
export async function findUserByEmail(email) {
  const { rows } = await query(
    `SELECT id, name, email, password, role, created_at
     FROM users
     WHERE email = $1`,
    [email.toLowerCase().trim()]
  );
  return rows[0] || null;
}

// Look up a user by ID (returns public fields only).
export async function findUserById(id) {
  const { rows } = await query(
    `SELECT id, name, email, role, created_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

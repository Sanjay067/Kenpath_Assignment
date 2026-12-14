import 'dotenv/config';
import pg from 'pg';

const { Pool, types } = pg;

// Keep PostgreSQL DATE (OID 1082) as 'YYYY-MM-DD' strings to avoid local/UTC timezone shifts.
types.setTypeParser(1082, (value) => value);



const connectionString = process.env.DATABASE_URL;

const requiresSsl =
  Boolean(connectionString) &&
  (connectionString.includes('sslmode=require') ||
    connectionString.includes('neon.tech'));

export const pool = new Pool({
  connectionString,
  ssl: requiresSsl ? { rejectUnauthorized: false } : false,
});

/**
 * Execute a parameterized SQL query against the Postgres pool.
 */
export function query(text, params) {
  return pool.query(text, params);
}

/**
 * Verify database connectivity on server startup.
 */
export async function connectDB() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set in server/.env');
  }

  await pool.query('SELECT 1');
  console.log('Connected to PostgreSQL');
}

export default pool;

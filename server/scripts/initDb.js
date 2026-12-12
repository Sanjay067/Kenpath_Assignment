import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, connectDB } from '../src/config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '../src/models/schema.sql');

async function initDb() {
  await connectDB();
  const sql = await fs.readFile(schemaPath, 'utf8');
  await pool.query(sql);
  console.log('Database tables initialized successfully');
}

initDb()
  .catch((err) => {
    console.error('Failed to initialize database:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

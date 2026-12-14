import { query } from '../config/db.js';

export const READING_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const READING_COLUMNS = `
  id,
  user_id,
  reading_date,
  slot,
  value,
  created_at,
  updated_at
`;

/**
 * Create a blood glucose reading for a user.
 */
export async function createReading({ userId, readingDate, slot, value }) {
  const { rows } = await query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING ${READING_COLUMNS}`,
    [userId, readingDate, slot, value]
  );
  return rows[0];
}

function buildUserFilterClause({ userId, startDate = null, endDate = null }) {
  const conditions = ['user_id = $1'];
  const params = [userId];

  if (startDate) {
    params.push(startDate);
    conditions.push(`reading_date >= $${params.length}`);
  }
  if (endDate) {
    params.push(endDate);
    conditions.push(`reading_date <= $${params.length}`);
  }

  return {
    whereClause: conditions.join(' AND '),
    params,
  };
}

/**
 * Fetch readings owned by a user, optionally filtered by date range and paginated.
 */
export async function findReadingsByUser({
  userId,
  startDate = null,
  endDate = null,
  limit = null,
  offset = 0,
}) {
  const { whereClause, params } = buildUserFilterClause({
    userId,
    startDate,
    endDate,
  });

  let sql = `
    SELECT ${READING_COLUMNS}
    FROM readings
    WHERE ${whereClause}
    ORDER BY reading_date DESC, id DESC
  `;

  if (limit !== null) {
    params.push(limit, offset);
    sql += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;
  }

  const { rows } = await query(sql, params);
  return rows;
}

/**
 * Count total readings owned by a user matching the optional date filter.
 */
export async function countReadingsByUser({
  userId,
  startDate = null,
  endDate = null,
}) {
  const { whereClause, params } = buildUserFilterClause({
    userId,
    startDate,
    endDate,
  });

  const { rows } = await query(
    `SELECT COUNT(*)::int AS count
     FROM readings
     WHERE ${whereClause}`,
    params
  );
  return rows[0].count;
}

/**
 * Fetch a single reading only if it belongs to the given user.
 */
export async function findReadingByIdForUser({ id, userId }) {
  const { rows } = await query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return rows[0] || null;
}

/**
 * Find a reading for a user on a specific date and slot.
 */
export async function findReadingByUserDateSlot({ userId, readingDate, slot }) {
  const { rows } = await query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND slot = $3`,
    [userId, readingDate, slot]
  );
  return rows[0] || null;
}

/**
 * Count how many readings a user already has on a given date.
 */
export async function countReadingsByUserAndDate({ userId, readingDate }) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date = $2`,
    [userId, readingDate]
  );
  return rows[0].count;
}

/**
 * Update a reading owned by the given user.
 */
export async function updateReadingForUser({ id, userId, readingDate, slot, value }) {
  const { rows } = await query(
    `UPDATE readings
     SET reading_date = $3,
         slot = $4,
         value = $5,
         updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING ${READING_COLUMNS}`,
    [id, userId, readingDate, slot, value]
  );
  return rows[0] || null;
}

/**
 * Delete a reading owned by the given user. Returns the deleted row or null.
 */
export async function deleteReadingForUser({ id, userId }) {
  const { rows } = await query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2
     RETURNING ${READING_COLUMNS}`,
    [id, userId]
  );
  return rows[0] || null;
}

/**
 * Compute aggregate stats (highest, lowest, average rounded to 1 decimal, count)
 * for a user over an inclusive date range.
 */
export async function getReportStats({ userId, startDate, endDate }) {
  const { rows } = await query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value) AS highest,
       MIN(value) AS lowest,
       ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );
  return rows[0];
}

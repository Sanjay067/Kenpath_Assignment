import {
  createReading,
  findReadingsByUser,
  countReadingsByUser,
  findReadingByIdForUser,
  findReadingByUserDateSlot,
  countReadingsByUserAndDate,
  updateReadingForUser,
  deleteReadingForUser,
} from '../models/readingModel.js';
import { AppError } from '../utils/AppError.js';
import { clearUserReportCache } from './cacheService.js';

function formatReading(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    date: row.reading_date,
    slot: row.slot,
    value: row.value,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function buildDuplicateSlotMessage(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

/**
 * Get paginated readings for the logged-in user, optionally filtered by date range.
 */
export async function listUserReadings({
  userId,
  startDate = null,
  endDate = null,
  page = 1,
  limit = 20,
}) {
  const offset = (page - 1) * limit;

  const [rows, total] = await Promise.all([
    findReadingsByUser({ userId, startDate, endDate, limit, offset }),
    countReadingsByUser({ userId, startDate, endDate }),
  ]);

  return {
    readings: rows.map(formatReading),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Add a new reading after checking the daily limit (max 4) and slot uniqueness.
 */
export async function addReading({ userId, readingDate, slot, value }) {
  const count = await countReadingsByUserAndDate({ userId, readingDate });
  if (count >= 4) {
    throw new AppError('You can add only 4 readings per day.', 400);
  }

  const existingSlot = await findReadingByUserDateSlot({
    userId,
    readingDate,
    slot,
  });
  if (existingSlot) {
    throw new AppError(buildDuplicateSlotMessage(slot), 409);
  }

  const created = await createReading({ userId, readingDate, slot, value });
  await clearUserReportCache(userId);
  return formatReading(created);
}

/**
 * Edit an existing reading belonging to the user.
 */

export async function editReading({ id, userId, readingDate, slot, value }) {
  const existing = await findReadingByIdForUser({ id, userId });
  if (!existing) {
    throw new AppError('Reading not found.', 404);
  }

  if (readingDate !== existing.reading_date) {
    const targetDayCount = await countReadingsByUserAndDate({
      userId,
      readingDate,
    });
    if (targetDayCount >= 4) {
      throw new AppError('You can add only 4 readings per day.', 400);
    }
  }

  const slotConflict = await findReadingByUserDateSlot({
    userId,
    readingDate,
    slot,
  });
  if (slotConflict && slotConflict.id !== id) {
    throw new AppError(buildDuplicateSlotMessage(slot), 409);
  }

  const updated = await updateReadingForUser({
    id,
    userId,
    readingDate,
    slot,
    value,
  });
  await clearUserReportCache(userId);
  return formatReading(updated);
}

/**
 * Delete a reading belonging to the user.
 */
export async function removeReading({ id, userId }) {
  const deleted = await deleteReadingForUser({ id, userId });
  if (!deleted) {
    throw new AppError('Reading not found.', 404);
  }
  await clearUserReportCache(userId);
  return formatReading(deleted);
}

import { READING_SLOTS } from '../models/readingModel.js';
import { AppError } from '../utils/AppError.js';
import { isValidDateString, isFutureDate } from '../utils/dateUtils.js';

// Validate and normalize payload for creating or updating a reading.

export function validateReadingInput(body = {}) {
  const rawDate = body.date ?? body.readingDate;
  const { slot, value } = body;

  if (!isValidDateString(rawDate)) {
    throw new AppError('Please select a valid date!', 400);
  }

  if (isFutureDate(rawDate)) {
    throw new AppError('Date cannot be in the future!', 400);
  }

  if (typeof slot !== 'string' || !READING_SLOTS.includes(slot)) {
    throw new AppError('Please select a valid time slot!', 400);
  }

  if (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    throw new AppError('Please enter a glucose value!', 400);
  }

  const parsedValue =
    typeof value === 'number' || typeof value === 'string'
      ? Number(value)
      : Number.NaN;

  if (!Number.isInteger(parsedValue) || parsedValue < 40 || parsedValue > 600) {
    throw new AppError('Value must be between 40 and 600 mg/dl', 400);
  }

  return {
    readingDate: rawDate,
    slot,
    value: parsedValue,
  };
}

// Validate a route :id parameter as a positive integer.

export function parseReadingId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid reading ID.', 400);
  }
  return id;
}

// Validate optional date query parameters for listing readings.

export function validateDateFilters(query = {}) {
  const { date, startDate, endDate } = query;

  if (date !== undefined) {
    if (!isValidDateString(date)) {
      throw new AppError('Invalid date filter', 400);
    }
    return { startDate: date, endDate: date };
  }

  if (startDate !== undefined && !isValidDateString(startDate)) {
    throw new AppError('Invalid startDate filter', 400);
  }

  if (endDate !== undefined && !isValidDateString(endDate)) {
    throw new AppError('Invalid endDate filter', 400);
  }

  return {
    startDate: startDate || null,
    endDate: endDate || null,
  };
}

// Validate optional pagination query parameters (?page=1&limit=20).

export function validatePaginationParams(query = {}) {
  const rawPage = query.page ?? '1';
  const rawLimit = query.limit ?? '20';

  const page = Number(rawPage);
  if (!Number.isInteger(page) || page < 1) {
    throw new AppError('Page must be a positive whole number.', 400);
  }

  const limit = Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError('Limit must be a whole number between 1 and 100.', 400);
  }

  return { page, limit };
}

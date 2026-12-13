const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Return today's local calendar date formatted as 'YYYY-MM-DD'.
 */
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Check that a string is a real calendar date in 'YYYY-MM-DD' format.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
}

/**
 * Return true if the given 'YYYY-MM-DD' date is after today's local date.
 */
export function isFutureDate(dateString) {
  return dateString > getTodayDateString();
}

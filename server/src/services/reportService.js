import {
  READING_SLOTS,
  findReadingsByUser,
  getReportStats,
} from '../models/readingModel.js';
import { getReportDateRanges } from '../utils/dateUtils.js';

function formatReportStats(range, stats) {
  const count = Number(stats?.count ?? 0);

  return {
    startDate: range.startDate,
    endDate: range.endDate,
    count,
    highest: count > 0 ? Number(stats.highest) : null,
    lowest: count > 0 ? Number(stats.lowest) : null,
    average: count > 0 ? Number(Number(stats.average).toFixed(1)) : null,
  };
}

function formatDailyReading(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    value: row.value,
  };
}

// Computes daily, month-to-date, and previous-month blood glucose reports for a user.
export async function getUserReports({ userId, selectedDate }) {
  const ranges = getReportDateRanges(selectedDate);

  const [dailyStats, monthToDateStats, monthlyStats, dailyRows] =
    await Promise.all([
      getReportStats({ userId, ...ranges.daily }),
      getReportStats({ userId, ...ranges.monthToDate }),
      getReportStats({ userId, ...ranges.monthly }),
      findReadingsByUser({ userId, ...ranges.daily }),
    ]);

  // Sort daily readings in chronological slot order (Morning -> After dinner).
  const dailyReadings = dailyRows
    .map(formatDailyReading)
    .sort((a, b) => READING_SLOTS.indexOf(a.slot) - READING_SLOTS.indexOf(b.slot));

  return {
    date: selectedDate,
    daily: {
      ...formatReportStats(ranges.daily, dailyStats),
      readings: dailyReadings,
    },
    monthToDate: formatReportStats(ranges.monthToDate, monthToDateStats),
    monthly: formatReportStats(ranges.monthly, monthlyStats),
  };
}

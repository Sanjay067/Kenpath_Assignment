import {
  READING_SLOTS,
  findReadingsByUser,
  getReportStats,
} from '../models/readingModel.js';
import { getReportDateRanges } from '../utils/dateUtils.js';
import {
  buildReportCacheKey,
  getCachedJson,
  setCachedJson,
} from './cacheService.js';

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

function formatReadingItem(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    value: row.value,
  };
}

function sortReadingsChronologically(rows) {
  return rows
    .map(formatReadingItem)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        READING_SLOTS.indexOf(a.slot) - READING_SLOTS.indexOf(b.slot)
    );
}

// Computes daily, month-to-date, and previous-month blood glucose reports for a user.
export async function getUserReports({ userId, selectedDate }) {


  const cacheKey = buildReportCacheKey(userId, selectedDate);
  const cachedReport = await getCachedJson(cacheKey);
  if (cachedReport) {
    return cachedReport;
  }

  const ranges = getReportDateRanges(selectedDate);

  const [
    dailyStats,
    monthToDateStats,
    monthlyStats,
    dailyRows,
    monthToDateRows,
  ] = await Promise.all([
    getReportStats({ userId, ...ranges.daily }),
    getReportStats({ userId, ...ranges.monthToDate }),
    getReportStats({ userId, ...ranges.monthly }),
    findReadingsByUser({ userId, ...ranges.daily }),
    findReadingsByUser({ userId, ...ranges.monthToDate }),
  ]);

  const report = {
    date: selectedDate,
    daily: {
      ...formatReportStats(ranges.daily, dailyStats),
      readings: sortReadingsChronologically(dailyRows),
    },
    monthToDate: {
      ...formatReportStats(ranges.monthToDate, monthToDateStats),
      readings: sortReadingsChronologically(monthToDateRows),
    },
    monthly: formatReportStats(ranges.monthly, monthlyStats),
  };

  await setCachedJson(cacheKey, report);
  return report;
}

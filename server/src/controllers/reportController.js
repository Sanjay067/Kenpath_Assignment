import { getUserReports } from '../services/reportService.js';
import { AppError } from '../utils/AppError.js';
import { getTodayDateString, isValidDateString } from '../utils/dateUtils.js';

// GET /api/reports?date=YYYY-MM-DD


export async function getReports(req, res) {
  const selectedDate = req.query.date ?? getTodayDateString();

  if (!isValidDateString(selectedDate)) {
    throw new AppError('Please select a valid date', 400);
  }

  const report = await getUserReports({
    userId: req.user.id,
    selectedDate,
  });

  res.status(200).json(report);
}

import {
  getAssignedPatientReports,
  listAssignedPatients,
} from '../services/doctorService.js';
import { AppError } from '../utils/AppError.js';
import { getTodayDateString, isValidDateString } from '../utils/dateUtils.js';
import { parseReadingId } from '../validators/readingValidator.js';

// GET /api/doctor/patients
export async function listPatients(req, res) {
  const patients = await listAssignedPatients(req.user.id);
  res.status(200).json({ patients });
}

// GET /api/doctor/patients/:patientId/reports?date=YYYY-MM-DD
export async function getPatientReports(req, res) {
  const patientId = parseReadingId(req.params.patientId);
  const selectedDate = req.query.date ?? getTodayDateString();

  if (!isValidDateString(selectedDate)) {
    throw new AppError('Please select a valid date', 400);
  }

  const report = await getAssignedPatientReports({
    doctorId: req.user.id,
    patientId,
    selectedDate,
  });

  res.status(200).json(report);
}

import {
  findPatientsByDoctorId,
  isPatientAssignedToDoctor,
} from '../models/doctorModel.js';
import { getUserReports } from './reportService.js';
import { AppError } from '../utils/AppError.js';

// List patients assigned to the logged-in doctor.
export async function listAssignedPatients(doctorId) {
  return findPatientsByDoctorId(doctorId);
}

// Return reports for a patient only if they are assigned to the logged-in doctor.
export async function getAssignedPatientReports({
  doctorId,
  patientId,
  selectedDate,
}) {
  const assigned = await isPatientAssignedToDoctor({ doctorId, patientId });
  if (!assigned) {
    throw new AppError('You are not assigned to this patient.', 403);
  }

  return getUserReports({ userId: patientId, selectedDate });
}

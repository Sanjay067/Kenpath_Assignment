import { query } from '../config/db.js';

// Link a patient user to a doctor user (safe to call if already assigned).
export async function assignPatientToDoctor({ doctorId, patientId }) {
  await query(
    `INSERT INTO doctor_patients (doctor_id, patient_id)
     VALUES ($1, $2)
     ON CONFLICT (doctor_id, patient_id) DO NOTHING`,
    [doctorId, patientId]
  );
}

// Fetch all patients assigned to a doctor.
export async function findPatientsByDoctorId(doctorId) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1 AND u.role = 'patient'
     ORDER BY u.name ASC, u.id ASC`,
    [doctorId]
  );
  return rows;
}

// Check whether a given patient is assigned to the given doctor.
export async function isPatientAssignedToDoctor({ doctorId, patientId }) {
  const { rows } = await query(
    `SELECT 1
     FROM doctor_patients
     WHERE doctor_id = $1 AND patient_id = $2`,
    [doctorId, patientId]
  );
  return rows.length > 0;
}

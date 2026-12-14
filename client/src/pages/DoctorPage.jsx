import { useEffect, useState } from 'react';
import { getDoctorPatients } from '../services/api';
import ReportsPage from './ReportsPage';
import './DoctorPage.css';

export default function DoctorPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    getDoctorPatients()
      .then((data) => {
        if (!cancelled) {
          setPatients(data.patients);
          if (data.patients.length > 0) {
            setSelectedPatientId(String(data.patients[0].id));
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedPatient = patients.find(
    (p) => String(p.id) === selectedPatientId
  );

  return (
    <div className="section-stack">
      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Assigned Patients</h2>
            <p className="muted-text">
              Select an assigned patient to view their blood glucose reports.
            </p>
          </div>
        </div>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <label className="field doctor-patient-select">
          <span>Patient</span>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            disabled={loading || patients.length === 0}
          >
            {patients.length === 0 ? (
              <option value="">No patients assigned yet</option>
            ) : (
              patients.map((patient) => (
                <option key={patient.id} value={String(patient.id)}>
                  {patient.name} ({patient.email})
                </option>
              ))
            )}
          </select>
        </label>
      </section>

      {loading ? (
        <section className="card">
          <p className="muted-text">Loading assigned patients...</p>
        </section>
      ) : !selectedPatient ? (
        <section className="card">
          <div className="empty-state">
            No patients are assigned to your account yet.
          </div>
        </section>
      ) : (
        <ReportsPage
          key={selectedPatient.id}
          patientId={selectedPatient.id}
          title={`${selectedPatient.name} — Reports`}
          subtitle={`Viewing reports for ${selectedPatient.email}`}
        />
      )}
    </div>
  );
}

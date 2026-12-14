import { useEffect, useState } from 'react';
import MonthlyChart from '../components/MonthlyChart';
import ReportCard from '../components/ReportCard';
import { getDoctorPatientReports, getReports } from '../services/api';
import { getTodayDateString, READING_SLOTS } from '../utils/dateUtils';
import './ReportsPage.css';

export default function ReportsPage({
  patientId = null,
  title = 'Glucose Reports',
  subtitle = 'View daily, month-to-date, and previous-month summaries.',
}) {
  const today = getTodayDateString();
  const [draftDate, setDraftDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const requestPromise = patientId
      ? getDoctorPatientReports(patientId, selectedDate)
      : getReports(selectedDate);

    requestPromise
      .then((data) => {
        if (!cancelled) {
          setReports(data);
          setError('');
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
  }, [patientId, selectedDate]);

  function handleApplyDate(event) {
    event.preventDefault();
    if (!draftDate || draftDate === selectedDate) return;
    setLoading(true);
    setError('');
    setSelectedDate(draftDate);
  }

  function handleResetToday() {
    setDraftDate(today);
    if (selectedDate === today) return;
    setLoading(true);
    setError('');
    setSelectedDate(today);
  }

  return (
    <div className="section-stack">
      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">{title}</h2>
            <p className="muted-text">{subtitle}</p>
          </div>

          <form className="filter-bar" onSubmit={handleApplyDate}>
            <label htmlFor="report-date-picker" className="muted-text">
              Selected date:
            </label>
            <input
              id="report-date-picker"
              type="date"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
            />
            <button
              type="submit"
              className="btn-primary"
              disabled={!draftDate || (loading && draftDate === selectedDate)}
            >
              View
            </button>
            {(draftDate !== today || selectedDate !== today) && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResetToday}
              >
                Today
              </button>
            )}
          </form>
        </div>
      </section>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      {loading && !reports ? (
        <section className="card">
          <p className="muted-text">Loading reports...</p>
        </section>
      ) : (
        reports && (
          <>
            <div className="reports-pair">
              <ReportCard
                title="Daily Report"
                report={reports.daily}
                emptyMessage="No readings recorded on this date."
              >
                <div className="daily-readings">
                  <h3 className="subheading">Readings by slot</h3>
                  <ul className="daily-readings-list">
                    {READING_SLOTS.map((slot) => {
                      const match = reports.daily.readings.find(
                        (item) => item.slot === slot
                      );
                      return (
                        <li key={slot} className="daily-reading-item">
                          <span>{slot}</span>
                          {match ? (
                            <strong>{match.value} mg/dl</strong>
                          ) : (
                            <span className="muted-text">Not recorded</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </ReportCard>

              <MonthlyChart monthToDate={reports.monthToDate} />
            </div>

            <div className="reports-pair">
              <ReportCard
                title="Month-to-date"
                report={reports.monthToDate}
                emptyMessage="No readings recorded in this month-to-date range."
              />

              <ReportCard
                title="Monthly (Previous Month)"
                report={reports.monthly}
                emptyMessage="No readings recorded in the previous month."
              />
            </div>
          </>
        )
      )}
    </div>
  );
}

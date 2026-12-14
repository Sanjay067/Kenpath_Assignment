import { formatRangeLabel } from '../utils/dateUtils';
import './ReportCard.css';

export default function ReportCard({ title, report, emptyMessage, children }) {
  const dateLabel = formatRangeLabel(report.startDate, report.endDate);

  return (
    <section className="card">
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
        <span className="muted-text">{dateLabel}</span>
      </div>

      {report.count === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-box">
              <span className="stat-label">Highest</span>
              <strong className="stat-value">{report.highest} mg/dl</strong>
            </div>

            <div className="stat-box">
              <span className="stat-label">Lowest</span>
              <strong className="stat-value">{report.lowest} mg/dl</strong>
            </div>

            <div className="stat-box">
              <span className="stat-label">Average</span>
              <strong className="stat-value">
                {Number(report.average).toFixed(1)} mg/dl
              </strong>
            </div>

            <div className="stat-box">
              <span className="stat-label">Readings</span>
              <strong className="stat-value">{report.count}</strong>
            </div>
          </div>

          {children}
        </>
      )}
    </section>
  );
}

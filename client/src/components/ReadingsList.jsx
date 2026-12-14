import { formatDisplayDate } from '../utils/dateUtils';
import './ReadingsList.css';

export default function ReadingsList({
  readings,
  pagination,
  loading,
  dateFilter,
  onDateFilterChange,
  onPageChange,
  onEdit,
  onDelete,
}) {
  return (
    <section className="card">
      <div className="section-header">
        <h2 className="section-title">Your readings</h2>

        <div className="filter-bar">
          <label htmlFor="readings-date-filter" className="muted-text">
            Filter date:
          </label>
          <input
            id="readings-date-filter"
            type="date"
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value)}
          />
          {dateFilter && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onDateFilterChange('')}
            >
              Show all
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="muted-text">Loading readings...</p>
      ) : readings.length === 0 ? (
        <div className="empty-state">
          {dateFilter
            ? `No readings recorded for ${formatDisplayDate(dateFilter)}.`
            : 'No readings yet. Add your first blood glucose reading above.'}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="readings-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time slot</th>
                <th>Value (mg/dl)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((reading) => (
                <tr key={reading.id}>
                  <td>{formatDisplayDate(reading.date)}</td>
                  <td>{reading.slot}</td>
                  <td>
                    <strong>{reading.value}</strong> mg/dl
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onEdit(reading)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onDelete(reading.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pagination.total > 0 && (
            <div className="pagination-bar">
              <span className="muted-text">
                Total: {pagination.total}{' '}
                {pagination.total === 1 ? 'reading' : 'readings'}
              </span>

              {pagination.totalPages > 1 && (
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={pagination.page <= 1}
                    onClick={() => onPageChange(pagination.page - 1)}
                  >
                    Previous
                  </button>
                  <span className="muted-text">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => onPageChange(pagination.page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

import { useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import ReadingForm from '../components/ReadingForm';
import ReadingsList from '../components/ReadingsList';
import { formatDisplayDate } from '../utils/dateUtils';
import {
  createReading,
  deleteReading,
  getReadings,
  updateReading,
} from '../services/api';

const PAGE_LIMIT = 20;

export default function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [editingReading, setEditingReading] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getReadings({ date: dateFilter, page, limit: PAGE_LIMIT })
      .then((data) => {
        if (!cancelled) {
          setReadings(data.readings);
          setPagination(data.pagination);
          setPageError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPageError(err.message);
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
  }, [dateFilter, page]);

  function handleDateFilterChange(nextDate) {
    setLoading(true);
    setPageError('');
    setDateFilter(nextDate);
    setPage(1);
  }

  function handlePageChange(nextPage) {
    setLoading(true);
    setPageError('');
    setPage(nextPage);
  }

  async function refreshReadings(targetPage = page) {
    const data = await getReadings({
      date: dateFilter,
      page: targetPage,
      limit: PAGE_LIMIT,
    });
    setReadings(data.readings);
    setPagination(data.pagination);
  }

  async function handleSave(payload) {
    setSuccessMessage('');

    if (editingReading) {
      await updateReading(editingReading.id, payload);
      setEditingReading(null);
      setSuccessMessage('Reading updated.');
      await refreshReadings(page);
    } else {
      await createReading(payload);
      setSuccessMessage('Reading added.');
      if (page !== 1) {
        setPage(1);
      } else {
        await refreshReadings(1);
      }
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setDeleting(true);
    setPageError('');
    setSuccessMessage('');
    try {
      await deleteReading(id);
      if (editingReading?.id === id) {
        setEditingReading(null);
      }
      setPendingDelete(null);
      setSuccessMessage('Reading deleted.');

      if (readings.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await refreshReadings(page);
      }
    } catch (err) {
      setPageError(err.message);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="section-stack">
      {pageError && (
        <div className="alert-error" role="alert">
          {pageError}
        </div>
      )}

      {successMessage && (
        <div className="alert-success" role="status">
          {successMessage}
        </div>
      )}

      <ReadingForm
        key={editingReading ? `edit-${editingReading.id}` : 'create'}
        editingReading={editingReading}
        onSave={handleSave}
        onCancelEdit={() => setEditingReading(null)}
      />

      <ReadingsList
        readings={readings}
        pagination={pagination}
        loading={loading}
        dateFilter={dateFilter}
        onDateFilterChange={handleDateFilterChange}
        onPageChange={handlePageChange}
        onEdit={(reading) => {
          setSuccessMessage('');
          setEditingReading(reading);
        }}
        onDelete={(reading) => setPendingDelete(reading)}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete reading?"
        message={
          pendingDelete
            ? `Delete ${pendingDelete.slot} (${pendingDelete.value} mg/dl) on ${formatDisplayDate(pendingDelete.date)}?`
            : ''
        }
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

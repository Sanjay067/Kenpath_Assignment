import { useEffect, useState } from 'react';
import ReadingForm from '../components/ReadingForm';
import ReadingsList from '../components/ReadingsList';
import {
  createReading,
  deleteReading,
  getReadings,
  updateReading,
} from '../services/api';

export default function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [editingReading, setEditingReading] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getReadings(dateFilter)
      .then((data) => {
        if (!cancelled) {
          setReadings(data.readings);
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
  }, [dateFilter]);

  function handleDateFilterChange(nextDate) {
    setLoading(true);
    setPageError('');
    setDateFilter(nextDate);
  }

  async function refreshReadings() {
    const data = await getReadings(dateFilter);
    setReadings(data.readings);
  }

  async function handleSave(payload) {
    setSuccessMessage('');

    if (editingReading) {
      await updateReading(editingReading.id, payload);
      setEditingReading(null);
      setSuccessMessage('Reading updated.');
    } else {
      await createReading(payload);
      setSuccessMessage('Reading added.');
    }

    await refreshReadings();
  }

  async function handleDelete(id) {
    setPageError('');
    setSuccessMessage('');
    try {
      await deleteReading(id);
      if (editingReading?.id === id) {
        setEditingReading(null);
      }
      setSuccessMessage('Reading deleted.');
      await refreshReadings();
    } catch (err) {
      setPageError(err.message);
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
        loading={loading}
        dateFilter={dateFilter}
        onDateFilterChange={handleDateFilterChange}
        onEdit={(reading) => {
          setSuccessMessage('');
          setEditingReading(reading);
        }}
        onDelete={handleDelete}
      />
    </div>
  );
}

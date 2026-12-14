import { useState } from 'react';
import { READING_SLOTS, getTodayDateString } from '../utils/dateUtils';
import './ReadingForm.css';

function validateReadingForm({ date, slot, value }) {
  const today = getTodayDateString();

  if (!date) {
    return 'Please select a valid date.';
  }
  if (date > today) {
    return 'Date cannot be in the future.';
  }
  if (!READING_SLOTS.includes(slot)) {
    return 'Please select a valid time slot.';
  }
  if (value === '' || value === null || value === undefined) {
    return 'Please enter a glucose value.';
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 40 || parsed > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  return '';
}

export default function ReadingForm({
  editingReading,
  onSave,
  onCancelEdit,
}) {
  const today = getTodayDateString();
  const [date, setDate] = useState(editingReading?.date || today);
  const [slot, setSlot] = useState(editingReading?.slot || READING_SLOTS[0]);
  const [value, setValue] = useState(
    editingReading ? String(editingReading.value) : ''
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(editingReading);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const validationError = validateReadingForm({ date, slot, value });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({ date, slot, value: Number(value) });
      if (!isEditing) {
        setValue('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card">
      <h2 className="section-title">
        {isEditing ? 'Edit reading' : 'Add reading'}
      </h2>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="reading-form-grid" noValidate>
        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Time slot</span>
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            {READING_SLOTS.map((slotOption) => (
              <option key={slotOption} value={slotOption}>
                {slotOption}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Glucose (mg/dl)</span>
          <input
            type="number"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="40 - 600"
            required
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : 'Add reading'}
          </button>

          {isEditing && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancelEdit}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import ReadingForm from './ReadingForm';
import { getTodayDateString, READING_SLOTS } from '../utils/dateUtils';

function getFutureDateString() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const day = String(tomorrow.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('ReadingForm', () => {
  test('renders date defaulted to today, all 4 slots, and glucose input', () => {
    render(<ReadingForm onSave={vi.fn()} />);

    const dateInput = screen.getByLabelText(/date/i);
    expect(dateInput).toHaveValue(getTodayDateString());

    const slotSelect = screen.getByLabelText(/time slot/i);
    expect(slotSelect).toHaveValue(READING_SLOTS[0]);
    for (const slot of READING_SLOTS) {
      expect(screen.getByRole('option', { name: slot })).toBeInTheDocument();
    }

    expect(screen.getByLabelText(/glucose/i)).toHaveValue(null);
  });

  test('shows error when glucose value is missing', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<ReadingForm onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a glucose value.'
    );
    expect(onSave).not.toHaveBeenCalled();
  });

  test('shows error when glucose value is outside 40-600 or not a whole number', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<ReadingForm onSave={onSave} />);

    const valueInput = screen.getByLabelText(/glucose/i);
    const submitBtn = screen.getByRole('button', { name: /add reading/i });

    for (const invalid of ['39', '601', '120.5']) {
      await user.clear(valueInput);
      await user.type(valueInput, invalid);
      await user.click(submitBtn);

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Value must be between 40 and 600 mg/dl.'
      );
      expect(onSave).not.toHaveBeenCalled();
    }
  });

  test('shows error when selected date is in the future', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<ReadingForm onSave={onSave} />);

    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, getFutureDateString());
    await user.type(screen.getByLabelText(/glucose/i), '110');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Date cannot be in the future.'
    );
    expect(onSave).not.toHaveBeenCalled();
  });

  test('calls onSave with valid data and clears value after adding', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ReadingForm onSave={onSave} />);

    await user.selectOptions(
      screen.getByLabelText(/time slot/i),
      'After lunch'
    );
    await user.type(screen.getByLabelText(/glucose/i), '142');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({
      date: getTodayDateString(),
      slot: 'After lunch',
      value: 142,
    });
    expect(screen.getByLabelText(/glucose/i)).toHaveValue(null);
  });

  test('displays server validation error returned by onSave', async () => {
    const user = userEvent.setup();
    const onSave = vi
      .fn()
      .mockRejectedValue(
        new Error('You already have an After lunch reading for this date.')
      );
    render(<ReadingForm onSave={onSave} />);

    await user.selectOptions(
      screen.getByLabelText(/time slot/i),
      'After lunch'
    );
    await user.type(screen.getByLabelText(/glucose/i), '142');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });

  test('pre-fills fields in edit mode and triggers onCancelEdit', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onCancelEdit = vi.fn();

    render(
      <ReadingForm
        editingReading={{
          id: 5,
          date: '2026-12-10',
          slot: 'After dinner',
          value: 155,
        }}
        onSave={onSave}
        onCancelEdit={onCancelEdit}
      />
    );

    expect(screen.getByLabelText(/date/i)).toHaveValue('2026-12-10');
    expect(screen.getByLabelText(/time slot/i)).toHaveValue('After dinner');
    expect(screen.getByLabelText(/glucose/i)).toHaveValue(155);

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
  });
});

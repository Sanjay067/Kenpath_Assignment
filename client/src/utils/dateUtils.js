export const READING_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateString) {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRangeLabel(startDate, endDate) {
  if (!startDate || !endDate) return '';
  if (startDate === endDate) {
    return formatDisplayDate(startDate);
  }

  const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
  const [endYear] = endDate.split('-').map(Number);

  if (startYear === endYear) {
    const startShort = new Date(startYear, startMonth - 1, startDay).toLocaleDateString(
      'en-GB',
      { day: 'numeric', month: 'short' }
    );
    return `${startShort} – ${formatDisplayDate(endDate)}`;
  }

  return `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;
}

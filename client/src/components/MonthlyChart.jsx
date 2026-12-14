import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDisplayDate, formatRangeLabel } from '../utils/dateUtils';
import './MonthlyChart.css';

function formatShortDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

function buildDailyAverageData(readings) {
  const grouped = new Map();

  for (const item of readings) {
    const existing = grouped.get(item.date);
    if (existing) {
      existing.sum += item.value;
      existing.count += 1;
    } else {
      grouped.set(item.date, { sum: item.value, count: 1 });
    }
  }

  return Array.from(grouped.entries()).map(([date, { sum, count }]) => ({
    date,
    shortDate: formatShortDate(date),
    fullDate: formatDisplayDate(date),
    value: Number((sum / count).toFixed(1)),
    subtitle: `${count} ${count === 1 ? 'reading' : 'readings'} (daily avg)`,
  }));
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div>
        <strong>{point.value} mg/dl</strong>
      </div>
      <div className="muted-text">{point.fullDate}</div>
      <div className="muted-text">{point.subtitle}</div>
    </div>
  );
}

export default function MonthlyChart({ monthToDate }) {
  const [viewMode, setViewMode] = useState('all');
  const readings = monthToDate?.readings || [];
  const rangeLabel = formatRangeLabel(
    monthToDate.startDate,
    monthToDate.endDate
  );

  const isDailyAvg = viewMode === 'dailyAverage';
  const chartData = isDailyAvg
    ? buildDailyAverageData(readings)
    : readings.map((item) => ({
        ...item,
        shortDate: formatShortDate(item.date),
        fullDate: formatDisplayDate(item.date),
        subtitle: item.slot,
      }));

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            {isDailyAvg ? 'Monthly Daily Average' : 'Monthly Readings Trend'}
          </h2>
          <span className="muted-text">{rangeLabel}</span>
        </div>

        {readings.length > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              setViewMode(isDailyAvg ? 'all' : 'dailyAverage')
            }
          >
            {isDailyAvg ? 'Show all readings' : 'Show daily average'}
          </button>
        )}
      </div>

      {chartData.length === 0 ? (
        <div className="empty-state">
          No readings recorded in this month-to-date range to chart.
        </div>
      ) : (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#ddd6fe" />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 12, fill: '#475569' }}
              />
              <YAxis
                domain={['auto', 'auto']}
                unit=" mg/dl"
                width={75}
                tick={{ fontSize: 12, fill: '#475569' }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={{ r: 4, fill: '#4f46e5' }}
                activeDot={{ r: 6 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

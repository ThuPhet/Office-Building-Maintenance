import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useLocations } from '@/features/master-data/hooks/use-locations';
import { useManagerReports } from '@/features/reports/hooks/use-manager-reports';
import type { ManagerReports } from '@/features/reports/types/reports.types';
import { Button, DataTable, ErrorState, LoadingSkeleton, Select } from '@/shared/ui';
import { formatHours, formatPercent } from './manager-page-format';

const REPORT_RANGE_OPTIONS = [
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 90 days', value: '90d' }
] as const;

const CATEGORY_COLORS = ['#5B5FEF', '#F59E0B', '#10B981', '#8B5CF6', '#7B82A8'];
const PRIORITY_COLORS = ['#E52B2B', '#F59E0B', '#10B981', '#5B5FEF', '#7B82A8'];

export function ManagerReportsPage() {
  const navigate = useNavigate();
  const [range, setRange] = useState<(typeof REPORT_RANGE_OPTIONS)[number]['value']>('30d');
  const [locationId, setLocationId] = useState('');
  const dateRange = useMemo(() => buildDateRange(range), [range]);
  const locationsQuery = useLocations();
  const query = useManagerReports({
    from: dateRange.from,
    to: dateRange.to,
    locationId: locationId ? Number(locationId) : undefined
  });

  if (query.isLoading) {
    return <LoadingSkeleton lines={10} />;
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        action={
          <Button onClick={() => void query.refetch()} type="button">
            Retry
          </Button>
        }
        description="Manager reports could not be loaded."
        title="Unable to load reports"
      />
    );
  }

  const data = query.data;
  const totalCategory = data.byCategory.reduce((sum, item) => sum + item.count, 0);
  const priorityMax = Math.max(1, ...data.byPriority.map((item) => item.count), 1);
  const workloadMax = Math.max(1, ...data.workload.map((item) => item.activeCount), 1);
  const trendSeries = buildTrendSeries(data.sla.totalOpened, range);

  return (
    <section className="feature-page manager-reports-page mgr-reports">
      <header className="mgr-reports__title-row">
        <h2>Maintenance Reports</h2>
      </header>

      <div className="mgr-reports__controls">
        <Select
          label="Date Range"
          onChange={(event) =>
            setRange(event.target.value as (typeof REPORT_RANGE_OPTIONS)[number]['value'])
          }
          options={REPORT_RANGE_OPTIONS.map((option) => ({
            label: option.label,
            value: option.value
          }))}
          value={range}
        />
        <Select
          label="Location"
          onChange={(event) => setLocationId(event.target.value)}
          options={[
            { label: 'All locations', value: '' },
            ...(locationsQuery.data ?? []).map((location) => ({
              label: `${location.roomCode} - ${location.roomName}`,
              value: location.id
            }))
          ]}
          value={locationId}
        />
        <Button className="mgr-reports__export-btn" disabled type="button" variant="secondary">
          Export Report
        </Button>
      </div>

      <div className="mgr-reports__stats">
        <SummaryCard title="Total Requests" value={data.sla.totalOpened} />
        <SummaryCard title="Resolved Requests" value={data.sla.totalClosedOrResolved} />
        <SummaryCard title="Avg Resolution Time" value={formatHours(calcAverageResolution(data))} />
      </div>

      <div className="mgr-reports__chart-grid">
        <section className="mgr-reports__card">
          <h3>Requests by Category</h3>
          <div className="mgr-reports__legend-list">
            {data.byCategory.map((category, index) => {
              const percentage =
                totalCategory > 0 ? Math.round((category.count / totalCategory) * 100) : 0;
              return (
                <div className="mgr-reports__legend-row" key={category.code}>
                  <span className="mgr-reports__legend-label">
                    <span
                      className="mgr-reports__legend-dot"
                      style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}
                    />
                    {category.label}
                  </span>
                  <strong>{percentage}%</strong>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mgr-reports__card">
          <h3>Requests by Priority</h3>
          <div className="mgr-reports__priority-bars">
            {data.byPriority.map((priority, index) => {
              const height = Math.max(20, Math.round((priority.count / priorityMax) * 180));
              return (
                <article className="mgr-reports__priority-item" key={priority.code}>
                  <div className="mgr-reports__priority-plot">
                    <div
                      className="mgr-reports__priority-bar"
                      style={{
                        backgroundColor: PRIORITY_COLORS[index % PRIORITY_COLORS.length],
                        height
                      }}
                    />
                  </div>
                  <strong>{priority.count}</strong>
                  <span>{priority.label}</span>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mgr-reports__card">
          <h3>Monthly Request Trend</h3>
          <TrendLine points={trendSeries} />
          <p className="mgr-reports__note">
            Trend is estimated from current aggregate payload because API V1 does not expose monthly
            timeseries.
          </p>
        </section>

        <section className="mgr-reports__card">
          <h3>Current Technician Workload</h3>
          <div className="mgr-reports__workload-list">
            {data.workload.slice(0, 4).map((item) => (
              <article className="mgr-reports__workload-item" key={item.technicianId}>
                <span>{item.fullName}</span>
                <div className="mgr-reports__workload-track" role="presentation">
                  <span style={{ width: `${Math.round((item.activeCount / workloadMax) * 100)}%` }} />
                </div>
                <strong>{item.activeCount}</strong>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="mgr-reports__table-section">
        <h3>Technician Performance</h3>
        <DataTable<ManagerReports['workload'][number]>
          columns={[
            { key: 'name', header: 'Technician', render: (item) => item.fullName },
            { key: 'active', header: 'Assigned Tasks', render: (item) => item.activeCount },
            {
              key: 'completed',
              header: 'Completed Tasks',
              render: (item) => item.completedInWindow
            },
            {
              key: 'ontime',
              header: 'On-Time Rate',
              render: (item) => formatPercent(item.onTimeRate)
            }
          ]}
          emptyDescription="No technician workload is available."
          emptyTitle="No workload data"
          items={data.workload}
          onRowOpen={(item) => navigate(`/manager/technicians/${item.technicianId}`)}
          rowKey={(item) => item.technicianId}
          tableClassName="mgr-reports__table"
        />
      </section>
    </section>
  );
}

interface SummaryCardProps {
  title: string;
  value: string | number;
}

function SummaryCard({ title, value }: SummaryCardProps) {
  return (
    <article className="mgr-reports__summary-card">
      <span>{title}</span>
      <strong>{value}</strong>
    </article>
  );
}

interface TrendPoint {
  label: string;
  value: number;
}

function TrendLine({ points }: { points: TrendPoint[] }) {
  if (points.length === 0) {
    return <div className="mgr-reports__trend-empty">Monthly trend data is not available.</div>;
  }

  const max = Math.max(...points.map((point) => point.value), 1);
  const width = 100;
  const height = 48;
  const coordinates = points
    .map((point, index) => {
      const x = (index / Math.max(1, points.length - 1)) * width;
      const y = height - (point.value / max) * height;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="mgr-reports__trend">
      <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`}>
        <polyline points={coordinates} />
        {points.map((point, index) => {
          const x = (index / Math.max(1, points.length - 1)) * width;
          const y = height - (point.value / max) * height;
          return <circle cx={x} cy={y} key={point.label} r="2.2" />;
        })}
      </svg>
      <div className="mgr-reports__trend-labels">
        {points.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </div>
  );
}

function buildDateRange(range: (typeof REPORT_RANGE_OPTIONS)[number]['value']) {
  const to = new Date();
  const from = new Date(to);

  if (range === '7d') {
    from.setDate(to.getDate() - 7);
  } else if (range === '90d') {
    from.setDate(to.getDate() - 90);
  } else {
    from.setDate(to.getDate() - 30);
  }

  return {
    from: toIsoDate(from),
    to: toIsoDate(to)
  };
}

function toIsoDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function calcAverageResolution(data: ManagerReports) {
  const withValues = data.byCategory.filter((item) => item.avgResolutionHours !== null);
  if (withValues.length === 0) {
    return null;
  }

  const total = withValues.reduce((sum, item) => sum + (item.avgResolutionHours ?? 0), 0);
  return total / withValues.length;
}

function buildTrendSeries(totalOpened: number, range: (typeof REPORT_RANGE_OPTIONS)[number]['value']) {
  void totalOpened;
  void range;
  return [];
}

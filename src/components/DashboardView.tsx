import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Compass,
  FolderOpen,
  Plus,
} from 'lucide-react';
import {
  AnimalReport,
  REPORT_STATUS_ORDER,
  ReportStatus,
  STATUS_STYLES,
  URGENCY_LEVELS,
  URGENCY_STYLES,
  UrgencyLevel,
} from '../types/report';
import { AnimalIcon } from './AnimalIcon';

interface DashboardViewProps {
  reports: AnimalReport[];
  isLoading: boolean;
  onReportClick: () => void;
  onViewNearby: () => void;
}

const ANIMAL_BAR_COLORS: string[] = [
  '#1c4a38',
  '#e4654b',
  '#cf7e19',
  '#236b9c',
  '#5d7b52',
  '#a15d7a',
  '#6b7e73',
];

function formatPercent(count: number, total: number): string {
  if (total === 0) return '0%';
  return `${Math.round((count / total) * 100)}%`;
}

export function DashboardView({
  reports,
  isLoading,
  onReportClick,
  onViewNearby,
}: DashboardViewProps) {
  const [hoveredStatus, setHoveredStatus] = useState<ReportStatus | null>(null);
  const [hoveredAnimal, setHoveredAnimal] = useState<string | null>(null);
  const [hoveredUrgency, setHoveredUrgency] = useState<UrgencyLevel | null>(null);

  const stats = useMemo(() => {
    const statusCounts: Record<ReportStatus, number> = {
      New: 0,
      Assigned: 0,
      'In progress': 0,
      Resolved: 0,
    };

    const urgencyCounts: Record<
      UrgencyLevel,
      { total: number; open: number; resolved: number }
    > = {
      Low: { total: 0, open: 0, resolved: 0 },
      Medium: { total: 0, open: 0, resolved: 0 },
      High: { total: 0, open: 0, resolved: 0 },
    };

    const animalMap = new Map<
      string,
      { type: string; total: number; open: number; resolved: number }
    >();

    reports.forEach((report) => {
      statusCounts[report.status] += 1;
      const isResolved = report.status === 'Resolved';

      urgencyCounts[report.urgency].total += 1;
      if (isResolved) {
        urgencyCounts[report.urgency].resolved += 1;
      } else {
        urgencyCounts[report.urgency].open += 1;
      }

      const rawType = report.animalType.trim() || 'Other';
      const existing = animalMap.get(rawType) ?? {
        type: rawType,
        total: 0,
        open: 0,
        resolved: 0,
      };
      existing.total += 1;
      if (isResolved) {
        existing.resolved += 1;
      } else {
        existing.open += 1;
      }
      animalMap.set(rawType, existing);
    });

    const total = reports.length;
    const resolved = statusCounts.Resolved;
    const open = total - resolved;

    const animalBreakdown = Array.from(animalMap.values()).sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      return a.type.localeCompare(b.type);
    });

    const maxAnimalCount = animalBreakdown.reduce(
      (max, item) => Math.max(max, item.total),
      0
    );

    const maxUrgencyCount = URGENCY_LEVELS.reduce(
      (max, level) => Math.max(max, urgencyCounts[level].total),
      0
    );

    return {
      total,
      open,
      resolved,
      statusCounts,
      urgencyCounts,
      animalBreakdown,
      maxAnimalCount,
      maxUrgencyCount,
    };
  }, [reports]);

  // Donut chart geometry (SVG viewBox 220x220)
  const donutSize = 220;
  const donutRadius = 78;
  const donutStroke = 26;
  const circumference = 2 * Math.PI * donutRadius;

  const statusSegments = useMemo(() => {
    const nonZeroStatuses = REPORT_STATUS_ORDER.filter(
      (s) => stats.statusCounts[s] > 0
    );
    const gapLength = nonZeroStatuses.length > 1 ? 6 : 0;

    let cumulative = 0;
    return REPORT_STATUS_ORDER.map((status) => {
      const count = stats.statusCounts[status];
      const fraction = stats.total > 0 ? count / stats.total : 0;
      const rawLength = fraction * circumference;
      const drawLength =
        count > 0 ? Math.max(rawLength - gapLength, 4) : 0;
      const offset = -cumulative;
      cumulative += rawLength;

      return {
        status,
        count,
        fraction,
        drawLength,
        offset,
        color: STATUS_STYLES[status].color,
      };
    });
  }, [stats.statusCounts, stats.total, circumference]);

  const activeDonutInfo = hoveredStatus
    ? {
        label: hoveredStatus,
        count: stats.statusCounts[hoveredStatus],
        sublabel: `${formatPercent(stats.statusCounts[hoveredStatus], stats.total)} of reports`,
        color: STATUS_STYLES[hoveredStatus].color,
      }
    : {
        label: 'Total reports',
        count: stats.total,
        sublabel:
          stats.total > 0
            ? `${formatPercent(stats.resolved, stats.total)} resolved`
            : 'No data yet',
        color: '#1c4a38',
      };

  const resolutionRate =
    stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;

  if (isLoading) {
    return (
      <div className="aas-panel-enter flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-3xl border border-[#e6dac4] bg-[#fffdf8]"
            />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-3xl border border-[#e6dac4] bg-[#fffdf8]" />
          <div className="h-80 animate-pulse rounded-3xl border border-[#e6dac4] bg-[#fffdf8]" />
        </div>
        <div className="h-72 animate-pulse rounded-3xl border border-[#e6dac4] bg-[#fffdf8]" />
      </div>
    );
  }

  return (
    <div className="aas-panel-enter flex flex-col gap-5 sm:gap-6">
      {/* Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1c4a38] sm:text-3xl">
            Community rescue dashboard
          </h1>
          <p className="mt-1 text-sm text-[#5a6158]">
            Live overview of all public animal reports and rescue progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onViewNearby}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-4 py-2 text-sm font-bold text-[#1c4a38] transition-all duration-150 hover:bg-[#e4eee8]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore map</span>
          </button>
          <button
            type="button"
            onClick={onReportClick}
            className="aas-coral-shadow inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl bg-[#e4654b] px-4 py-2 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#cf5238]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            <span>Report an animal</span>
          </button>
        </div>
      </section>

      {/* Primary KPI cards: Total, Open, Resolved */}
      <section
        aria-label="Report totals"
        className="grid gap-4 sm:grid-cols-3"
      >
        {/* Total reports */}
        <article className="aas-card-shadow flex flex-col justify-between rounded-3xl border border-[#cde0d4] bg-[#e8f2ec] p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#1c4a38]">
              Total reports
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1c4a38] text-[#faf5ec]">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <div className="font-display text-4xl font-semibold tracking-tight text-[#1c4a38] tabular-nums sm:text-5xl">
              {stats.total}
            </div>
            <p className="mt-1.5 text-xs font-semibold text-[#3d5c4f]">
              {stats.animalBreakdown.length}{' '}
              {stats.animalBreakdown.length === 1 ? 'animal type' : 'animal types'}{' '}
              reported
            </p>
          </div>
        </article>

        {/* Open reports */}
        <article className="aas-card-shadow flex flex-col justify-between rounded-3xl border border-[#f0cec4] bg-[#fcf0ec] p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#9c3623]">
              Open reports
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e4654b] text-white">
              <FolderOpen className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <div className="font-display text-4xl font-semibold tracking-tight text-[#9c3623] tabular-nums sm:text-5xl">
              {stats.open}
            </div>
            <p className="mt-1.5 text-xs font-semibold text-[#7a4035] tabular-nums">
              {stats.statusCounts.New} New · {stats.statusCounts.Assigned}{' '}
              Assigned · {stats.statusCounts['In progress']} In progress
            </p>
          </div>
        </article>

        {/* Resolved reports */}
        <article className="aas-card-shadow flex flex-col justify-between rounded-3xl border border-[#e6dac4] bg-[#fbf3e1] p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#6e5621]">
              Resolved reports
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#257352] text-white">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <div className="font-display text-4xl font-semibold tracking-tight text-[#1f4d39] tabular-nums sm:text-5xl">
              {stats.resolved}
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full bg-[#e6dac0]"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-[#257352] transition-all duration-500"
                  style={{ width: `${resolutionRate}%` }}
                />
              </div>
              <span className="text-xs font-bold text-[#1f4d39] tabular-nums">
                {resolutionRate}%
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Empty state */}
      {stats.total === 0 ? (
        <section className="aas-card-shadow rounded-3xl border border-[#e6dac4] bg-[#fffdf8] px-6 py-14 text-center">
          <div className="mx-auto flex items-center justify-center gap-2">
            <AnimalIcon animalType="Dog" size="md" />
            <AnimalIcon animalType="Cat" size="md" />
            <AnimalIcon animalType="Bird" size="md" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-[#1f241f]">
            No reports to chart yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5a6158]">
            Once animal sighting reports are submitted, status, animal type, and
            urgency charts will appear here automatically.
          </p>
        </section>
      ) : (
        <>
          {/* Charts row 1: Status Donut + Urgency Columns */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Reports by status */}
            <section
              aria-label="Reports by status chart"
              className="aas-card-shadow flex flex-col rounded-3xl border border-[#e6dac4] bg-[#fffdf8] p-5 sm:p-6"
            >
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1f241f]">
                  Reports by status
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#6a685b]">
                  Hover or focus a segment to inspect each stage.
                </p>
              </div>

              <div className="mt-5 flex flex-1 flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-around">
                <div className="relative flex shrink-0 items-center justify-center">
                  <svg
                    width={donutSize}
                    height={donutSize}
                    viewBox={`0 0 ${donutSize} ${donutSize}`}
                    role="img"
                    aria-label={`Donut chart showing reports by status: ${REPORT_STATUS_ORDER.map(
                      (s) => `${s} ${stats.statusCounts[s]}`
                    ).join(', ')}`}
                    className="-rotate-90"
                  >
                    <circle
                      cx={donutSize / 2}
                      cy={donutSize / 2}
                      r={donutRadius}
                      fill="none"
                      stroke="#efe6d6"
                      strokeWidth={donutStroke}
                    />
                    {statusSegments.map((seg) => {
                      if (seg.count === 0) return null;
                      const isDimmed =
                        hoveredStatus !== null && hoveredStatus !== seg.status;
                      return (
                        <circle
                          key={seg.status}
                          cx={donutSize / 2}
                          cy={donutSize / 2}
                          r={donutRadius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={
                            hoveredStatus === seg.status
                              ? donutStroke + 5
                              : donutStroke
                          }
                          strokeDasharray={`${seg.drawLength} ${circumference}`}
                          strokeDashoffset={seg.offset}
                          strokeLinecap="round"
                          opacity={isDimmed ? 0.35 : 1}
                          onMouseEnter={() => setHoveredStatus(seg.status)}
                          onMouseLeave={() => setHoveredStatus(null)}
                          className="cursor-pointer transition-all duration-300"
                        />
                      );
                    })}
                  </svg>

                  {/* Center label */}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span
                      className="font-display text-4xl font-semibold leading-none tabular-nums transition-colors duration-200"
                      style={{ color: activeDonutInfo.color }}
                    >
                      {activeDonutInfo.count}
                    </span>
                    <span className="mt-1.5 text-xs font-extrabold text-[#1f241f]">
                      {activeDonutInfo.label}
                    </span>
                    <span className="mt-0.5 text-[11px] font-semibold text-[#6a685b] tabular-nums">
                      {activeDonutInfo.sublabel}
                    </span>
                  </div>
                </div>

                {/* Legend */}
                <ul className="w-full max-w-[240px] space-y-2.5" role="list">
                  {REPORT_STATUS_ORDER.map((status) => {
                    const count = stats.statusCounts[status];
                    const style = STATUS_STYLES[status];
                    const isActive = hoveredStatus === status;
                    return (
                      <li key={status}>
                        <button
                          type="button"
                          onMouseEnter={() => setHoveredStatus(status)}
                          onMouseLeave={() => setHoveredStatus(null)}
                          onFocus={() => setHoveredStatus(status)}
                          onBlur={() => setHoveredStatus(null)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition-colors ${
                            isActive ? 'bg-[#f5eee1]' : 'hover:bg-[#f7f2e8]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: style.color }}
                              aria-hidden="true"
                            />
                            <span className="text-sm font-bold text-[#1f241f]">
                              {status}
                            </span>
                          </span>
                          <span className="flex items-baseline gap-1.5 tabular-nums">
                            <span className="font-display text-lg font-semibold text-[#1f241f]">
                              {count}
                            </span>
                            <span className="w-9 text-right text-xs font-semibold text-[#6a685b]">
                              {formatPercent(count, stats.total)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>

            {/* Reports by urgency */}
            <section
              aria-label="Reports by urgency chart"
              className="aas-card-shadow flex flex-col rounded-3xl border border-[#e6dac4] bg-[#fffdf8] p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1f241f]">
                    Reports by urgency
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[#6a685b]">
                    Breakdown across Low, Medium, and High priority sightings.
                  </p>
                </div>
                {hoveredUrgency && (
                  <span className="shrink-0 text-right text-xs font-bold text-[#1c4a38] tabular-nums">
                    {stats.urgencyCounts[hoveredUrgency].open} open ·{' '}
                    {stats.urgencyCounts[hoveredUrgency].resolved} resolved
                  </span>
                )}
              </div>

              <div className="relative mt-6 flex flex-1 flex-col justify-end pt-4">
                {/* Subtle horizontal gridlines */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-6 bottom-12 flex flex-col justify-between"
                  aria-hidden="true"
                >
                  {[0, 1, 2, 3].map((line) => (
                    <div
                      key={line}
                      className="w-full border-t border-dashed border-[#ebe1ce]"
                    />
                  ))}
                </div>

                {/* Bars */}
                <div
                  className="relative z-10 grid grid-cols-3 items-end gap-4 sm:gap-7"
                  role="img"
                  aria-label={`Column chart showing reports by urgency: ${URGENCY_LEVELS.map(
                    (lvl) => `${lvl} ${stats.urgencyCounts[lvl].total}`
                  ).join(', ')}`}
                >
                  {URGENCY_LEVELS.map((level) => {
                    const data = stats.urgencyCounts[level];
                    const style = URGENCY_STYLES[level];
                    const heightPct =
                      stats.maxUrgencyCount > 0 && data.total > 0
                        ? Math.max(
                            Math.round(
                              (data.total / stats.maxUrgencyCount) * 100
                            ),
                            10
                          )
                        : 0;
                    const isActive = hoveredUrgency === level;
                    const isDimmed =
                      hoveredUrgency !== null && hoveredUrgency !== level;

                    return (
                      <button
                        key={level}
                        type="button"
                        onMouseEnter={() => setHoveredUrgency(level)}
                        onMouseLeave={() => setHoveredUrgency(null)}
                        onFocus={() => setHoveredUrgency(level)}
                        onBlur={() => setHoveredUrgency(null)}
                        className="group flex flex-col items-center focus:outline-none"
                      >
                        <div className="flex h-48 w-full max-w-[96px] flex-col items-center justify-end">
                          <span
                            className={`mb-1.5 font-display text-xl font-semibold tabular-nums transition-transform duration-200 ${
                              isActive ? 'scale-110' : ''
                            }`}
                            style={{ color: style.color }}
                          >
                            {data.total}
                          </span>
                          <div
                            className="w-full rounded-t-2xl rounded-b-md transition-all duration-500"
                            style={{
                              height:
                                data.total > 0 ? `${heightPct}%` : '6px',
                              backgroundColor:
                                data.total > 0 ? style.color : '#ebe1ce',
                              opacity: isDimmed ? 0.45 : 1,
                              boxShadow: isActive
                                ? `0 8px 20px -6px ${style.color}88`
                                : 'none',
                            }}
                          />
                        </div>

                        <div className="mt-3 text-center">
                          <div className="text-sm font-extrabold text-[#1f241f]">
                            {level}
                          </div>
                          <div className="text-xs font-semibold text-[#6a685b] tabular-nums">
                            {formatPercent(data.total, stats.total)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Chart 3: Reports by animal type (full width horizontal bars) */}
          <section
            aria-label="Reports by animal type chart"
            className="aas-card-shadow rounded-3xl border border-[#e6dac4] bg-[#fffdf8] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1f241f]">
                  Reports by animal type
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#6a685b]">
                  Sorted from most frequently reported to least.
                </p>
              </div>
              {hoveredAnimal && (() => {
                const match = stats.animalBreakdown.find(
                  (a) => a.type === hoveredAnimal
                );
                if (!match) return null;
                return (
                  <span className="text-xs font-bold text-[#1c4a38] tabular-nums">
                    {match.type}: {match.open} open · {match.resolved} resolved
                  </span>
                );
              })()}
            </div>

            <ul
              className="mt-5 space-y-3"
              role="img"
              aria-label={`Horizontal bar chart showing reports by animal type: ${stats.animalBreakdown
                .map((item) => `${item.type} ${item.total}`)
                .join(', ')}`}
            >
              {stats.animalBreakdown.map((item, idx) => {
                const barWidth =
                  stats.maxAnimalCount > 0
                    ? Math.max(
                        Math.round((item.total / stats.maxAnimalCount) * 100),
                        6
                      )
                    : 0;
                const barColor =
                  ANIMAL_BAR_COLORS[idx % ANIMAL_BAR_COLORS.length];
                const isDimmed =
                  hoveredAnimal !== null && hoveredAnimal !== item.type;

                return (
                  <li key={item.type}>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredAnimal(item.type)}
                      onMouseLeave={() => setHoveredAnimal(null)}
                      onFocus={() => setHoveredAnimal(item.type)}
                      onBlur={() => setHoveredAnimal(null)}
                      className={`grid w-full grid-cols-[120px_minmax(0,1fr)_74px] items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-all duration-200 sm:grid-cols-[160px_minmax(0,1fr)_96px] sm:gap-4 ${
                        hoveredAnimal === item.type
                          ? 'bg-[#f5eee1]'
                          : 'hover:bg-[#f7f2e8]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <AnimalIcon animalType={item.type} size="sm" />
                        <span className="truncate text-sm font-bold text-[#1f241f]">
                          {item.type}
                        </span>
                      </span>

                      <span className="h-4 w-full overflow-hidden rounded-full bg-[#efe6d6] sm:h-5">
                        <span
                          className="block h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: barColor,
                            opacity: isDimmed ? 0.45 : 1,
                          }}
                        />
                      </span>

                      <span className="flex items-baseline justify-end gap-1.5 text-right tabular-nums">
                        <span className="font-display text-lg font-semibold text-[#1f241f]">
                          {item.total}
                        </span>
                        <span className="text-xs font-semibold text-[#6a685b]">
                          {formatPercent(item.total, stats.total)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

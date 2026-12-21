import { ChevronRight, Plus, Star } from 'lucide-react';
import { AnimalReport, STATUS_STYLES } from '../types/report';
import { formatRelativeTime } from '../utils/geo';

interface MyReportsViewProps {
  reports: AnimalReport[];
  selectedReportId: string | null;
  onSelectReport: (reportId: string) => void;
  onCreateReport: () => void;
}

export function MyReportsView({
  reports,
  selectedReportId,
  onSelectReport,
  onCreateReport,
}: MyReportsViewProps) {
  if (reports.length === 0) {
    return (
      <section className="rounded-2xl border border-[#d9e0de] bg-white px-6 py-14 text-center shadow-xs">
        <h2 className="font-display text-xl font-bold tracking-tight text-[#14201c]">
          You haven&apos;t submitted any reports yet
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#53615d]">
          Reports you submit while signed in will appear here with their live status, team updates, and rating option once resolved.
        </p>
        <button
          type="button"
          onClick={onCreateReport}
          className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0f5c4e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0c4a3f]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Report an animal</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="My submitted reports"
      className="overflow-hidden rounded-2xl border border-[#d9e0de] bg-white shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-[#e6ebe9] px-4 py-3.5 sm:px-5">
        <div>
          <h2 className="font-display text-base font-bold tracking-tight text-[#14201c]">
            My reports
          </h2>
          <p className="mt-0.5 text-xs text-[#53615d]">
            {reports.length} submitted {reports.length === 1 ? 'report' : 'reports'}
          </p>
        </div>
        <span className="text-xs font-medium text-[#5e6c67]">
          Newest first
        </span>
      </div>

      <ul className="divide-y divide-[#e6ebe9]" role="list">
        {reports.map((report) => {
          const statusStyle = STATUS_STYLES[report.status];
          const isSelected = report.id === selectedReportId;
          const canRateNow =
            report.status === 'Resolved' && report.rating === null;

          return (
            <li key={report.id}>
              <button
                type="button"
                onClick={() => onSelectReport(report.id)}
                className={`flex min-h-[76px] w-full items-center gap-3 px-4 py-4 text-left transition-colors sm:px-5 ${
                  isSelected
                    ? 'bg-[#edf5f3]'
                    : 'bg-white hover:bg-[#f7f9f8] active:bg-[#eef2f0]'
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: statusStyle.color }}
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold leading-snug text-[#14201c]">
                    {report.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-[#53615d]">
                    <span>{report.anomalyType}</span>
                    <span className="text-[#99a4a0]" aria-hidden="true">
                      ·
                    </span>
                    <span>{report.animalType}</span>
                    <span className="text-[#99a4a0]" aria-hidden="true">
                      ·
                    </span>
                    <span>{formatRelativeTime(report.createdAt)}</span>
                    {report.assignedTeam && (
                      <>
                        <span className="text-[#99a4a0]" aria-hidden="true">
                          ·
                        </span>
                        <span>{report.assignedTeam}</span>
                      </>
                    )}
                  </div>
                  {canRateNow && (
                    <div className="mt-1 text-xs font-semibold text-[#0f5c4e]">
                      Resolved — tap to rate handling
                    </div>
                  )}
                  {report.rating !== null && (
                    <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#53615d]">
                      <Star
                        className="h-3.5 w-3.5 fill-[#c88a12] text-[#c88a12]"
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        Rated {report.rating}/5
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5 pl-2">
                  <span
                    className={`text-xs font-semibold whitespace-nowrap sm:text-sm ${statusStyle.textClass}`}
                  >
                    {report.status}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-[#7c8a85]"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

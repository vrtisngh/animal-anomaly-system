import { ChevronRight, Loader2, MapPinOff } from 'lucide-react';
import { NearbyReport, ReportStatus, STATUS_STYLES } from '../types/report';
import { formatDistanceMeters } from '../utils/geo';

interface ReportListProps {
  reports: NearbyReport[];
  totalReportsInDatabase: number;
  totalWithinRadius: number;
  isLoading: boolean;
  isSignedIn: boolean;
  isSeedingSamples: boolean;
  selectedReportId: string | null;
  activeStatusFilter: ReportStatus | 'All';
  onSelectReport: (reportId: string) => void;
  onResetFilter: () => void;
  onUseProvidenceUniversity: () => void;
  onSeedSamples: () => void;
  onSignIn: () => void;
}

export function ReportList({
  reports,
  totalReportsInDatabase,
  totalWithinRadius,
  isLoading,
  isSignedIn,
  isSeedingSamples,
  selectedReportId,
  activeStatusFilter,
  onSelectReport,
  onResetFilter,
  onUseProvidenceUniversity,
  onSeedSamples,
  onSignIn,
}: ReportListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <Loader2
          className="h-6 w-6 animate-spin text-[#0f5c4e]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-[#53615d]">Loading reports…</p>
      </div>
    );
  }

  if (totalReportsInDatabase === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#eef2f0] text-[#53615d]">
          <MapPinOff className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-semibold text-[#14201c]">
          No reports in the database yet
        </h3>
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#53615d]">
          {isSignedIn
            ? 'Load the 8 sample reports around Providence University, Taichung or submit your own report.'
            : 'Sign in with Google to load the 8 sample reports around Providence University, Taichung or submit a new report.'}
        </p>
        <button
          type="button"
          onClick={isSignedIn ? onSeedSamples : onSignIn}
          disabled={isSeedingSamples}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0f5c4e] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0c4a3f] disabled:cursor-wait disabled:opacity-75"
        >
          {isSeedingSamples && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isSignedIn
              ? isSeedingSamples
                ? 'Loading samples…'
                : 'Load 8 sample reports'
              : 'Sign in with Google'}
          </span>
        </button>
      </div>
    );
  }

  if (reports.length === 0) {
    const filteredOut = totalWithinRadius > 0 && activeStatusFilter !== 'All';

    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#eef2f0] text-[#53615d]">
          <MapPinOff className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-semibold text-[#14201c]">
          {filteredOut
            ? `No ${activeStatusFilter.toLowerCase()} reports within 2 km`
            : 'No reports within 2 km'}
        </h3>
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#53615d]">
          {filteredOut
            ? 'Try switching the status filter back to All to inspect other nearby reports.'
            : 'Switch back to Providence University in Taichung to view reports in that area.'}
        </p>
        <button
          type="button"
          onClick={filteredOut ? onResetFilter : onUseProvidenceUniversity}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#cfd8d5] bg-white px-4 py-2 text-sm font-semibold text-[#14201c] transition-colors hover:bg-[#f2f5f4]"
        >
          {filteredOut ? 'Show all statuses' : 'View Providence University area'}
        </button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[#e6ebe9]" role="list">
      {reports.map((report) => {
        const isSelected = report.id === selectedReportId;
        const statusStyle = STATUS_STYLES[report.status];

        return (
          <li key={report.id}>
            <button
              type="button"
              onClick={() => onSelectReport(report.id)}
              className={`flex min-h-[72px] w-full items-center gap-3 px-4 py-3.5 text-left transition-colors sm:px-5 ${
                isSelected
                  ? 'bg-[#edf5f3]'
                  : 'bg-white hover:bg-[#f7f9f8] active:bg-[#eef2f0]'
              }`}
              aria-current={isSelected ? 'true' : undefined}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white shadow-xs"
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
                  <span className={statusStyle.textClass}>{report.status}</span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 pl-1">
                <span className="text-sm font-semibold text-[#14201c] tabular-nums whitespace-nowrap">
                  {formatDistanceMeters(report.distanceMeters)}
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
  );
}

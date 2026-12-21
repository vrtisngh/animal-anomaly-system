import { ChevronRight, Loader2, MapPinOff } from 'lucide-react';
import { NearbyReport, ReportStatus, STATUS_STYLES } from '../types/report';
import { formatDistanceMeters } from '../utils/geo';
import { AnimalIcon } from './AnimalIcon';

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
          className="h-6 w-6 animate-spin text-[#1c4a38]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-medium text-[#5a6158]">
          Loading nearby reports…
        </p>
      </div>
    );
  }

  if (totalReportsInDatabase === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f2eadc] text-[#1c4a38]">
          <MapPinOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="font-display text-lg font-semibold text-[#1f241f]">
          No reports in the database yet
        </h3>
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#5a6158]">
          {isSignedIn
            ? 'Load the 8 sample reports around Providence University, Taichung or submit your own report.'
            : 'Sign in with Google to load the 8 sample reports around Providence University, Taichung or submit a new report.'}
        </p>
        <button
          type="button"
          onClick={isSignedIn ? onSeedSamples : onSignIn}
          disabled={isSeedingSamples}
          className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#1c4a38] px-5 py-2.5 text-sm font-bold text-[#faf5ec] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#15392b] active:scale-[0.98] disabled:cursor-wait disabled:opacity-75"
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
        <div className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f2eadc] text-[#1c4a38]">
          <MapPinOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="font-display text-lg font-semibold text-[#1f241f]">
          {filteredOut
            ? `No ${activeStatusFilter.toLowerCase()} reports within 2 km`
            : 'No reports within 2 km'}
        </h3>
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#5a6158]">
          {filteredOut
            ? 'Try switching the status filter back to All to inspect other nearby reports.'
            : 'Switch back to Providence University in Taichung to view reports in that area.'}
        </p>
        <button
          type="button"
          onClick={filteredOut ? onResetFilter : onUseProvidenceUniversity}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-5 py-2 text-sm font-bold text-[#1c4a38] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e4eee8]"
        >
          {filteredOut ? 'Show all statuses' : 'View Providence University area'}
        </button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[#efe6d6]" role="list">
      {reports.map((report) => {
        const isSelected = report.id === selectedReportId;
        const statusStyle = STATUS_STYLES[report.status];

        return (
          <li key={report.id}>
            <button
              type="button"
              onClick={() => onSelectReport(report.id)}
              className={`group flex min-h-[78px] w-full items-center gap-3 px-4 py-3.5 text-left transition-all duration-200 sm:px-5 ${
                isSelected
                  ? 'bg-[#e6f0ea]'
                  : 'bg-[#fffdf8] hover:bg-[#f7f0e3] active:bg-[#eee4d3]'
              }`}
              aria-current={isSelected ? 'true' : undefined}
            >
              <AnimalIcon
                animalType={report.animalType}
                size="md"
                className="transition-transform duration-200 group-hover:scale-105"
              />

              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold leading-snug text-[#1f241f]">
                  {report.title}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-[#5a6158]">
                  <span className="font-medium">{report.anomalyType}</span>
                  <span className="text-[#c5b69d]" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: statusStyle.color }}
                      aria-hidden="true"
                    />
                    <span className={statusStyle.textClass}>
                      {report.status}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 pl-1">
                <span className="text-sm font-extrabold text-[#1c4a38] tabular-nums whitespace-nowrap">
                  {formatDistanceMeters(report.distanceMeters)}
                </span>
                <ChevronRight
                  className="h-4 w-4 text-[#8b877c] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#1c4a38]"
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

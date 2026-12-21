import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Navigation,
  Star,
} from 'lucide-react';
import {
  AdminHandlingPayload,
  AnimalReport,
  REPORT_LIMITS,
  REPORT_STATUS_ORDER,
  ReportStatus,
  RESCUE_TEAMS,
  RescueTeam,
  STATUS_STYLES,
  URGENCY_LEVELS,
  URGENCY_STYLES,
  UrgencyLevel,
} from '../types/report';
import { formatAbsoluteTime, formatCoordinates } from '../utils/geo';
import { buildWalkingDirectionsUrl } from './ReportDetailContent';

interface AdminDashboardViewProps {
  reports: AnimalReport[];
  onSaveHandling: (
    reportId: string,
    payload: AdminHandlingPayload
  ) => Promise<void>;
}

const ADMIN_TARGET_STATUSES: ReportStatus[] = [
  'Assigned',
  'In progress',
  'Resolved',
];

interface AdminReportRowProps {
  report: AnimalReport;
  onSaveHandling: (
    reportId: string,
    payload: AdminHandlingPayload
  ) => Promise<void>;
}

function AdminReportRow({ report, onSaveHandling }: AdminReportRowProps) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<ReportStatus>(report.status);
  const [assignedTeam, setAssignedTeam] = useState<RescueTeam>(
    report.assignedTeam
  );
  const [handlingNote, setHandlingNote] = useState<string>(report.handlingNote);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setStatus(report.status);
    setAssignedTeam(report.assignedTeam);
    setHandlingNote(report.handlingNote);
  }, [report.status, report.assignedTeam, report.handlingNote]);

  const statusStyle = STATUS_STYLES[report.status];
  const urgencyStyle = URGENCY_STYLES[report.urgency];
  const hasChanges =
    status !== report.status ||
    assignedTeam !== report.assignedTeam ||
    handlingNote.trim() !== report.handlingNote.trim();

  const statusOptions: ReportStatus[] =
    report.status === 'New'
      ? ['New', ...ADMIN_TARGET_STATUSES]
      : ADMIN_TARGET_STATUSES;

  const handleSave = async () => {
    setSaveMessage(null);
    setIsSaving(true);
    try {
      await onSaveHandling(report.id, {
        status,
        assignedTeam,
        handlingNote: handlingNote.trim().slice(0, REPORT_LIMITS.handlingNoteMax),
      });
      setSaveMessage({ tone: 'success', text: 'Changes saved.' });
    } catch (error) {
      setSaveMessage({
        tone: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Could not save handling updates.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <li className="bg-white">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex min-h-[72px] w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#f7f9f8] sm:px-5"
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
            <span className={`font-medium ${statusStyle.textClass}`}>
              {report.status}
            </span>
            <span className="text-[#99a4a0]" aria-hidden="true">
              ·
            </span>
            <span className={`font-medium ${urgencyStyle.textClass}`}>
              {report.urgency} urgency
            </span>
            <span className="text-[#99a4a0]" aria-hidden="true">
              ·
            </span>
            <span>{report.anomalyType}</span>
            <span className="text-[#99a4a0]" aria-hidden="true">
              ·
            </span>
            <span>{report.assignedTeam || 'Unassigned'}</span>
            {report.rating !== null && (
              <>
                <span className="text-[#99a4a0]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5 tabular-nums text-[#2d3c37]">
                  <Star
                    className="h-3.5 w-3.5 fill-[#c88a12] text-[#c88a12]"
                    aria-hidden="true"
                  />
                  {report.rating}/5
                </span>
              </>
            )}
          </div>
        </div>

        <span className="shrink-0 text-[#64736e]">
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-[#eef2f0] bg-[#f8faf9] px-4 py-4 sm:px-5">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
            {/* Report context */}
            <div className="space-y-3 text-sm">
              {report.photo && (
                <div className="overflow-hidden rounded-xl border border-[#dce4e1] bg-white">
                  <img
                    src={report.photo}
                    alt={report.title}
                    className="max-h-52 w-full object-cover"
                  />
                </div>
              )}

              <p className="leading-relaxed text-[#22312c]">
                {report.description}
              </p>

              <div className="grid gap-1.5 text-xs text-[#53615d]">
                <div>
                  <span className="font-semibold text-[#2d3c37]">Animal:</span>{' '}
                  {report.animalType}
                  <span className="mx-1.5 text-[#99a4a0]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-semibold text-[#2d3c37]">Reporter:</span>{' '}
                  {report.reporterName}
                </div>
                <div>
                  <span className="font-semibold text-[#2d3c37]">Address:</span>{' '}
                  {report.address}
                </div>
                <div className="tabular-nums">
                  <span className="font-semibold text-[#2d3c37]">Reported:</span>{' '}
                  {formatAbsoluteTime(report.createdAt)}
                  <span className="mx-1.5 text-[#99a4a0]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono">
                    {formatCoordinates(report.lat, report.lng)}
                  </span>
                </div>
              </div>

              <a
                href={buildWalkingDirectionsUrl(report.lat, report.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#cfd8d5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0f5c4e] transition-colors hover:bg-[#edf5f3]"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Navigate</span>
                <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
              </a>

              {report.rating !== null && (
                <div className="rounded-xl border border-[#e2e7e5] bg-white p-3">
                  <div className="flex items-center gap-1 text-xs font-semibold text-[#14201c]">
                    <span>Reporter rating:</span>
                    <Star
                      className="h-3.5 w-3.5 fill-[#c88a12] text-[#c88a12]"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{report.rating} / 5</span>
                  </div>
                  {report.feedback && (
                    <p className="mt-1 text-xs leading-relaxed text-[#3a4a44]">
                      {report.feedback}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Admin handling controls */}
            <div className="flex flex-col gap-3 rounded-xl border border-[#dce4e1] bg-white p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`admin-team-${report.id}`}
                    className="block text-xs font-semibold text-[#2d3c37]"
                  >
                    Rescue team
                  </label>
                  <select
                    id={`admin-team-${report.id}`}
                    value={assignedTeam}
                    onChange={(e) => setAssignedTeam(e.target.value as RescueTeam)}
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#cfd8d5] bg-white px-3 text-sm text-[#14201c] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
                  >
                    <option value="">Unassigned</option>
                    {RESCUE_TEAMS.map((team) => (
                      <option key={team} value={team}>
                        {team}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`admin-status-${report.id}`}
                    className="block text-xs font-semibold text-[#2d3c37]"
                  >
                    Status
                  </label>
                  <select
                    id={`admin-status-${report.id}`}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ReportStatus)}
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#cfd8d5] bg-white px-3 text-sm text-[#14201c] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
                  >
                    {statusOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`admin-note-${report.id}`}
                    className="text-xs font-semibold text-[#2d3c37]"
                  >
                    Handling note
                  </label>
                  <span className="text-xs text-[#64736e] tabular-nums">
                    {handlingNote.length}/{REPORT_LIMITS.handlingNoteMax}
                  </span>
                </div>
                <textarea
                  id={`admin-note-${report.id}`}
                  rows={3}
                  maxLength={REPORT_LIMITS.handlingNoteMax}
                  value={handlingNote}
                  onChange={(e) => setHandlingNote(e.target.value)}
                  placeholder="Dispatch details, clinic handoff, or resolution notes…"
                  className="mt-1 w-full resize-none rounded-lg border border-[#cfd8d5] bg-white px-3 py-2 text-sm text-[#14201c] placeholder:text-[#7b8883] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
                />
              </div>

              {saveMessage && (
                <p
                  className={`text-xs font-medium ${
                    saveMessage.tone === 'error'
                      ? 'text-[#a3271f]'
                      : 'text-[#175c3e]'
                  }`}
                >
                  {saveMessage.text}
                </p>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || !hasChanges}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#0f5c4e] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0c4a3f] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {isSaving && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{isSaving ? 'Saving…' : 'Save update'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

export function AdminDashboardView({
  reports,
  onSaveHandling,
}: AdminDashboardViewProps) {
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'All'>('All');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyLevel | 'All'>('All');

  const counts = useMemo(() => {
    const map: Record<ReportStatus, number> = {
      New: 0,
      Assigned: 0,
      'In progress': 0,
      Resolved: 0,
    };
    reports.forEach((r) => {
      map[r.status] += 1;
    });
    return map;
  }, [reports]);

  const urgencyCounts = useMemo(() => {
    const map: Record<UrgencyLevel, number> = {
      Low: 0,
      Medium: 0,
      High: 0,
    };
    reports.forEach((r) => {
      map[r.urgency] += 1;
    });
    return map;
  }, [reports]);

  const ratingStats = useMemo(() => {
    const ratedResolved = reports.filter(
      (r) => r.status === 'Resolved' && r.rating !== null
    );
    if (ratedResolved.length === 0) {
      return { average: null, count: 0 };
    }
    const sum = ratedResolved.reduce((acc, r) => acc + (r.rating ?? 0), 0);
    return {
      average: sum / ratedResolved.length,
      count: ratedResolved.length,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
      const matchesUrgency =
        urgencyFilter === 'All' || r.urgency === urgencyFilter;
      return matchesStatus && matchesUrgency;
    });
  }, [reports, statusFilter, urgencyFilter]);

  return (
    <div className="flex flex-col gap-4">
      {/* Compact summary strip */}
      <section
        aria-label="Report summary metrics"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#d9e0de] bg-[#e2e7e5] shadow-xs sm:grid-cols-3 lg:grid-cols-6"
      >
        <div className="bg-white px-4 py-3.5">
          <div className="text-xs font-medium text-[#5e6c67]">Total reports</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#14201c] tabular-nums">
            {reports.length}
          </div>
        </div>
        {REPORT_STATUS_ORDER.map((status) => (
          <div key={status} className="bg-white px-4 py-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#5e6c67]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: STATUS_STYLES[status].color }}
                aria-hidden="true"
              />
              <span>{status}</span>
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-[#14201c] tabular-nums">
              {counts[status]}
            </div>
          </div>
        ))}
        <div className="bg-white px-4 py-3.5">
          <div className="text-xs font-medium text-[#5e6c67]">
            Avg resolved rating
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            {ratingStats.average !== null ? (
              <>
                <Star
                  className="h-4 w-4 self-center fill-[#c88a12] text-[#c88a12]"
                  aria-hidden="true"
                />
                <span className="font-display text-2xl font-bold text-[#14201c] tabular-nums">
                  {ratingStats.average.toFixed(1)}
                </span>
                <span className="text-xs text-[#64736e] tabular-nums">
                  / 5 ({ratingStats.count})
                </span>
              </>
            ) : (
              <span className="text-sm font-medium text-[#64736e]">
                No ratings yet
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Status filter bar */}
      <div
        className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        role="group"
        aria-label="Filter all reports by status"
      >
        <button
          type="button"
          onClick={() => setStatusFilter('All')}
          aria-pressed={statusFilter === 'All'}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
            statusFilter === 'All'
              ? 'bg-[#14201c] text-white'
              : 'border border-[#d8dfdd] bg-white text-[#2e3d38] hover:bg-[#edf1f0]'
          }`}
        >
          <span>All</span>
          <span
            className={`tabular-nums ${
              statusFilter === 'All' ? 'text-white/75' : 'text-[#677570]'
            }`}
          >
            {reports.length}
          </span>
        </button>

        {REPORT_STATUS_ORDER.map((status) => {
          const isActive = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              aria-pressed={isActive}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#14201c] text-white'
                  : 'border border-[#d8dfdd] bg-white text-[#2e3d38] hover:bg-[#edf1f0]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: STATUS_STYLES[status].color }}
                aria-hidden="true"
              />
              <span>{status}</span>
              <span
                className={`tabular-nums ${
                  isActive ? 'text-white/75' : 'text-[#677570]'
                }`}
              >
                {counts[status]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Urgency filter bar */}
      <div
        className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        role="group"
        aria-label="Filter all reports by urgency"
      >
        <span className="mr-1 shrink-0 text-xs font-semibold text-[#5e6c67] whitespace-nowrap">
          Urgency
        </span>
        <button
          type="button"
          onClick={() => setUrgencyFilter('All')}
          aria-pressed={urgencyFilter === 'All'}
          className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
            urgencyFilter === 'All'
              ? 'bg-[#14201c] text-white'
              : 'border border-[#d8dfdd] bg-white text-[#2e3d38] hover:bg-[#edf1f0]'
          }`}
        >
          <span>All</span>
          <span
            className={`tabular-nums ${
              urgencyFilter === 'All' ? 'text-white/75' : 'text-[#677570]'
            }`}
          >
            {reports.length}
          </span>
        </button>

        {[...URGENCY_LEVELS].reverse().map((level) => {
          const isActive = urgencyFilter === level;
          const style = URGENCY_STYLES[level];
          return (
            <button
              key={level}
              type="button"
              onClick={() => setUrgencyFilter(level)}
              aria-pressed={isActive}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#14201c] text-white'
                  : 'border border-[#d8dfdd] bg-white text-[#2e3d38] hover:bg-[#edf1f0]'
              }`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: style.color,
                  boxShadow: isActive
                    ? '0 0 0 1.5px rgba(255,255,255,0.8)'
                    : 'none',
                }}
                aria-hidden="true"
              />
              <span>{level}</span>
              <span
                className={`tabular-nums ${
                  isActive ? 'text-white/75' : 'text-[#677570]'
                }`}
              >
                {urgencyCounts[level]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Reports management table/list */}
      <section
        aria-label="Admin reports list"
        className="overflow-hidden rounded-2xl border border-[#d9e0de] bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[#e6ebe9] px-4 py-3 sm:px-5">
          <h2 className="font-display text-base font-bold tracking-tight text-[#14201c]">
            All reports
          </h2>
          <span className="text-xs text-[#5e6c67]">
            Tap a report to assign team, update status, or add a note
          </span>
        </div>

        {filteredReports.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#53615d]">
            No reports match the selected status and urgency filters.
          </div>
        ) : (
          <ul className="divide-y divide-[#e6ebe9]" role="list">
            {filteredReports.map((report) => (
              <AdminReportRow
                key={report.id}
                report={report}
                onSaveHandling={onSaveHandling}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

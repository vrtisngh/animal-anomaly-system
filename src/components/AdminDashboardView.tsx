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
import { AnimalIcon } from './AnimalIcon';
import { buildWalkingDirectionsUrl } from './ReportDetailContent';
import { StatusTimeline } from './StatusTimeline';
import { useLanguage } from '../i18n/LanguageContext';

interface AdminDashboardViewProps {
  reports: AnimalReport[];
  onSaveHandling: (
    reportId: string,
    payload: AdminHandlingPayload,
    previousStatus: ReportStatus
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
    payload: AdminHandlingPayload,
    previousStatus: ReportStatus
  ) => Promise<void>;
}

function AdminReportRow({ report, onSaveHandling }: AdminReportRowProps) {
  const { language, t, tStatus, tUrgency, tAnomaly, tAnimal, tTeam } =
    useLanguage();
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
      await onSaveHandling(
        report.id,
        {
          status,
          assignedTeam,
          handlingNote: handlingNote
            .trim()
            .slice(0, REPORT_LIMITS.handlingNoteMax),
        },
        report.status
      );
      setSaveMessage({ tone: 'success', text: t.adminChangesSaved });
    } catch (error) {
      setSaveMessage({
        tone: 'error',
        text: error instanceof Error ? error.message : t.adminSaveErr,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <li className="bg-[#fffdf8]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="group flex min-h-[78px] w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[#f7f0e3] sm:px-5"
      >
        <AnimalIcon animalType={report.animalType} size="md" />

        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-bold leading-snug text-[#1f241f]">
            {report.title}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-[#5a6158]">
            <span className="inline-flex items-center gap-1 font-bold">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: statusStyle.color }}
                aria-hidden="true"
              />
              <span className={statusStyle.textClass}>
                {tStatus(report.status)}
              </span>
            </span>
            <span className="text-[#c5b69d]" aria-hidden="true">
              ·
            </span>
            <span className={`font-semibold ${urgencyStyle.textClass}`}>
              {t.adminUrgencySuffix(tUrgency(report.urgency))}
            </span>
            <span className="text-[#c5b69d]" aria-hidden="true">
              ·
            </span>
            <span>{tAnomaly(report.anomalyType)}</span>
            <span className="text-[#c5b69d]" aria-hidden="true">
              ·
            </span>
            <span>
              {report.assignedTeam ? tTeam(report.assignedTeam) : t.unassigned}
            </span>
            {report.rating !== null && (
              <>
                <span className="text-[#c5b69d]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#1f241f] tabular-nums">
                  <Star
                    className="h-3.5 w-3.5 fill-[#dc9221] text-[#dc9221]"
                    aria-hidden="true"
                  />
                  {report.rating}/5
                </span>
              </>
            )}
          </div>
        </div>

        <span className="shrink-0 text-[#6a685b] transition-colors group-hover:text-[#1c4a38]">
          {expanded ? (
            <ChevronUp className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="aas-panel-enter border-t border-[#efe6d6] bg-[#f7f1e6] px-4 py-4 sm:px-5">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,370px)]">
            <div className="space-y-3 text-sm">
              {report.photo && (
                <div className="overflow-hidden rounded-2xl border border-[#e2d5be] bg-[#fffdf8]">
                  <img
                    src={report.photo}
                    alt={report.title}
                    className="max-h-52 w-full object-cover"
                  />
                </div>
              )}

              <p className="leading-relaxed text-[#2c312b]">
                {report.description}
              </p>

              <div className="grid gap-1.5 text-xs text-[#5a6158]">
                <div>
                  <span className="font-bold text-[#1f241f]">
                    {t.adminAnimalShort}
                  </span>{' '}
                  {tAnimal(report.animalType)}
                  <span className="mx-1.5 text-[#c5b69d]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-bold text-[#1f241f]">
                    {t.adminReporterShort}
                  </span>{' '}
                  {report.reporterName}
                </div>
                <div>
                  <span className="font-bold text-[#1f241f]">
                    {t.adminAddressShort}
                  </span>{' '}
                  {report.address}
                </div>
                <div className="tabular-nums">
                  <span className="font-bold text-[#1f241f]">
                    {t.adminReportedShort}
                  </span>{' '}
                  {formatAbsoluteTime(report.createdAt, language)}
                  <span className="mx-1.5 text-[#c5b69d]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono">
                    {formatCoordinates(report.lat, report.lng)}
                  </span>
                </div>
              </div>

              <StatusTimeline report={report} compact />

              <a
                href={buildWalkingDirectionsUrl(report.lat, report.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 py-1.5 text-xs font-bold text-[#e4654b] transition-colors hover:bg-[#fbe9e4]"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.navigate}</span>
                <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
              </a>

              {report.rating !== null && (
                <div className="rounded-2xl border border-[#e8d9b5] bg-[#fbf3e1] p-3.5">
                  <div className="flex items-center gap-1 text-xs font-bold text-[#1f241f]">
                    <span>{t.adminReporterRatingLabel}</span>
                    <Star
                      className="h-3.5 w-3.5 fill-[#dc9221] text-[#dc9221]"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{report.rating} / 5</span>
                  </div>
                  {report.feedback && (
                    <p className="mt-1 text-xs leading-relaxed text-[#3a362b]">
                      {report.feedback}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`admin-team-${report.id}`}
                    className="block text-xs font-bold text-[#3c433b]"
                  >
                    {t.adminRescueTeamLabel}
                  </label>
                  <select
                    id={`admin-team-${report.id}`}
                    value={assignedTeam}
                    onChange={(e) =>
                      setAssignedTeam(e.target.value as RescueTeam)
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#dfd2bc] bg-[#fffdf8] px-3 text-sm font-medium text-[#1f241f] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
                  >
                    <option value="">{t.unassigned}</option>
                    {RESCUE_TEAMS.map((team) => (
                      <option key={team} value={team}>
                        {tTeam(team)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`admin-status-${report.id}`}
                    className="block text-xs font-bold text-[#3c433b]"
                  >
                    {t.statusLabel}
                  </label>
                  <select
                    id={`admin-status-${report.id}`}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ReportStatus)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#dfd2bc] bg-[#fffdf8] px-3 text-sm font-medium text-[#1f241f] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
                  >
                    {statusOptions.map((option) => (
                      <option key={option} value={option}>
                        {tStatus(option)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`admin-note-${report.id}`}
                    className="text-xs font-bold text-[#3c433b]"
                  >
                    {t.adminHandlingNoteLabel}
                  </label>
                  <span className="text-xs text-[#6a685b] tabular-nums">
                    {handlingNote.length}/{REPORT_LIMITS.handlingNoteMax}
                  </span>
                </div>
                <textarea
                  id={`admin-note-${report.id}`}
                  rows={3}
                  maxLength={REPORT_LIMITS.handlingNoteMax}
                  value={handlingNote}
                  onChange={(e) => setHandlingNote(e.target.value)}
                  placeholder={t.adminHandlingNotePlaceholder}
                  className="mt-1 w-full resize-none rounded-xl border border-[#dfd2bc] bg-[#fffdf8] px-3 py-2 text-sm text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
                />
              </div>

              {saveMessage && (
                <p
                  className={`text-xs font-bold ${
                    saveMessage.tone === 'error'
                      ? 'text-[#b53728]'
                      : 'text-[#1c593f]'
                  }`}
                >
                  {saveMessage.text}
                </p>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || !hasChanges}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1c4a38] px-4 py-2 text-sm font-bold text-[#faf5ec] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#15392b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{isSaving ? t.saving : t.adminSaveUpdate}</span>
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
  const { t, tStatus, tUrgency } = useLanguage();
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
    <div className="aas-panel-enter flex flex-col gap-5">
      {/* Warm rounded summary cards */}
      <section
        aria-label={t.adminMetricsAria}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        <div className="aas-card-shadow rounded-2xl border border-[#e6dac4] bg-[#fffdf8] px-4 py-3.5">
          <div className="text-xs font-bold text-[#6a685b]">
            {t.adminTotalReports}
          </div>
          <div className="mt-1 font-display text-3xl font-semibold text-[#1c4a38] tabular-nums">
            {reports.length}
          </div>
        </div>
        {REPORT_STATUS_ORDER.map((status) => (
          <div
            key={status}
            className="aas-card-shadow rounded-2xl border border-[#e6dac4] bg-[#fffdf8] px-4 py-3.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#6a685b]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_STYLES[status].color }}
                aria-hidden="true"
              />
              <span>{tStatus(status)}</span>
            </div>
            <div className="mt-1 font-display text-3xl font-semibold text-[#1f241f] tabular-nums">
              {counts[status]}
            </div>
          </div>
        ))}
        <div className="aas-card-shadow rounded-2xl border border-[#e8d9b5] bg-[#fbf3e1] px-4 py-3.5">
          <div className="text-xs font-bold text-[#6e5c31]">
            {t.adminAvgRating}
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            {ratingStats.average !== null ? (
              <>
                <Star
                  className="h-5 w-5 self-center fill-[#dc9221] text-[#dc9221]"
                  aria-hidden="true"
                />
                <span className="font-display text-3xl font-semibold text-[#1f241f] tabular-nums">
                  {ratingStats.average.toFixed(1)}
                </span>
                <span className="text-xs font-semibold text-[#6e5c31] tabular-nums">
                  / 5 ({ratingStats.count})
                </span>
              </>
            ) : (
              <span className="text-sm font-semibold text-[#786a46]">
                {t.adminNoRatings}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Filter bars */}
      <div className="flex flex-col gap-2.5">
        <div
          className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          role="group"
          aria-label={t.adminFilterStatusAria}
        >
          <span className="mr-1 shrink-0 text-xs font-bold text-[#6a685b] whitespace-nowrap">
            {t.statusLabel}
          </span>
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            aria-pressed={statusFilter === 'All'}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-2xl px-3.5 py-1.5 text-[13px] font-bold transition-all duration-150 whitespace-nowrap ${
              statusFilter === 'All'
                ? 'bg-[#1c4a38] text-[#faf5ec]'
                : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f2eadc]'
            }`}
          >
            <span>{t.filterAll}</span>
            <span
              className={`tabular-nums ${
                statusFilter === 'All' ? 'text-[#faf5ec]/75' : 'text-[#787467]'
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
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-2xl px-3.5 py-1.5 text-[13px] font-bold transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1c4a38] text-[#faf5ec]'
                    : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f2eadc]'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: STATUS_STYLES[status].color,
                    boxShadow: isActive
                      ? '0 0 0 1.5px rgba(250,245,236,0.9)'
                      : 'none',
                  }}
                  aria-hidden="true"
                />
                <span>{tStatus(status)}</span>
                <span
                  className={`tabular-nums ${
                    isActive ? 'text-[#faf5ec]/75' : 'text-[#787467]'
                  }`}
                >
                  {counts[status]}
                </span>
              </button>
            );
          })}
        </div>

        <div
          className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          role="group"
          aria-label={t.adminFilterUrgencyAria}
        >
          <span className="mr-1 shrink-0 text-xs font-bold text-[#6a685b] whitespace-nowrap">
            {t.adminUrgencyLabel}
          </span>
          <button
            type="button"
            onClick={() => setUrgencyFilter('All')}
            aria-pressed={urgencyFilter === 'All'}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-2xl px-3.5 py-1.5 text-[13px] font-bold transition-all duration-150 whitespace-nowrap ${
              urgencyFilter === 'All'
                ? 'bg-[#e4654b] text-white'
                : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f2eadc]'
            }`}
          >
            <span>{t.filterAll}</span>
            <span
              className={`tabular-nums ${
                urgencyFilter === 'All' ? 'text-white/80' : 'text-[#787467]'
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
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-2xl px-3.5 py-1.5 text-[13px] font-bold transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#e4654b] text-white'
                    : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f2eadc]'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: style.color,
                    boxShadow: isActive
                      ? '0 0 0 1.5px rgba(255,255,255,0.9)'
                      : 'none',
                  }}
                  aria-hidden="true"
                />
                <span>{tUrgency(level)}</span>
                <span
                  className={`tabular-nums ${
                    isActive ? 'text-white/80' : 'text-[#787467]'
                  }`}
                >
                  {urgencyCounts[level]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reports list */}
      <section
        aria-label={t.adminAllReportsTitle}
        className="aas-card-shadow overflow-hidden rounded-3xl border border-[#e6dac4] bg-[#fffdf8]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#efe6d6] px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-[#1f241f]">
            {t.adminAllReportsTitle}
          </h2>
          <span className="text-right text-xs font-semibold text-[#6a685b]">
            {t.adminRowHint}
          </span>
        </div>

        {filteredReports.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm font-medium text-[#5a6158]">
            {t.adminNoMatches}
          </div>
        ) : (
          <ul className="divide-y divide-[#efe6d6]" role="list">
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

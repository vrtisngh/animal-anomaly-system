import { Check, History } from 'lucide-react';
import {
  AnimalReport,
  REPORT_STATUS_ORDER,
  ReportStatus,
  STATUS_STYLES,
} from '../types/report';
import { formatAbsoluteTime, formatRelativeTime } from '../utils/geo';
import { useLanguage } from '../i18n/LanguageContext';

interface StatusTimelineProps {
  report: AnimalReport;
  compact?: boolean;
}

function getStatusTimestamp(
  report: AnimalReport,
  status: ReportStatus
): string | null {
  switch (status) {
    case 'New':
      return report.createdAt || null;
    case 'Assigned':
      return report.assignedAt;
    case 'In progress':
      return report.inProgressAt;
    case 'Resolved':
      return report.resolvedAt;
  }
}

export function StatusTimeline({
  report,
  compact = false,
}: StatusTimelineProps) {
  const { language, t, tStatus } = useLanguage();
  const currentIndex = REPORT_STATUS_ORDER.indexOf(report.status);
  const currentStyle = STATUS_STYLES[report.status];

  return (
    <section
      aria-label={t.timelineAria}
      className={
        compact
          ? 'rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-3.5'
          : 'rounded-2xl border border-[#e6dac4] bg-[#f5eee1] p-4'
      }
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 font-display text-[15px] font-semibold text-[#1f241f]">
          <History className="h-4 w-4 text-[#1c4a38]" aria-hidden="true" />
          <span>{t.timelineTitle}</span>
        </h3>
        <span
          className={`text-xs font-bold ${currentStyle.textClass}`}
        >
          {tStatus(report.status)}
        </span>
      </div>

      <ol className="mt-3.5">
        {REPORT_STATUS_ORDER.map((step, index) => {
          const isLast = index === REPORT_STATUS_ORDER.length - 1;
          const isReached = index <= currentIndex;
          const isCurrent = index === currentIndex;
          const isCompleted = index < currentIndex;
          const stepStyle = STATUS_STYLES[step];
          const timestamp = getStatusTimestamp(report, step);
          const segmentDone = index < currentIndex;

          return (
            <li
              key={step}
              aria-current={isCurrent ? 'step' : undefined}
              className="relative flex gap-3"
            >
              {/* Rail & step marker */}
              <div className="flex flex-col items-center">
                <span
                  className={`relative z-10 flex shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
                    compact ? 'h-5 w-5' : 'h-6 w-6'
                  }`}
                  style={
                    isCurrent
                      ? {
                          backgroundColor: stepStyle.color,
                          boxShadow: `0 0 0 4px ${stepStyle.color}26`,
                        }
                      : isCompleted
                        ? {
                            backgroundColor: '#1c4a38',
                          }
                        : {
                            backgroundColor: '#fffdf8',
                            border: '2px solid #d5c8b0',
                          }
                  }
                  aria-hidden="true"
                >
                  {isCompleted ? (
                    <Check
                      className={compact ? 'h-3 w-3 text-[#faf5ec]' : 'h-3.5 w-3.5 text-[#faf5ec]'}
                      strokeWidth={3}
                    />
                  ) : isCurrent && step === 'Resolved' ? (
                    <Check
                      className={compact ? 'h-3 w-3 text-white' : 'h-3.5 w-3.5 text-white'}
                      strokeWidth={3}
                    />
                  ) : isCurrent ? (
                    <span className="h-2 w-2 rounded-full bg-white" />
                  ) : null}
                </span>

                {!isLast && (
                  <span
                    className={`my-1 w-[2px] flex-1 rounded-full transition-colors duration-200 ${
                      compact ? 'min-h-[20px]' : 'min-h-[24px]'
                    }`}
                    style={{
                      backgroundColor: segmentDone ? '#1c4a38' : '#d8ccb6',
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* Label & timestamp */}
              <div className={isLast ? 'min-w-0 flex-1 pb-0.5' : 'min-w-0 flex-1 pb-3.5'}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <span
                    className={`text-sm leading-tight ${
                      isCurrent
                        ? 'font-extrabold text-[#1f241f]'
                        : isReached
                          ? 'font-bold text-[#2f362e]'
                          : 'font-semibold text-[#847f70]'
                    }`}
                  >
                    {tStatus(step)}
                  </span>

                  {isCurrent && (
                    <span
                      className={`text-[11px] font-bold ${stepStyle.textClass}`}
                    >
                      {t.timelineCurrentStage}
                    </span>
                  )}
                </div>

                <div className="mt-0.5 text-xs leading-snug tabular-nums">
                  {timestamp && isReached ? (
                    <span className="text-[#4e564d]">
                      {formatAbsoluteTime(timestamp, language)}
                      <span
                        className="mx-1.5 text-[#c5b69d]"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      <span className="font-semibold text-[#1c4a38]">
                        {formatRelativeTime(timestamp, language)}
                      </span>
                    </span>
                  ) : timestamp && !isReached ? (
                    <span className="text-[#7c7768]">
                      {t.timelinePreviously(formatAbsoluteTime(timestamp, language))}
                    </span>
                  ) : isReached ? (
                    <span className="italic text-[#7c7768]">
                      {t.timelineNotRecorded}
                    </span>
                  ) : (
                    <span className="text-[#969182]">{t.timelinePending}</span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

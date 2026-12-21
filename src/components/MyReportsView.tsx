import { ChevronRight, Plus, Star } from 'lucide-react';
import { AnimalReport, STATUS_STYLES } from '../types/report';
import { formatRelativeTime } from '../utils/geo';
import { AnimalIcon } from './AnimalIcon';
import { useLanguage } from '../i18n/LanguageContext';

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
  const { language, t, tStatus, tAnomaly, tAnimal, tTeam } = useLanguage();

  if (reports.length === 0) {
    return (
      <section className="aas-panel-enter aas-card-shadow rounded-3xl border border-[#e6dac4] bg-[#fffdf8] px-6 py-14 text-center">
        <div className="mx-auto mb-4 flex justify-center gap-2">
          <AnimalIcon animalType="Dog" size="md" />
          <AnimalIcon animalType="Turtle" size="md" />
        </div>
        <h2 className="font-display text-2xl font-semibold text-[#1f241f]">
          {t.myReportsEmptyTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#5a6158]">
          {t.myReportsEmptyDesc}
        </p>
        <button
          type="button"
          onClick={onCreateReport}
          className="aas-coral-shadow mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#e4654b] px-6 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#cf5238] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.heroReportCta}</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label={t.myReportsAria}
      className="aas-panel-enter aas-card-shadow overflow-hidden rounded-3xl border border-[#e6dac4] bg-[#fffdf8]"
    >
      <div className="flex items-center justify-between border-b border-[#efe6d6] px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1f241f]">
            {t.myReportsTitle}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#5a6158]">
            {t.myReportsCount(reports.length)}
          </p>
        </div>
        <span className="text-xs font-semibold text-[#6a685b]">
          {t.newestFirst}
        </span>
      </div>

      <ul className="divide-y divide-[#efe6d6]" role="list">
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
                className={`group flex min-h-[80px] w-full items-center gap-3.5 px-4 py-4 text-left transition-all duration-200 sm:px-5 ${
                  isSelected
                    ? 'bg-[#e6f0ea]'
                    : 'bg-[#fffdf8] hover:bg-[#f7f0e3] active:bg-[#eee4d3]'
                }`}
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
                    <span>{tAnomaly(report.anomalyType)}</span>
                    <span className="text-[#c5b69d]" aria-hidden="true">
                      ·
                    </span>
                    <span>{tAnimal(report.animalType)}</span>
                    <span className="text-[#c5b69d]" aria-hidden="true">
                      ·
                    </span>
                    <span>{formatRelativeTime(report.createdAt, language)}</span>
                    {report.assignedTeam && (
                      <>
                        <span className="text-[#c5b69d]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-semibold text-[#1c4a38]">
                          {tTeam(report.assignedTeam)}
                        </span>
                      </>
                    )}
                  </div>
                  {canRateNow && (
                    <div className="mt-1 text-xs font-bold text-[#e4654b]">
                      {t.resolvedTapToRate}
                    </div>
                  )}
                  {report.rating !== null && (
                    <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5a6158]">
                      <Star
                        className="h-3.5 w-3.5 fill-[#dc9221] text-[#dc9221]"
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        {t.ratedBadge(report.rating)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5 pl-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap sm:text-sm">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: statusStyle.color }}
                      aria-hidden="true"
                    />
                    <span className={statusStyle.textClass}>
                      {tStatus(report.status)}
                    </span>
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
    </section>
  );
}

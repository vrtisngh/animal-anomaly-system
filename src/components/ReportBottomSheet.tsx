import { useEffect } from 'react';
import { User } from 'firebase/auth';
import { X } from 'lucide-react';
import { NearbyReport, RatingPayload } from '../types/report';
import { ReportDetailContent } from './ReportDetailContent';
import { useLanguage } from '../i18n/LanguageContext';

interface ReportBottomSheetProps {
  report: NearbyReport | null;
  canManage: boolean;
  isOwnerLocked: boolean;
  canRate: boolean;
  currentUser: User | null;
  hasConfirmedSeen: boolean;
  isCheckingConfirmation: boolean;
  showDistance?: boolean;
  onClose: () => void;
  onFocusOnMap: (reportId: string) => void;
  onEdit: (report: NearbyReport) => void;
  onDelete: (reportId: string) => Promise<void>;
  onSubmitRating: (reportId: string, payload: RatingPayload) => Promise<void>;
  onConfirmSeen: (reportId: string) => Promise<void>;
  onRequestSignIn: () => void;
}

export function ReportBottomSheet({
  report,
  canManage,
  isOwnerLocked,
  canRate,
  currentUser,
  hasConfirmedSeen,
  isCheckingConfirmation,
  showDistance = true,
  onClose,
  onFocusOnMap,
  onEdit,
  onDelete,
  onSubmitRating,
  onConfirmSeen,
  onRequestSignIn,
}: ReportBottomSheetProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!report) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [report, onClose]);

  if (!report) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t.reportDetailsLabel}
    >
      <div
        className="aas-backdrop-enter absolute inset-0 bg-[#15241d]/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="aas-sheet-enter relative flex max-h-[86dvh] w-full flex-col rounded-t-[32px] bg-[#fffdf8] shadow-2xl">
        <div className="shrink-0 pt-2.5 pb-1">
          <div
            className="mx-auto h-1.5 w-12 rounded-full bg-[#dfd2bc]"
            aria-hidden="true"
          />
          <div className="flex items-center justify-between border-b border-[#efe6d6] px-5 pt-2 pb-2.5">
            <span className="font-display text-sm font-semibold text-[#5a6158]">
              {t.reportDetailsLabel}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeReportDetailsAria}
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[#4a5248] transition-colors hover:bg-[#f2eadc] hover:text-[#1c4a38]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 pt-4 pb-8">
          <ReportDetailContent
            report={report}
            canManage={canManage}
            isOwnerLocked={isOwnerLocked}
            canRate={canRate}
            currentUser={currentUser}
            hasConfirmedSeen={hasConfirmedSeen}
            isCheckingConfirmation={isCheckingConfirmation}
            showDistance={showDistance}
            onFocusOnMap={() => {
              onFocusOnMap(report.id);
              onClose();
            }}
            onEdit={() => {
              onClose();
              onEdit(report);
            }}
            onDelete={async () => {
              await onDelete(report.id);
              onClose();
            }}
            onSubmitRating={(payload) => onSubmitRating(report.id, payload)}
            onConfirmSeen={() => onConfirmSeen(report.id)}
            onRequestSignIn={onRequestSignIn}
          />
        </div>
      </div>
    </div>
  );
}

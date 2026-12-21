import { useEffect } from 'react';
import { X } from 'lucide-react';
import { NearbyReport, RatingPayload } from '../types/report';
import { ReportDetailContent } from './ReportDetailContent';

interface ReportBottomSheetProps {
  report: NearbyReport | null;
  canManage: boolean;
  isOwnerLocked: boolean;
  canRate: boolean;
  showDistance?: boolean;
  onClose: () => void;
  onFocusOnMap: (reportId: string) => void;
  onEdit: (report: NearbyReport) => void;
  onDelete: (reportId: string) => Promise<void>;
  onSubmitRating: (reportId: string, payload: RatingPayload) => Promise<void>;
}

export function ReportBottomSheet({
  report,
  canManage,
  isOwnerLocked,
  canRate,
  showDistance = true,
  onClose,
  onFocusOnMap,
  onEdit,
  onDelete,
  onSubmitRating,
}: ReportBottomSheetProps) {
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
      aria-label="Report details"
    >
      <div
        className="aas-backdrop-enter absolute inset-0 bg-[#0d1714]/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="aas-sheet-enter relative flex max-h-[86dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl">
        <div className="shrink-0 pt-2.5 pb-1">
          <div
            className="mx-auto h-1.5 w-10 rounded-full bg-[#d3dbd8]"
            aria-hidden="true"
          />
          <div className="flex items-center justify-between border-b border-[#e8ecea] px-5 pt-2 pb-2.5">
            <span className="text-xs font-semibold text-[#5e6c67]">
              Report details
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report details"
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[#4a5753] transition-colors hover:bg-[#f0f4f2] hover:text-[#14201c]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 pt-4 pb-7">
          <ReportDetailContent
            report={report}
            canManage={canManage}
            isOwnerLocked={isOwnerLocked}
            canRate={canRate}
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
          />
        </div>
      </div>
    </div>
  );
}

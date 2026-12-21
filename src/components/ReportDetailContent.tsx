import { FormEvent, useEffect, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import {
  NearbyReport,
  RatingPayload,
  REPORT_LIMITS,
  STATUS_STYLES,
  URGENCY_STYLES,
} from '../types/report';
import {
  formatAbsoluteTime,
  formatCoordinates,
  formatDistanceMeters,
  formatRelativeTime,
} from '../utils/geo';

interface ReportDetailContentProps {
  report: NearbyReport;
  canManage: boolean;
  isOwnerLocked: boolean;
  canRate: boolean;
  onFocusOnMap: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onSubmitRating: (payload: RatingPayload) => Promise<void>;
  showDistance?: boolean;
}

export function buildWalkingDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
}

export function ReportDetailContent({
  report,
  canManage,
  isOwnerLocked,
  canRate,
  onFocusOnMap,
  onEdit,
  onDelete,
  onSubmitRating,
  showDistance = true,
}: ReportDetailContentProps) {
  const statusStyle = STATUS_STYLES[report.status];
  const urgencyStyle = URGENCY_STYLES[report.urgency];
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [ratingValue, setRatingValue] = useState<number>(report.rating ?? 0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [feedbackValue, setFeedbackValue] = useState<string>(
    report.feedback ?? ''
  );
  const [isSavingRating, setIsSavingRating] = useState(false);
  const [ratingMessage, setRatingMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleteError(null);
    setRatingValue(report.rating ?? 0);
    setHoverRating(0);
    setFeedbackValue(report.feedback ?? '');
    setRatingMessage(null);
  }, [report.id, report.rating, report.feedback]);

  const handleConfirmDelete = async () => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await onDelete();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Could not delete this report.'
      );
      setIsDeleting(false);
    }
  };

  const handleRatingSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setRatingMessage(null);

    if (ratingValue < 1 || ratingValue > 5) {
      setRatingMessage({
        tone: 'error',
        text: 'Please choose 1 to 5 stars.',
      });
      return;
    }

    setIsSavingRating(true);
    try {
      await onSubmitRating({
        rating: ratingValue,
        feedback: feedbackValue.trim().slice(0, REPORT_LIMITS.feedbackMax),
      });
      setRatingMessage({
        tone: 'success',
        text: report.rating ? 'Rating updated.' : 'Thank you for your rating.',
      });
    } catch (error) {
      setRatingMessage({
        tone: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Could not save your rating. Please try again.',
      });
    } finally {
      setIsSavingRating(false);
    }
  };

  const directionsUrl = buildWalkingDirectionsUrl(report.lat, report.lng);
  const displayedStars = hoverRating || ratingValue;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: statusStyle.color }}
            aria-hidden="true"
          />
          <span className={statusStyle.textClass}>{report.status}</span>
          {showDistance && (
            <>
              <span className="text-[#8a9692]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#53615d] tabular-nums">
                {formatDistanceMeters(report.distanceMeters)} away
              </span>
            </>
          )}
          {report.assignedTeam && (
            <>
              <span className="text-[#8a9692]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#2d3c37]">{report.assignedTeam}</span>
            </>
          )}
        </div>

        <h2 className="font-display text-xl font-bold leading-snug tracking-tight text-[#14201c] [text-wrap:balance] sm:text-2xl">
          {report.title}
        </h2>
      </div>

      {report.photo && (
        <div className="overflow-hidden rounded-xl border border-[#e2e7e5] bg-[#f4f6f5]">
          <img
            src={report.photo}
            alt={report.title}
            className="max-h-64 w-full object-cover"
          />
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 border-y border-[#e2e7e5] py-4 text-sm">
        <div>
          <dt className="text-xs font-medium text-[#5e6c67]">Animal type</dt>
          <dd className="mt-0.5 font-semibold text-[#14201c]">
            {report.animalType}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#5e6c67]">Anomaly type</dt>
          <dd className="mt-0.5 font-semibold text-[#14201c]">
            {report.anomalyType}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#5e6c67]">Urgency</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#14201c]">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: urgencyStyle.color }}
              aria-hidden="true"
            />
            <span className={urgencyStyle.textClass}>{report.urgency}</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#5e6c67]">Status</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#14201c]">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: statusStyle.color }}
              aria-hidden="true"
            />
            {report.status}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs font-medium text-[#5e6c67]">
            {showDistance ? 'Distance' : 'Assigned team'}
          </dt>
          <dd className="mt-0.5 font-semibold text-[#14201c] tabular-nums">
            {showDistance
              ? formatDistanceMeters(report.distanceMeters)
              : report.assignedTeam || 'Unassigned'}
          </dd>
        </div>
      </dl>

      <div>
        <h3 className="text-xs font-medium text-[#5e6c67]">Description</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[#22312c]">
          {report.description}
        </p>
      </div>

      {/* Admin handling info (shown when assigned or note added) */}
      {(report.assignedTeam || report.handlingNote) && (
        <div className="rounded-xl border border-[#dce4e1] bg-[#f6f9f8] p-3.5 text-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0f5c4e]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rescue handling update</span>
          </div>
          {report.assignedTeam && (
            <p className="mt-1.5 text-xs font-medium text-[#2d3c37]">
              Assigned team:{' '}
              <span className="font-semibold text-[#14201c]">
                {report.assignedTeam}
              </span>
            </p>
          )}
          {report.handlingNote && (
            <p className="mt-1.5 leading-relaxed text-[#22312c]">
              {report.handlingNote}
            </p>
          )}
        </div>
      )}

      <div className="space-y-3 border-t border-[#e2e7e5] pt-4 text-sm">
        <div className="flex items-start gap-2.5">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0 text-[#5e6c67]"
            aria-hidden="true"
          />
          <div>
            <div className="text-xs font-medium text-[#5e6c67]">Address</div>
            <div className="mt-0.5 leading-snug text-[#14201c]">
              {report.address}
            </div>
            <div className="mt-1 font-mono text-xs text-[#64736e] tabular-nums">
              {formatCoordinates(report.lat, report.lng)}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <Clock
            className="mt-0.5 h-4 w-4 shrink-0 text-[#5e6c67]"
            aria-hidden="true"
          />
          <div>
            <div className="text-xs font-medium text-[#5e6c67]">
              Reported time
            </div>
            <div className="mt-0.5 text-[#14201c]">
              {formatRelativeTime(report.createdAt)}
              <span className="mx-1.5 text-[#8a9692]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#53615d]">
                {formatAbsoluteTime(report.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <UserIcon
            className="mt-0.5 h-4 w-4 shrink-0 text-[#5e6c67]"
            aria-hidden="true"
          />
          <div>
            <div className="text-xs font-medium text-[#5e6c67]">
              Reported by
            </div>
            <div className="mt-0.5 text-[#14201c]">{report.reporterName}</div>
          </div>
        </div>
      </div>

      {/* Handling rating (editable by reporter when Resolved, read-only for others) */}
      {canRate ? (
        <form
          onSubmit={handleRatingSubmit}
          className="rounded-xl border border-[#d6e2de] bg-[#f6f9f8] p-4"
        >
          <h3 className="text-sm font-semibold text-[#14201c]">
            {report.rating ? 'Update your rating' : 'Rate the handling'}
          </h3>
          <p className="mt-0.5 text-xs text-[#53615d]">
            Share how this resolved report was handled (1–5 stars).
          </p>

          <div
            className="mt-2.5 flex items-center gap-1"
            role="radiogroup"
            aria-label="Rate handling from 1 to 5 stars"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= displayedStars;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={ratingValue === star}
                  aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                  onClick={() => setRatingValue(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[#e6efec]"
                >
                  <Star
                    className={`h-6 w-6 transition-colors ${
                      filled
                        ? 'fill-[#c88a12] text-[#c88a12]'
                        : 'fill-transparent text-[#8b9893]'
                    }`}
                  />
                </button>
              );
            })}
            {ratingValue > 0 && (
              <span className="ml-1.5 text-xs font-semibold text-[#2d3c37] tabular-nums">
                {ratingValue} / 5
              </span>
            )}
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor={`feedback-${report.id}`}
                className="text-xs font-medium text-[#2d3c37]"
              >
                Feedback <span className="text-[#6a7773]">(optional)</span>
              </label>
              <span className="text-xs text-[#64736e] tabular-nums">
                {feedbackValue.length}/{REPORT_LIMITS.feedbackMax}
              </span>
            </div>
            <textarea
              id={`feedback-${report.id}`}
              rows={2}
              maxLength={REPORT_LIMITS.feedbackMax}
              value={feedbackValue}
              onChange={(e) => setFeedbackValue(e.target.value)}
              placeholder="Share a quick note about the response…"
              className="mt-1.5 w-full resize-none rounded-lg border border-[#cfd8d5] bg-white px-3 py-2 text-sm text-[#14201c] placeholder:text-[#7b8883] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
            />
          </div>

          {ratingMessage && (
            <p
              className={`mt-2 text-xs font-medium ${
                ratingMessage.tone === 'error'
                  ? 'text-[#a3271f]'
                  : 'text-[#175c3e]'
              }`}
            >
              {ratingMessage.text}
            </p>
          )}

          <button
            type="submit"
            disabled={isSavingRating || ratingValue < 1}
            className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#0f5c4e] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0c4a3f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSavingRating && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isSavingRating
                ? 'Saving…'
                : report.rating
                  ? 'Update rating'
                  : 'Submit rating'}
            </span>
          </button>
        </form>
      ) : (
        report.status === 'Resolved' &&
        report.rating !== null && (
          <div className="rounded-xl border border-[#e2e7e5] bg-[#f8fafa] p-3.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5e6c67]">
                Reporter rating
              </span>
              <div
                className="flex items-center gap-0.5"
                aria-label={`Rated ${report.rating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= (report.rating ?? 0)
                        ? 'fill-[#c88a12] text-[#c88a12]'
                        : 'fill-transparent text-[#c1cac7]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1.5 text-xs font-semibold text-[#14201c] tabular-nums">
                  {report.rating}/5
                </span>
              </div>
            </div>
            {report.feedback && (
              <p className="mt-2 leading-relaxed text-[#22312c]">
                {report.feedback}
              </p>
            )}
          </div>
        )
      )}

      {/* Primary navigation & map actions */}
      <div className="flex flex-col gap-2.5 pt-1">
        <div className="grid grid-cols-2 gap-2">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0f5c4e] px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0c4a3f] active:scale-[0.99] whitespace-nowrap"
          >
            <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Navigate</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={onFocusOnMap}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#cfd8d5] bg-white px-3 py-2.5 text-sm font-semibold text-[#14201c] transition-colors hover:bg-[#f2f5f4] active:scale-[0.99] whitespace-nowrap"
          >
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Show on map</span>
          </button>
        </div>

        {canManage && !confirmingDelete && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#cfd8d5] bg-white px-4 py-2 text-sm font-semibold text-[#14201c] transition-colors hover:bg-[#f2f5f4]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#e6c9c6] bg-white px-4 py-2 text-sm font-semibold text-[#a3271f] transition-colors hover:bg-[#fcf2f1]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        )}

        {canManage && confirmingDelete && (
          <div className="rounded-xl border border-[#e6c9c6] bg-[#fcf2f1] p-3">
            <p className="text-xs font-medium text-[#75201a]">
              Delete this report permanently?
            </p>
            {deleteError && (
              <p className="mt-1.5 text-xs text-[#a3271f]">{deleteError}</p>
            )}
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={isDeleting}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[#d5ddda] bg-white px-3 text-xs font-semibold text-[#2d3c37] transition-colors hover:bg-[#f2f5f4] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#b32f26] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#96251d] disabled:cursor-wait disabled:opacity-75"
              >
                {isDeleting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>{isDeleting ? 'Deleting…' : 'Confirm delete'}</span>
              </button>
            </div>
          </div>
        )}

        {isOwnerLocked && (
          <p className="text-center text-xs text-[#5e6c67]">
            Editing and deleting are only available while status is New.
          </p>
        )}
      </div>
    </div>
  );
}

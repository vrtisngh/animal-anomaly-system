import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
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
import { AnimalIcon } from './AnimalIcon';
import { StatusTimeline } from './StatusTimeline';
import { ReportCommentsSection } from './ReportCommentsSection';
import { useLanguage } from '../i18n/LanguageContext';

interface ReportDetailContentProps {
  report: NearbyReport;
  canManage: boolean;
  isOwnerLocked: boolean;
  canRate: boolean;
  currentUser: User | null;
  hasConfirmedSeen: boolean;
  isCheckingConfirmation: boolean;
  onFocusOnMap: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onSubmitRating: (payload: RatingPayload) => Promise<void>;
  onConfirmSeen: () => Promise<void>;
  onRequestSignIn: () => void;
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
  currentUser,
  hasConfirmedSeen,
  isCheckingConfirmation,
  onFocusOnMap,
  onEdit,
  onDelete,
  onSubmitRating,
  onConfirmSeen,
  onRequestSignIn,
  showDistance = true,
}: ReportDetailContentProps) {
  const { language, t, tStatus, tUrgency, tAnomaly, tAnimal, tTeam } =
    useLanguage();
  const isSignedIn = Boolean(currentUser);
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
  const [isConfirmingSeen, setIsConfirmingSeen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleteError(null);
    setRatingValue(report.rating ?? 0);
    setHoverRating(0);
    setFeedbackValue(report.feedback ?? '');
    setRatingMessage(null);
    setConfirmError(null);
  }, [report.id, report.rating, report.feedback]);

  const handleConfirmSeenClick = async () => {
    if (isConfirmingSeen || hasConfirmedSeen || isCheckingConfirmation) return;
    setConfirmError(null);
    setIsConfirmingSeen(true);
    try {
      await onConfirmSeen();
    } catch (error) {
      setConfirmError(
        error instanceof Error ? error.message : t.confirmSeenErr
      );
    } finally {
      setIsConfirmingSeen(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await onDelete();
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : t.formErrDeleteReport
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
        text: t.ratingChooseStarsErr,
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
        text: report.rating ? t.ratingUpdatedMsg : t.ratingSavedMsg,
      });
    } catch (error) {
      setRatingMessage({
        tone: 'error',
        text: error instanceof Error ? error.message : t.ratingSaveErr,
      });
    } finally {
      setIsSavingRating(false);
    }
  };

  const directionsUrl = buildWalkingDirectionsUrl(report.lat, report.lng);
  const displayedStars = hoverRating || ratingValue;

  return (
    <div className="aas-panel-enter flex flex-col gap-5">
      <div className="flex items-start gap-3.5">
        <AnimalIcon animalType={report.animalType} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs font-bold">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: statusStyle.color }}
              aria-hidden="true"
            />
            <span className={statusStyle.textClass}>
              {tStatus(report.status)}
            </span>
            {showDistance && (
              <>
                <span className="text-[#c5b69d]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#5a6158] tabular-nums">
                  {formatDistanceMeters(report.distanceMeters, language)}{' '}
                  {t.awaySuffix}
                </span>
              </>
            )}
            {report.assignedTeam && (
              <>
                <span className="text-[#c5b69d]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#1c4a38]">
                  {tTeam(report.assignedTeam)}
                </span>
              </>
            )}
          </div>

          <h2 className="font-display text-xl font-semibold leading-snug text-[#1f241f] [text-wrap:balance] sm:text-2xl">
            {report.title}
          </h2>
        </div>
      </div>

      {report.photo && (
        <div className="overflow-hidden rounded-2xl border border-[#e6dac4] bg-[#f4ede0]">
          <img
            src={report.photo}
            alt={report.title}
            className="max-h-64 w-full object-cover"
          />
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl bg-[#f5eee1] p-4 text-sm">
        <div>
          <dt className="text-xs font-semibold text-[#6a685b]">
            {t.animalTypeLabel}
          </dt>
          <dd className="mt-0.5 font-bold text-[#1f241f]">
            {tAnimal(report.animalType)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-[#6a685b]">
            {t.anomalyTypeLabel}
          </dt>
          <dd className="mt-0.5 font-bold text-[#1f241f]">
            {tAnomaly(report.anomalyType)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-[#6a685b]">
            {t.urgencyLabel}
          </dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-bold text-[#1f241f]">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: urgencyStyle.color }}
              aria-hidden="true"
            />
            <span className={urgencyStyle.textClass}>
              {tUrgency(report.urgency)}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-[#6a685b]">
            {t.statusLabel}
          </dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-bold text-[#1f241f]">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: statusStyle.color }}
              aria-hidden="true"
            />
            {tStatus(report.status)}
          </dd>
        </div>
        <div className="col-span-2 border-t border-[#e5d9c4] pt-3">
          <dt className="text-xs font-semibold text-[#6a685b]">
            {showDistance ? t.distanceFromYou : t.assignedTeamLabel}
          </dt>
          <dd className="mt-0.5 font-bold text-[#1c4a38] tabular-nums">
            {showDistance
              ? formatDistanceMeters(report.distanceMeters, language)
              : report.assignedTeam
                ? tTeam(report.assignedTeam)
                : t.unassigned}
          </dd>
        </div>
      </dl>

      <div>
        <h3 className="text-xs font-bold text-[#6a685b]">
          {t.descriptionLabel}
        </h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[#2c312b]">
          {report.description}
        </p>
      </div>

      {/* Status timeline */}
      <StatusTimeline report={report} />

      {/* Admin handling info */}
      {(report.assignedTeam || report.handlingNote) && (
        <div className="rounded-2xl border border-[#cde0d4] bg-[#e8f2ec] p-4 text-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1c4a38]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t.rescueHandlingUpdate}</span>
          </div>
          {report.assignedTeam && (
            <p className="mt-1.5 text-xs font-semibold text-[#2d4a3d]">
              {t.assignedTeamLabel}:{' '}
              <span className="font-bold text-[#1c4a38]">
                {tTeam(report.assignedTeam)}
              </span>
            </p>
          )}
          {report.handlingNote && (
            <p className="mt-1.5 leading-relaxed text-[#22352c]">
              {report.handlingNote}
            </p>
          )}
        </div>
      )}

      <div className="space-y-3 border-t border-[#ece2d1] pt-4 text-sm">
        <div className="flex items-start gap-2.5">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1c4a38]"
            aria-hidden="true"
          />
          <div>
            <div className="text-xs font-semibold text-[#6a685b]">
              {t.addressLabel}
            </div>
            <div className="mt-0.5 leading-snug text-[#1f241f]">
              {report.address}
            </div>
            <div className="mt-1 font-mono text-xs text-[#6d6d62] tabular-nums">
              {formatCoordinates(report.lat, report.lng)}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <Clock
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1c4a38]"
            aria-hidden="true"
          />
          <div>
            <div className="text-xs font-semibold text-[#6a685b]">
              {t.reportedTimeLabel}
            </div>
            <div className="mt-0.5 text-[#1f241f]">
              {formatRelativeTime(report.createdAt, language)}
              <span className="mx-1.5 text-[#c5b69d]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#5a6158]">
                {formatAbsoluteTime(report.createdAt, language)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <UserIcon
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1c4a38]"
            aria-hidden="true"
          />
          <div>
            <div className="text-xs font-semibold text-[#6a685b]">
              {t.reportedByLabel}
            </div>
            <div className="mt-0.5 font-semibold text-[#1f241f]">
              {report.reporterName}
            </div>
          </div>
        </div>
      </div>

      {/* Handling rating */}
      {canRate ? (
        <form
          onSubmit={handleRatingSubmit}
          className="rounded-2xl border border-[#e8d9b5] bg-[#fbf3e1] p-4"
        >
          <h3 className="font-display text-base font-semibold text-[#1f241f]">
            {report.rating ? t.rateTitleUpdate : t.rateTitleNew}
          </h3>
          <p className="mt-0.5 text-xs text-[#5d5948]">{t.rateSubtitle}</p>

          <div
            className="mt-2.5 flex items-center gap-0.5"
            role="radiogroup"
            aria-label={t.rateGroupAria}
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
                  aria-label={t.rateStarAria(star)}
                  onClick={() => setRatingValue(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-150 hover:scale-110 hover:bg-[#f2e5c6]"
                >
                  <Star
                    className={`h-6 w-6 transition-colors ${
                      filled
                        ? 'fill-[#dc9221] text-[#dc9221]'
                        : 'fill-transparent text-[#a3977c]'
                    }`}
                  />
                </button>
              );
            })}
            {ratingValue > 0 && (
              <span className="ml-2 text-xs font-extrabold text-[#1f241f] tabular-nums">
                {ratingValue} / 5
              </span>
            )}
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor={`feedback-${report.id}`}
                className="text-xs font-bold text-[#3a362b]"
              >
                {t.feedbackLabel}{' '}
                <span className="font-normal text-[#746d5b]">
                  {t.optionalLabel}
                </span>
              </label>
              <span className="text-xs text-[#6e6754] tabular-nums">
                {feedbackValue.length}/{REPORT_LIMITS.feedbackMax}
              </span>
            </div>
            <textarea
              id={`feedback-${report.id}`}
              rows={2}
              maxLength={REPORT_LIMITS.feedbackMax}
              value={feedbackValue}
              onChange={(e) => setFeedbackValue(e.target.value)}
              placeholder={t.feedbackPlaceholder}
              className="mt-1.5 w-full resize-none rounded-xl border border-[#dfd1ae] bg-[#fffdf8] px-3 py-2 text-sm text-[#1f241f] placeholder:text-[#8c8573] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
            />
          </div>

          {ratingMessage && (
            <p
              className={`mt-2 text-xs font-bold ${
                ratingMessage.tone === 'error'
                  ? 'text-[#b53728]'
                  : 'text-[#1c593f]'
              }`}
            >
              {ratingMessage.text}
            </p>
          )}

          <button
            type="submit"
            disabled={isSavingRating || ratingValue < 1}
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1c4a38] px-4 py-2 text-sm font-bold text-[#faf5ec] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#15392b] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isSavingRating && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isSavingRating
                ? t.saving
                : report.rating
                  ? t.updateRatingBtn
                  : t.submitRatingBtn}
            </span>
          </button>
        </form>
      ) : (
        report.status === 'Resolved' &&
        report.rating !== null && (
          <div className="rounded-2xl border border-[#e8d9b5] bg-[#fbf3e1] p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#5d5948]">
                {t.reporterRatingTitle}
              </span>
              <div
                className="flex items-center gap-0.5"
                aria-label={t.ratedAria(report.rating)}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= (report.rating ?? 0)
                        ? 'fill-[#dc9221] text-[#dc9221]'
                        : 'fill-transparent text-[#cbbd9d]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1.5 text-xs font-extrabold text-[#1f241f] tabular-nums">
                  {report.rating}/5
                </span>
              </div>
            </div>
            {report.feedback && (
              <p className="mt-2 leading-relaxed text-[#2c312b]">
                {report.feedback}
              </p>
            )}
          </div>
        )
      )}

      {/* I saw this too confirmation */}
      <div className="pt-1">
        {isSignedIn ? (
          <div>
            <button
              type="button"
              onClick={() => void handleConfirmSeenClick()}
              disabled={
                hasConfirmedSeen || isConfirmingSeen || isCheckingConfirmation
              }
              aria-pressed={hasConfirmedSeen}
              className={`inline-flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-sm font-bold transition-all duration-200 ${
                hasConfirmedSeen
                  ? 'border-[#1c4a38] bg-[#1c4a38] text-[#faf5ec] cursor-default'
                  : 'border-[#cde0d4] bg-[#edf5f0] text-[#1c4a38] hover:-translate-y-0.5 hover:bg-[#dfeee5] active:scale-[0.98] disabled:cursor-wait disabled:opacity-75'
              }`}
            >
              <span className="flex items-center gap-2">
                {isConfirmingSeen || isCheckingConfirmation ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : hasConfirmedSeen ? (
                  <CheckCircle2 className="h-4 w-4 text-[#9ce0be]" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isConfirmingSeen
                    ? t.confirming
                    : hasConfirmedSeen
                      ? t.youSawThisToo
                      : t.iSawThisToo}
                </span>
              </span>
              <span
                className={`inline-flex min-w-[28px] items-center justify-center rounded-xl px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                  hasConfirmedSeen
                    ? 'bg-[#faf5ec]/20 text-[#faf5ec]'
                    : 'bg-[#fffdf8] text-[#1c4a38]'
                }`}
              >
                {report.seenCount}
              </span>
            </button>
            {confirmError && (
              <p className="mt-1.5 text-xs font-bold text-[#b53728]">
                {confirmError}
              </p>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#e6dac4] bg-[#f5eee1] px-4 py-3 text-xs font-semibold text-[#4e564d]">
            <span className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#1c4a38]" aria-hidden="true" />
              <span className="tabular-nums">
                {report.seenCount === 0
                  ? t.noExtraSightings
                  : t.peopleSawThisToo(report.seenCount)}
              </span>
            </span>
            <span className="text-[#6a685b]">{t.signInToConfirm}</span>
          </div>
        )}
      </div>

      {/* Primary actions */}
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="aas-coral-shadow inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-[#e4654b] px-3 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#cf5238] active:scale-[0.98] whitespace-nowrap"
          >
            <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.navigate}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={onFocusOnMap}
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[#d6c9b2] bg-[#fffdf8] px-3 py-2.5 text-sm font-bold text-[#1c4a38] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e4eee8] active:scale-[0.98] whitespace-nowrap"
          >
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.showOnMap}</span>
          </button>
        </div>

        {canManage && !confirmingDelete && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-4 py-2 text-sm font-bold text-[#1f241f] transition-colors hover:bg-[#f2eadc]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>{t.edit}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#ecc4bc] bg-[#fffdf8] px-4 py-2 text-sm font-bold text-[#b53728] transition-colors hover:bg-[#fbe9e4]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.delete}</span>
            </button>
          </div>
        )}

        {canManage && confirmingDelete && (
          <div className="rounded-2xl border border-[#ecc4bc] bg-[#fbe9e4] p-3.5">
            <p className="text-xs font-bold text-[#8a281c]">
              {t.confirmDeleteTitle}
            </p>
            {deleteError && (
              <p className="mt-1.5 text-xs text-[#b53728]">{deleteError}</p>
            )}
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={isDeleting}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#dfd2bc] bg-[#fffdf8] px-3 text-xs font-bold text-[#1f241f] transition-colors hover:bg-[#f2eadc] disabled:opacity-60"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#b53728] px-3 text-xs font-bold text-white transition-colors hover:bg-[#962a1d] disabled:cursor-wait disabled:opacity-75"
              >
                {isDeleting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>{isDeleting ? t.deleting : t.confirmDeleteBtn}</span>
              </button>
            </div>
          </div>
        )}

        {isOwnerLocked && (
          <p className="text-center text-xs text-[#6a685b]">
            {t.ownerLockedHint}
          </p>
        )}
      </div>

      {/* Comments */}
      <ReportCommentsSection
        reportId={report.id}
        currentUser={currentUser}
        onRequestSignIn={onRequestSignIn}
      />
    </div>
  );
}

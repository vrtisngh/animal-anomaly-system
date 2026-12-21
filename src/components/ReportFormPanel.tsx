import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Loader2,
  LocateFixed,
  MapPin,
  Trash2,
} from 'lucide-react';
import {
  ANIMAL_TYPE_OPTIONS,
  ANOMALY_TYPES,
  AnomalyType,
  AnimalReport,
  GeoPoint,
  NearbyReport,
  REPORT_LIMITS,
  ReportFormPayload,
  STATUS_STYLES,
  URGENCY_LEVELS,
  URGENCY_STYLES,
  UrgencyLevel,
} from '../types/report';
import {
  calculateDistanceMeters,
  formatCoordinates,
  formatDistanceMeters,
} from '../utils/geo';
import { resizeImageToJpegDataUrl } from '../utils/image';
import { AnimalIcon } from './AnimalIcon';
import { useLanguage } from '../i18n/LanguageContext';

const DUPLICATE_CHECK_RADIUS_METERS = 100;

interface PendingDuplicateWarning {
  payload: ReportFormPayload;
  matches: NearbyReport[];
}

interface ReportFormPanelProps {
  mode: 'create' | 'edit';
  initialReport?: AnimalReport | null;
  existingReports: AnimalReport[];
  pickedLocation: GeoPoint | null;
  onUseCurrentLocation: () => void;
  isLocating: boolean;
  onSubmit: (payload: ReportFormPayload) => Promise<void>;
  onCancel: () => void;
}

export function ReportFormPanel({
  mode,
  initialReport,
  existingReports,
  pickedLocation,
  onUseCurrentLocation,
  isLocating,
  onSubmit,
  onCancel,
}: ReportFormPanelProps) {
  const { language, t, tStatus, tUrgency, tAnomaly, tAnimal } = useLanguage();
  const isEditing = mode === 'edit' && Boolean(initialReport);

  const [title, setTitle] = useState(initialReport?.title ?? '');
  const [selectedAnimalOption, setSelectedAnimalOption] = useState(() => {
    if (!initialReport) return 'Dog';
    return ANIMAL_TYPE_OPTIONS.includes(initialReport.animalType)
      ? initialReport.animalType
      : 'Other';
  });
  const [customAnimalType, setCustomAnimalType] = useState(() => {
    if (!initialReport) return '';
    return ANIMAL_TYPE_OPTIONS.includes(initialReport.animalType)
      ? ''
      : initialReport.animalType;
  });
  const [anomalyType, setAnomalyType] = useState<AnomalyType>(
    initialReport?.anomalyType ?? 'Injured'
  );
  const [urgency, setUrgency] = useState<UrgencyLevel>(
    initialReport?.urgency ?? 'Medium'
  );
  const [description, setDescription] = useState(
    initialReport?.description ?? ''
  );
  const [address, setAddress] = useState(initialReport?.address ?? '');
  const [photo, setPhoto] = useState(initialReport?.photo ?? '');
  const [isResizingPhoto, setIsResizingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDuplicate, setPendingDuplicate] =
    useState<PendingDuplicateWarning | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditing && initialReport) {
      setTitle(initialReport.title);
      const isKnown = ANIMAL_TYPE_OPTIONS.includes(initialReport.animalType);
      setSelectedAnimalOption(isKnown ? initialReport.animalType : 'Other');
      setCustomAnimalType(isKnown ? '' : initialReport.animalType);
      setAnomalyType(initialReport.anomalyType);
      setUrgency(initialReport.urgency ?? 'Medium');
      setDescription(initialReport.description);
      setAddress(initialReport.address);
      setPhoto(initialReport.photo);
    } else if (!isEditing) {
      setTitle('');
      setSelectedAnimalOption('Dog');
      setCustomAnimalType('');
      setAnomalyType('Injured');
      setUrgency('Medium');
      setDescription('');
      setAddress('');
      setPhoto('');
    }
    setErrorMessage(null);
    setPendingDuplicate(null);
  }, [isEditing, initialReport]);

  useEffect(() => {
    if (!pendingDuplicate) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        setPendingDuplicate(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingDuplicate, isSubmitting]);

  const effectiveAnimalType =
    selectedAnimalOption === 'Other' && customAnimalType.trim()
      ? customAnimalType.trim()
      : selectedAnimalOption;

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setIsResizingPhoto(true);
    try {
      const dataUrl = await resizeImageToJpegDataUrl(file);
      setPhoto(dataUrl);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t.formErrPhotoProcess
      );
    } finally {
      setIsResizingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = () => {
    setPhoto('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!pickedLocation) {
      setErrorMessage(t.formErrNoLocation);
      return;
    }

    const trimmedDescription = description.trim();
    if (trimmedDescription.length < REPORT_LIMITS.descriptionMin) {
      setErrorMessage(t.formErrDescriptionMin(REPORT_LIMITS.descriptionMin));
      return;
    }

    if (trimmedDescription.length > REPORT_LIMITS.descriptionMax) {
      setErrorMessage(t.formErrDescriptionMax(REPORT_LIMITS.descriptionMax));
      return;
    }

    const animalValue = effectiveAnimalType.trim();
    if (animalValue.length < REPORT_LIMITS.animalTypeMin) {
      setErrorMessage(t.formErrAnimalType);
      return;
    }

    const generatedTitle = `${anomalyType} ${animalValue.toLowerCase()}`;
    const finalTitle = title.trim() || generatedTitle;
    if (finalTitle.length < REPORT_LIMITS.titleMin) {
      setErrorMessage(t.formErrTitleMin(REPORT_LIMITS.titleMin));
      return;
    }

    const payload: ReportFormPayload = {
      title: finalTitle.slice(0, REPORT_LIMITS.titleMax),
      animalType: animalValue.slice(0, REPORT_LIMITS.animalTypeMax),
      anomalyType,
      urgency,
      description: trimmedDescription,
      photo,
      address:
        address.trim() ||
        `Near ${formatCoordinates(pickedLocation.lat, pickedLocation.lng)}`,
      lat: pickedLocation.lat,
      lng: pickedLocation.lng,
    };

    const normalizedType = animalValue.toLowerCase();
    const nearbyMatches: NearbyReport[] = existingReports
      .filter((report) => {
        if (isEditing && initialReport && report.id === initialReport.id) {
          return false;
        }
        if (report.status === 'Resolved') {
          return false;
        }
        if (report.animalType.trim().toLowerCase() !== normalizedType) {
          return false;
        }
        const dist = calculateDistanceMeters(pickedLocation, {
          lat: report.lat,
          lng: report.lng,
        });
        return dist <= DUPLICATE_CHECK_RADIUS_METERS;
      })
      .map((report) => ({
        ...report,
        distanceMeters: calculateDistanceMeters(pickedLocation, {
          lat: report.lat,
          lng: report.lng,
        }),
      }))
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    if (nearbyMatches.length > 0) {
      setPendingDuplicate({ payload, matches: nearbyMatches });
      return;
    }

    await performSubmit(payload);
  };

  const performSubmit = async (payload: ReportFormPayload) => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await onSubmit(payload);
      setPendingDuplicate(null);
    } catch (error) {
      setPendingDuplicate(null);
      setErrorMessage(
        error instanceof Error ? error.message : t.formErrSaveReport
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="aas-panel-enter flex flex-col gap-4"
      noValidate
    >
      {/* Location picker summary */}
      <div className="rounded-2xl border border-[#d4e0d8] bg-[#eaf3ed] p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-[#e4654b]"
              aria-hidden="true"
            />
            <div>
              <div className="text-xs font-bold text-[#1c4a38]">
                {pickedLocation
                  ? t.selectedLocationLabel
                  : t.chooseLocationLabel}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#3b5748] tabular-nums">
                {pickedLocation
                  ? formatCoordinates(pickedLocation.lat, pickedLocation.lng)
                  : t.tapMapHint}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onUseCurrentLocation}
            disabled={isLocating}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#c3d5c9] bg-[#fffdf8] px-3 py-1.5 text-xs font-bold text-[#1c4a38] transition-all duration-150 hover:bg-[#dceae1] disabled:opacity-70 whitespace-nowrap"
          >
            {isLocating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{t.useCurrentLocation}</span>
          </button>
        </div>
      </div>

      {/* Animal type picker with playful icons */}
      <fieldset>
        <legend className="text-xs font-bold text-[#3c433b]">
          {t.animalTypeLabel}
        </legend>
        <div className="mt-1.5 grid grid-cols-4 gap-2">
          {ANIMAL_TYPE_OPTIONS.map((option) => {
            const active = selectedAnimalOption === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setSelectedAnimalOption(option)}
                aria-pressed={active}
                className={`flex min-h-[70px] flex-col items-center justify-center gap-1 rounded-2xl border p-2 text-xs font-bold transition-all duration-150 active:scale-[0.97] ${
                  active
                    ? 'border-[#1c4a38] bg-[#e4eee8] text-[#1c4a38] shadow-xs'
                    : 'border-[#e6dac4] bg-[#fffdf8] text-[#4c534a] hover:border-[#cfc0a6] hover:bg-[#f7f0e3]'
                }`}
              >
                <AnimalIcon animalType={option} size="xs" />
                <span className="truncate">{tAnimal(option)}</span>
              </button>
            );
          })}
        </div>

        {selectedAnimalOption === 'Other' && (
          <input
            type="text"
            value={customAnimalType}
            onChange={(e) => setCustomAnimalType(e.target.value)}
            maxLength={REPORT_LIMITS.animalTypeMax}
            placeholder={t.customAnimalPlaceholder}
            className="mt-2.5 min-h-[46px] w-full rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 text-sm text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
          />
        )}
      </fieldset>

      {/* Anomaly type */}
      <fieldset>
        <legend className="text-xs font-bold text-[#3c433b]">
          {t.whatHappenedLabel}
        </legend>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {ANOMALY_TYPES.map((type) => {
            const active = anomalyType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setAnomalyType(type)}
                aria-pressed={active}
                className={`min-h-[42px] rounded-xl px-2 py-2 text-xs font-bold transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-[#1c4a38] text-[#faf5ec]'
                    : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f4ecdf]'
                }`}
              >
                {tAnomaly(type)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Urgency */}
      <fieldset>
        <legend className="text-xs font-bold text-[#3c433b]">
          {t.urgencyLabel}
        </legend>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {URGENCY_LEVELS.map((level) => {
            const active = urgency === level;
            const style = URGENCY_STYLES[level];
            return (
              <button
                key={level}
                type="button"
                onClick={() => setUrgency(level)}
                aria-pressed={active}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-[#1c4a38] text-[#faf5ec]'
                    : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f4ecdf]'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: style.color,
                    boxShadow: active
                      ? '0 0 0 1.5px rgba(250,245,236,0.9)'
                      : 'none',
                  }}
                  aria-hidden="true"
                />
                <span>{tUrgency(level)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor="report-description"
            className="text-xs font-bold text-[#3c433b]"
          >
            {t.descriptionLabel}
          </label>
          <span
            className={`text-xs tabular-nums ${
              description.length >= REPORT_LIMITS.descriptionMax
                ? 'font-bold text-[#b53728]'
                : 'text-[#6a685b]'
            }`}
          >
            {description.length}/{REPORT_LIMITS.descriptionMax}
          </span>
        </div>
        <textarea
          id="report-description"
          rows={3}
          maxLength={REPORT_LIMITS.descriptionMax}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t.descriptionPlaceholder}
          className="mt-1.5 w-full resize-none rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 py-2.5 text-sm leading-relaxed text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
        />
      </div>

      {/* Optional Title */}
      <div>
        <label
          htmlFor="report-title"
          className="block text-xs font-bold text-[#3c433b]"
        >
          {t.titleLabel}{' '}
          <span className="font-normal text-[#787467]">{t.optionalLabel}</span>
        </label>
        <input
          id="report-title"
          type="text"
          maxLength={REPORT_LIMITS.titleMax}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            language === 'zh-TW'
              ? `${tAnomaly(anomalyType)}${tAnimal(effectiveAnimalType)}`
              : `${anomalyType} ${effectiveAnimalType.toLowerCase()}`
          }
          className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 text-sm text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
        />
      </div>

      {/* Optional Address */}
      <div>
        <label
          htmlFor="report-address"
          className="block text-xs font-bold text-[#3c433b]"
        >
          {t.addressOrLandmarkLabel}{' '}
          <span className="font-normal text-[#787467]">{t.optionalLabel}</span>
        </label>
        <input
          id="report-address"
          type="text"
          maxLength={REPORT_LIMITS.addressMax}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder={t.addressPlaceholder}
          className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 text-sm text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
        />
      </div>

      {/* Optional Photo attachment */}
      <div>
        <span className="block text-xs font-bold text-[#3c433b]">
          {t.photoLabel}{' '}
          <span className="font-normal text-[#787467]">{t.photoHint}</span>
        </span>

        <input
          ref={fileInputRef}
          id="report-photo-input"
          type="file"
          accept="image/*"
          onChange={handlePhotoChange}
          className="sr-only"
        />

        {photo ? (
          <div className="mt-1.5 overflow-hidden rounded-2xl border border-[#e2d5be] bg-[#f4ede0]">
            <img
              src={photo}
              alt={t.photoLabel}
              className="max-h-48 w-full object-cover"
            />
            <div className="flex items-center justify-between px-3.5 py-2">
              <span className="text-xs font-semibold text-[#5a6158]">
                {t.photoReady}
              </span>
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-[#b53728] transition-colors hover:bg-[#fbe9e4]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.removePhoto}</span>
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor="report-photo-input"
            className="mt-1.5 flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#cfc1a8] bg-[#f6efe3] px-4 py-3 text-sm font-bold text-[#1c4a38] transition-colors hover:border-[#1c4a38] hover:bg-[#e8f0eb]"
          >
            {isResizingPhoto ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin text-[#1c4a38]"
                  aria-hidden="true"
                />
                <span>{t.resizingPhoto}</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 text-[#e4654b]" aria-hidden="true" />
                <span>{t.attachOnePhoto}</span>
              </>
            )}
          </label>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-2xl border border-[#ecc4bc] bg-[#fbe9e4] px-3.5 py-2.5 text-xs font-bold text-[#9a2e22]"
        >
          {errorMessage}
        </p>
      )}

      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-4 py-2.5 text-sm font-bold text-[#3f463d] transition-colors hover:bg-[#f2eadc] disabled:opacity-60"
        >
          {t.cancel}
        </button>
        <button
          type="submit"
          disabled={isSubmitting || isResizingPhoto}
          className="aas-coral-shadow inline-flex min-h-[48px] flex-[1.6] items-center justify-center gap-2 rounded-2xl bg-[#e4654b] px-5 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#cf5238] active:scale-[0.98] disabled:cursor-wait disabled:opacity-75"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isSubmitting
              ? isEditing
                ? t.saving
                : t.submitting
              : isEditing
                ? t.saveChanges
                : t.submitReport}
          </span>
        </button>
      </div>

      {/* Duplicate warning dialog */}
      {pendingDuplicate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="duplicate-warning-title"
        >
          <div
            className="aas-backdrop-enter absolute inset-0 bg-[#18281f]/50 backdrop-blur-[2px]"
            onClick={() => {
              if (!isSubmitting) setPendingDuplicate(null);
            }}
            aria-hidden="true"
          />

          <div className="aas-modal-enter aas-card-shadow relative z-10 w-full max-w-md rounded-3xl border border-[#e8d29e] bg-[#fffdf8] p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#fbf2dc] text-[#b46d0c]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3
                  id="duplicate-warning-title"
                  className="font-display text-lg font-semibold leading-snug text-[#1f241f]"
                >
                  {t.dupTitle}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4e564d]">
                  {pendingDuplicate.matches.length === 1
                    ? t.dupSingleDesc(tAnimal(pendingDuplicate.payload.animalType))
                    : t.dupMultiDesc(
                        pendingDuplicate.matches.length,
                        tAnimal(pendingDuplicate.payload.animalType)
                      )}
                </p>
              </div>
            </div>

            <ul
              className="mt-4 max-h-52 space-y-2 overflow-y-auto"
              role="list"
            >
              {pendingDuplicate.matches.map((match) => {
                const statusStyle = STATUS_STYLES[match.status];
                return (
                  <li
                    key={match.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#ebe1cf] bg-[#faf5ec] px-3.5 py-2.5"
                  >
                    <AnimalIcon animalType={match.animalType} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#1f241f]">
                        {match.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#5a6158] tabular-nums">
                        <span className="inline-flex items-center gap-1 font-bold">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: statusStyle.color }}
                            aria-hidden="true"
                          />
                          <span className={statusStyle.textClass}>
                            {tStatus(match.status)}
                          </span>
                        </span>
                        <span className="text-[#c5b69d]" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          {formatDistanceMeters(match.distanceMeters, language)}{' '}
                          {t.awaySuffix}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDuplicate(null)}
                disabled={isSubmitting}
                className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-4 py-2 text-sm font-bold text-[#3f463d] transition-colors hover:bg-[#f2eadc] disabled:opacity-60"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => void performSubmit(pendingDuplicate.payload)}
                disabled={isSubmitting}
                className="aas-coral-shadow inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-[#e4654b] px-4 py-2 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#cf5238] disabled:cursor-wait disabled:opacity-75"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{isSubmitting ? t.submitting : t.submitAnyway}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

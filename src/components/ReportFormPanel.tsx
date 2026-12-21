import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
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
  REPORT_LIMITS,
  ReportFormPayload,
  URGENCY_LEVELS,
  URGENCY_STYLES,
  UrgencyLevel,
} from '../types/report';
import { formatCoordinates } from '../utils/geo';
import { resizeImageToJpegDataUrl } from '../utils/image';
import { AnimalIcon } from './AnimalIcon';

interface ReportFormPanelProps {
  mode: 'create' | 'edit';
  initialReport?: AnimalReport | null;
  pickedLocation: GeoPoint | null;
  onUseCurrentLocation: () => void;
  isLocating: boolean;
  onSubmit: (payload: ReportFormPayload) => Promise<void>;
  onCancel: () => void;
}

export function ReportFormPanel({
  mode,
  initialReport,
  pickedLocation,
  onUseCurrentLocation,
  isLocating,
  onSubmit,
  onCancel,
}: ReportFormPanelProps) {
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
  }, [isEditing, initialReport]);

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
        error instanceof Error
          ? error.message
          : 'Could not process the selected photo.'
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
      setErrorMessage(
        'Tap the map to choose the location, or use your current location.'
      );
      return;
    }

    const trimmedDescription = description.trim();
    if (trimmedDescription.length < REPORT_LIMITS.descriptionMin) {
      setErrorMessage(
        `Please write a brief description (at least ${REPORT_LIMITS.descriptionMin} characters).`
      );
      return;
    }

    if (trimmedDescription.length > REPORT_LIMITS.descriptionMax) {
      setErrorMessage(
        `Description must be ${REPORT_LIMITS.descriptionMax} characters or fewer.`
      );
      return;
    }

    const animalValue = effectiveAnimalType.trim();
    if (animalValue.length < REPORT_LIMITS.animalTypeMin) {
      setErrorMessage('Please choose or enter an animal type.');
      return;
    }

    const generatedTitle = `${anomalyType} ${animalValue.toLowerCase()}`;
    const finalTitle = title.trim() || generatedTitle;
    if (finalTitle.length < REPORT_LIMITS.titleMin) {
      setErrorMessage(
        `Title must be at least ${REPORT_LIMITS.titleMin} characters.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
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
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not save the report. Please try again.'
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
                {pickedLocation ? 'Selected location' : 'Choose a location'}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#3b5748] tabular-nums">
                {pickedLocation
                  ? formatCoordinates(pickedLocation.lat, pickedLocation.lng)
                  : 'Tap anywhere on the map to drop pin'}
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
            <span>Use current</span>
          </button>
        </div>
      </div>

      {/* Animal type picker with playful icons */}
      <fieldset>
        <legend className="text-xs font-bold text-[#3c433b]">
          Animal type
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
                <span className="truncate">{option}</span>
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
            placeholder="Specify animal (e.g., Fox, Duck, Hedgehog)"
            className="mt-2.5 min-h-[46px] w-full rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 text-sm text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
          />
        )}
      </fieldset>

      {/* Anomaly type */}
      <fieldset>
        <legend className="text-xs font-bold text-[#3c433b]">
          What happened?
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
                {type}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Urgency */}
      <fieldset>
        <legend className="text-xs font-bold text-[#3c433b]">
          Urgency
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
                <span>{level}</span>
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
            Description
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
          placeholder="Describe the animal's condition and nearby landmarks…"
          className="mt-1.5 w-full resize-none rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 py-2.5 text-sm leading-relaxed text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
        />
      </div>

      {/* Optional Title */}
      <div>
        <label
          htmlFor="report-title"
          className="block text-xs font-bold text-[#3c433b]"
        >
          Title <span className="font-normal text-[#787467]">(optional)</span>
        </label>
        <input
          id="report-title"
          type="text"
          maxLength={REPORT_LIMITS.titleMax}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`${anomalyType} ${effectiveAnimalType.toLowerCase()}`}
          className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 text-sm text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
        />
      </div>

      {/* Optional Address */}
      <div>
        <label
          htmlFor="report-address"
          className="block text-xs font-bold text-[#3c433b]"
        >
          Address or landmark{' '}
          <span className="font-normal text-[#787467]">(optional)</span>
        </label>
        <input
          id="report-address"
          type="text"
          maxLength={REPORT_LIMITS.addressMax}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="e.g., Near Main Gate bus stop, Taiwan Blvd"
          className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 text-sm text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
        />
      </div>

      {/* Optional Photo attachment */}
      <div>
        <span className="block text-xs font-bold text-[#3c433b]">
          Photo{' '}
          <span className="font-normal text-[#787467]">
            (optional, max 800 px wide)
          </span>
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
              alt="Attached animal report preview"
              className="max-h-48 w-full object-cover"
            />
            <div className="flex items-center justify-between px-3.5 py-2">
              <span className="text-xs font-semibold text-[#5a6158]">
                JPEG ready to save
              </span>
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-[#b53728] transition-colors hover:bg-[#fbe9e4]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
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
                <span>Resizing photo…</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 text-[#e4654b]" aria-hidden="true" />
                <span>Attach one photo</span>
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
          Cancel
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
                ? 'Saving…'
                : 'Submitting…'
              : isEditing
                ? 'Save changes'
                : 'Submit report'}
          </span>
        </button>
      </div>
    </form>
  );
}

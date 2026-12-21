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
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {/* Location picker summary */}
      <div className="rounded-xl border border-[#d6e1de] bg-[#f4f8f7] p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0f5c4e]"
              aria-hidden="true"
            />
            <div>
              <div className="text-xs font-semibold text-[#14201c]">
                {pickedLocation ? 'Selected location' : 'Choose a location'}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#4a5c56] tabular-nums">
                {pickedLocation
                  ? formatCoordinates(pickedLocation.lat, pickedLocation.lng)
                  : 'Tap anywhere on the map to place pin'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onUseCurrentLocation}
            disabled={isLocating}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-[#c6d4d0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0f5c4e] transition-colors hover:bg-[#eaf2f0] disabled:opacity-70 whitespace-nowrap"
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

      {/* Animal type */}
      <div>
        <label
          htmlFor="report-animal-type"
          className="block text-xs font-semibold text-[#2d3c37]"
        >
          Animal type
        </label>
        <select
          id="report-animal-type"
          value={selectedAnimalOption}
          onChange={(e) => setSelectedAnimalOption(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#cfd8d5] bg-white px-3 text-sm text-[#14201c] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
        >
          {ANIMAL_TYPE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        {selectedAnimalOption === 'Other' && (
          <input
            type="text"
            value={customAnimalType}
            onChange={(e) => setCustomAnimalType(e.target.value)}
            maxLength={REPORT_LIMITS.animalTypeMax}
            placeholder="Specify animal (e.g., Fox, Duck, Hedgehog)"
            className="mt-2 min-h-[44px] w-full rounded-xl border border-[#cfd8d5] bg-white px-3 text-sm text-[#14201c] placeholder:text-[#7b8883] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
          />
        )}
      </div>

      {/* Anomaly type */}
      <fieldset>
        <legend className="text-xs font-semibold text-[#2d3c37]">
          Anomaly type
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
                className={`min-h-[42px] rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14201c] text-white'
                    : 'border border-[#d5ddda] bg-white text-[#2e3d38] hover:bg-[#f0f4f2]'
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
        <legend className="text-xs font-semibold text-[#2d3c37]">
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
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14201c] text-white'
                    : 'border border-[#d5ddda] bg-white text-[#2e3d38] hover:bg-[#f0f4f2]'
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: style.color,
                    boxShadow: active
                      ? '0 0 0 1.5px rgba(255,255,255,0.8)'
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
            className="text-xs font-semibold text-[#2d3c37]"
          >
            Description
          </label>
          <span
            className={`text-xs tabular-nums ${
              description.length >= REPORT_LIMITS.descriptionMax
                ? 'font-semibold text-[#a3271f]'
                : 'text-[#64736e]'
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
          className="mt-1.5 w-full resize-none rounded-xl border border-[#cfd8d5] bg-white px-3 py-2.5 text-sm leading-relaxed text-[#14201c] placeholder:text-[#7b8883] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
        />
      </div>

      {/* Optional Title */}
      <div>
        <label
          htmlFor="report-title"
          className="block text-xs font-semibold text-[#2d3c37]"
        >
          Title <span className="font-normal text-[#6a7773]">(optional)</span>
        </label>
        <input
          id="report-title"
          type="text"
          maxLength={REPORT_LIMITS.titleMax}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`${anomalyType} ${effectiveAnimalType.toLowerCase()}`}
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#cfd8d5] bg-white px-3 text-sm text-[#14201c] placeholder:text-[#7b8883] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
        />
      </div>

      {/* Optional Address */}
      <div>
        <label
          htmlFor="report-address"
          className="block text-xs font-semibold text-[#2d3c37]"
        >
          Address or landmark{' '}
          <span className="font-normal text-[#6a7773]">(optional)</span>
        </label>
        <input
          id="report-address"
          type="text"
          maxLength={REPORT_LIMITS.addressMax}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="e.g., Near Main Gate bus stop, Taiwan Blvd"
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#cfd8d5] bg-white px-3 text-sm text-[#14201c] placeholder:text-[#7b8883] focus:border-[#0f5c4e] focus:outline-none focus:ring-2 focus:ring-[#0f5c4e]/15"
        />
      </div>

      {/* Optional Photo attachment */}
      <div>
        <span className="block text-xs font-semibold text-[#2d3c37]">
          Photo <span className="font-normal text-[#6a7773]">(optional, max 800 px wide)</span>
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
          <div className="mt-1.5 overflow-hidden rounded-xl border border-[#d6dedb] bg-[#f4f6f5]">
            <img
              src={photo}
              alt="Attached animal report preview"
              className="max-h-48 w-full object-cover"
            />
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-xs text-[#53615d]">JPEG ready to save</span>
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#a3271f] transition-colors hover:bg-[#faeae8]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor="report-photo-input"
            className="mt-1.5 flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#b9c7c2] bg-[#f7f9f8] px-4 py-3 text-sm font-medium text-[#2f403a] transition-colors hover:border-[#0f5c4e] hover:bg-[#eff5f3]"
          >
            {isResizingPhoto ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin text-[#0f5c4e]"
                  aria-hidden="true"
                />
                <span>Resizing photo…</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 text-[#0f5c4e]" aria-hidden="true" />
                <span>Attach one photo</span>
              </>
            )}
          </label>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-[#e6c9c6] bg-[#fcf2f1] px-3 py-2 text-xs font-medium text-[#8f241c]"
        >
          {errorMessage}
        </p>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl border border-[#cfd8d5] bg-white px-4 py-2.5 text-sm font-semibold text-[#2d3c37] transition-colors hover:bg-[#f2f5f4] disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || isResizingPhoto}
          className="inline-flex min-h-[46px] flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#0f5c4e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0c4a3f] disabled:cursor-wait disabled:opacity-75"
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

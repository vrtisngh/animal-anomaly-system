import { GeoPoint } from '../types/report';

const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Calculates great-circle distance between two coordinates in meters. */
export function calculateDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

  return Math.round(EARTH_RADIUS_METERS * c);
}

/** Formats distance in meters (localized unit) with clear grouping for 1,000+ m. */
export function formatDistanceMeters(
  meters: number,
  language: 'en' | 'zh-TW' = 'en'
): string {
  const formatted = meters.toLocaleString(
    language === 'zh-TW' ? 'zh-TW' : 'en-US'
  );
  return language === 'zh-TW' ? `${formatted} 公尺` : `${formatted} m`;
}

/** Formats ISO timestamp as a concise relative time string. */
export function formatRelativeTime(
  isoString: string,
  language: 'en' | 'zh-TW' = 'en'
): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffMs = now - then;
  if (diffMs < 45000) {
    return language === 'zh-TW' ? '剛剛' : 'Just now';
  }
  const diffMinutes = Math.max(1, Math.round(diffMs / 60000));

  if (diffMinutes < 60) {
    return language === 'zh-TW'
      ? `${diffMinutes} 分鐘前`
      : `${diffMinutes} min ago`;
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    if (language === 'zh-TW') return `${diffHours} 小時前`;
    return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
  }
  const diffDays = Math.round(diffHours / 24);
  if (language === 'zh-TW') return `${diffDays} 天前`;
  return diffDays === 1 ? '1 day ago' : `${diffDays} days ago`;
}

/** Formats ISO timestamp as readable date and time. */
export function formatAbsoluteTime(
  isoString: string,
  language: 'en' | 'zh-TW' = 'en'
): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat(language === 'zh-TW' ? 'zh-TW' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/** Formats lat/lng pair with 4 decimal precision (~11m accuracy). */
export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

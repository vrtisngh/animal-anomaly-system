import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';
import {
  GeoPoint,
  NearbyReport,
  SEARCH_RADIUS_METERS,
  STATUS_STYLES,
} from '../types/report';
import { formatDistanceMeters } from '../utils/geo';
import { useLanguage } from '../i18n/LanguageContext';

interface ReportsMapProps {
  center: GeoPoint;
  centerLabel: string;
  reports: NearbyReport[];
  selectedReportId: string | null;
  onSelectReport: (reportId: string) => void;
  fitBoundsTrigger: number;
  focusTrigger: { reportId: string; nonce: number } | null;
  onRecenter: () => void;
  isPickingLocation?: boolean;
  pickedLocation?: GeoPoint | null;
  onPickLocation?: (point: GeoPoint) => void;
}

export function ReportsMap({
  center,
  centerLabel,
  reports,
  selectedReportId,
  onSelectReport,
  fitBoundsTrigger,
  focusTrigger,
  onRecenter,
  isPickingLocation = false,
  pickedLocation = null,
  onPickLocation,
}: ReportsMapProps) {
  const { language, t, tStatus, tAnomaly } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const centerLayerRef = useRef<L.LayerGroup | null>(null);
  const draftLayerRef = useRef<L.LayerGroup | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const onSelectRef = useRef(onSelectReport);
  const isPickingRef = useRef(isPickingLocation);
  const onPickRef = useRef(onPickLocation);

  useEffect(() => {
    onSelectRef.current = onSelectReport;
  }, [onSelectReport]);

  useEffect(() => {
    isPickingRef.current = isPickingLocation;
  }, [isPickingLocation]);

  useEffect(() => {
    onPickRef.current = onPickLocation;
  }, [onPickLocation]);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [center.lat, center.lng],
      zoom: 14,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    centerLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    draftLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (isPickingRef.current && onPickRef.current) {
        onPickRef.current({
          lat: event.latlng.lat,
          lng: event.latlng.lng,
        });
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      centerLayerRef.current = null;
      draftLayerRef.current = null;
      radiusCircleRef.current = null;
    };
    // Initial map mount only; dynamic updates handled by dedicated effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update center marker and 2 km search radius circle
  useEffect(() => {
    const map = mapRef.current;
    const centerLayer = centerLayerRef.current;
    if (!map || !centerLayer) return;

    centerLayer.clearLayers();

    const circle = L.circle([center.lat, center.lng], {
      radius: SEARCH_RADIUS_METERS,
      color: '#1c4a38',
      weight: 2,
      dashArray: '7 7',
      fillColor: '#1c4a38',
      fillOpacity: 0.07,
      interactive: false,
    }).addTo(centerLayer);

    radiusCircleRef.current = circle;

    const userIcon = L.divIcon({
      className: 'aas-marker-icon',
      html: '<div class="aas-user-pin" aria-hidden="true"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    const userMarker = L.marker([center.lat, center.lng], {
      icon: userIcon,
      zIndexOffset: 400,
    });

    const tooltipEl = document.createElement('div');
    tooltipEl.textContent = centerLabel;
    userMarker.bindTooltip(tooltipEl, {
      direction: 'top',
      offset: [0, -10],
      className: 'aas-tooltip',
    });

    userMarker.addTo(centerLayer);
  }, [center.lat, center.lng, centerLabel]);

  // Render draft location picker pin while creating or editing a report
  useEffect(() => {
    const draftLayer = draftLayerRef.current;
    if (!draftLayer) return;

    draftLayer.clearLayers();
    if (!isPickingLocation || !pickedLocation) return;

    const draftIcon = L.divIcon({
      className: 'aas-marker-icon',
      html: '<div class="aas-draft-pin" aria-hidden="true"></div>',
      iconSize: [34, 34],
      iconAnchor: [17, 34],
    });

    const draftMarker = L.marker([pickedLocation.lat, pickedLocation.lng], {
      icon: draftIcon,
      zIndexOffset: 900,
      interactive: false,
    });

    const tooltipEl = document.createElement('div');
    tooltipEl.textContent = t.mapSelectedLocationTooltip;
    draftMarker.bindTooltip(tooltipEl, {
      direction: 'top',
      offset: [0, -34],
      className: 'aas-tooltip',
    });

    draftMarker.addTo(draftLayer);
  }, [isPickingLocation, pickedLocation, t.mapSelectedLocationTooltip]);

  // Fit bounds when explicitly triggered (initial load, location search, recenter)
  useEffect(() => {
    const map = mapRef.current;
    const circle = radiusCircleRef.current;
    if (!map || !circle) return;

    map.fitBounds(circle.getBounds(), {
      padding: [28, 28],
      maxZoom: 15,
      animate: fitBoundsTrigger > 0,
    });
  }, [fitBoundsTrigger, center.lat, center.lng]);

  // Render colored status markers for visible reports
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    reports.forEach((report) => {
      const isSelected = report.id === selectedReportId;
      const statusColor = STATUS_STYLES[report.status].color;

      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = isSelected
        ? 'aas-marker-pin aas-marker-pin--selected'
        : 'aas-marker-pin';
      pin.style.backgroundColor = statusColor;
      pin.setAttribute('aria-label', `${report.title}, ${tStatus(report.status)}`);

      const icon = L.divIcon({
        className: 'aas-marker-icon',
        html: pin,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([report.lat, report.lng], {
        icon,
        zIndexOffset: isSelected ? 700 : 200,
      });

      const tooltipContent = document.createElement('div');
      const titleLine = document.createElement('div');
      titleLine.style.fontWeight = '600';
      titleLine.textContent = report.title;
      const metaLine = document.createElement('div');
      metaLine.style.opacity = '0.82';
      metaLine.style.marginTop = '2px';
      metaLine.textContent = `${tStatus(report.status)} · ${tAnomaly(report.anomalyType)} · ${formatDistanceMeters(report.distanceMeters, language)}`;
      tooltipContent.appendChild(titleLine);
      tooltipContent.appendChild(metaLine);

      marker.bindTooltip(tooltipContent, {
        direction: 'top',
        offset: [0, -16],
        className: 'aas-tooltip',
      });

      marker.on('click', () => {
        if (!isPickingRef.current) {
          onSelectRef.current(report.id);
        } else if (onPickRef.current) {
          onPickRef.current({ lat: report.lat, lng: report.lng });
        }
      });

      marker.addTo(layer);
    });
  }, [reports, selectedReportId, language, tStatus, tAnomaly]);

  // Smoothly focus map when a report is selected from the list or "Center on map"
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTrigger) return;

    const target = reports.find((r) => r.id === focusTrigger.reportId);
    if (!target) return;

    const targetZoom = Math.max(map.getZoom(), 15);
    map.setView([target.lat, target.lng], targetZoom, {
      animate: true,
      duration: 0.35,
    });
  }, [focusTrigger, reports]);

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#ebe4d5] ${
        isPickingLocation ? 'aas-map-picking' : ''
      }`}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label={t.mapAria}
      />

      {isPickingLocation && (
        <div className="pointer-events-none absolute top-3 left-3 right-16 z-[450] flex justify-start sm:right-3 sm:justify-center">
          <div className="aas-modal-enter rounded-2xl border-2 border-[#e4654b]/35 bg-[#fffdf8]/96 px-4 py-2 text-xs font-bold text-[#1c4a38] shadow-md backdrop-blur-sm">
            {t.mapPickBanner}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onRecenter}
        title={t.mapRecenterTitle}
        aria-label={t.mapRecenterTitle}
        className="absolute top-3 right-3 z-[450] flex h-11 w-11 items-center justify-center rounded-2xl border border-[#dfd2bc] bg-[#fffdf8]/96 text-[#1c4a38] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e4eee8] active:scale-[0.96]"
      >
        <LocateFixed className="h-[19px] w-[19px]" strokeWidth={2.2} />
      </button>
    </div>
  );
}

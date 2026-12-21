import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LocateFixed,
  LogIn,
  LogOut,
  Plus,
  X,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  createAnimalReport,
  deleteAnimalReport,
  seedSampleReportsIfMissing,
  submitReportRating,
  subscribeToReports,
  updateAnimalReport,
  updateReportHandling,
} from './services/reportsService';
import {
  ADMIN_EMAIL,
  AdminHandlingPayload,
  AnimalReport,
  AppTab,
  GeoPoint,
  LocationSource,
  NearbyReport,
  PROVIDENCE_UNIVERSITY_LABEL,
  PROVIDENCE_UNIVERSITY_LOCATION,
  RatingPayload,
  REPORT_STATUS_ORDER,
  ReportFormPayload,
  ReportStatus,
  SEARCH_RADIUS_METERS,
  STATUS_STYLES,
} from './types/report';
import { calculateDistanceMeters } from './utils/geo';
import { ReportsMap } from './components/ReportsMap';
import { ReportList } from './components/ReportList';
import { ReportDetailContent } from './components/ReportDetailContent';
import { ReportBottomSheet } from './components/ReportBottomSheet';
import { ReportFormPanel } from './components/ReportFormPanel';
import { SignInPromptModal } from './components/SignInPromptModal';
import { MyReportsView } from './components/MyReportsView';
import { AdminDashboardView } from './components/AdminDashboardView';

type NoticeTone = 'warning' | 'success' | 'error';

interface NoticeState {
  tone: NoticeTone;
  message: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInPromptOpen, setSignInPromptOpen] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [pendingOpenReportForm, setPendingOpenReportForm] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('nearby');
  const [allReports, setAllReports] = useState<AnimalReport[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [isSeedingSamples, setIsSeedingSamples] = useState(false);

  const [center, setCenter] = useState<GeoPoint>(PROVIDENCE_UNIVERSITY_LOCATION);
  const [locationSource, setLocationSource] = useState<LocationSource>('default');
  const [isLocating, setIsLocating] = useState(false);
  const [isLocatingForForm, setIsLocatingForForm] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const [activeStatusFilter, setActiveStatusFilter] = useState<
    ReportStatus | 'All'
  >('All');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingReport, setEditingReport] = useState<AnimalReport | null>(null);
  const [pickedLocation, setPickedLocation] = useState<GeoPoint | null>(null);

  const [fitBoundsTrigger, setFitBoundsTrigger] = useState(0);
  const [focusTrigger, setFocusTrigger] = useState<{
    reportId: string;
    nonce: number;
  } | null>(null);

  const panelSectionRef = useRef<HTMLElement | null>(null);
  const isPickingLocation = formMode !== null && activeTab === 'nearby';

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Test Firestore connectivity once on boot
  useEffect(() => {
    void testConnection();
  }, []);

  // Track Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Ensure users cannot stay on restricted tabs after auth changes
  useEffect(() => {
    if (!authReady) return;
    if (!user && activeTab !== 'nearby') {
      setActiveTab('nearby');
    } else if (activeTab === 'admin' && !isAdmin) {
      setActiveTab('nearby');
    }
  }, [authReady, user, isAdmin, activeTab]);

  // Live subscription to public Firestore reports collection
  useEffect(() => {
    setIsLoadingReports(true);
    const unsubscribe = subscribeToReports(
      (reports) => {
        setAllReports(reports);
        setIsLoadingReports(false);
      },
      (error) => {
        setIsLoadingReports(false);
        setNotice({
          tone: 'error',
          message: error.message.includes('permission')
            ? 'Unable to load reports right now due to database permissions.'
            : 'Could not load reports from the database. Please refresh and try again.',
        });
      }
    );
    return unsubscribe;
  }, []);

  const centerLabel =
    locationSource === 'device'
      ? 'Your current location'
      : PROVIDENCE_UNIVERSITY_LABEL;

  const userDisplayName = useMemo(() => {
    if (!user) return '';
    return user.displayName || user.email?.split('@')[0] || 'Signed in';
  }, [user]);

  // All reports enriched with distance from active center
  const allReportsWithDistance = useMemo<NearbyReport[]>(() => {
    return allReports.map((report) => ({
      ...report,
      distanceMeters: calculateDistanceMeters(center, {
        lat: report.lat,
        lng: report.lng,
      }),
    }));
  }, [allReports, center]);

  // Reports within 2 km of active center, sorted nearest to farthest
  const nearbyReports = useMemo<NearbyReport[]>(() => {
    return allReportsWithDistance
      .filter((report) => report.distanceMeters <= SEARCH_RADIUS_METERS)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }, [allReportsWithDistance]);

  // Current user's submitted reports (newest first, across all distances)
  const myReports = useMemo<AnimalReport[]>(() => {
    if (!user) return [];
    return allReports
      .filter((report) => report.reporterId === user.uid)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [allReports, user]);

  const statusCounts = useMemo(() => {
    const counts: Record<ReportStatus, number> = {
      New: 0,
      Assigned: 0,
      'In progress': 0,
      Resolved: 0,
    };
    nearbyReports.forEach((report) => {
      counts[report.status] += 1;
    });
    return counts;
  }, [nearbyReports]);

  const visibleReports = useMemo(() => {
    if (activeStatusFilter === 'All') {
      return nearbyReports;
    }
    return nearbyReports.filter(
      (report) => report.status === activeStatusFilter
    );
  }, [nearbyReports, activeStatusFilter]);

  const selectedReport = useMemo(() => {
    if (!selectedReportId) return null;
    if (activeTab === 'mine') {
      return (
        allReportsWithDistance.find((r) => r.id === selectedReportId) ?? null
      );
    }
    return nearbyReports.find((r) => r.id === selectedReportId) ?? null;
  }, [activeTab, allReportsWithDistance, nearbyReports, selectedReportId]);

  const canManageSelectedReport = Boolean(
    user &&
      selectedReport &&
      selectedReport.reporterId === user.uid &&
      selectedReport.status === 'New'
  );

  const isSelectedOwnerLocked = Boolean(
    user &&
      selectedReport &&
      selectedReport.reporterId === user.uid &&
      selectedReport.status !== 'New'
  );

  const canRateSelectedReport = Boolean(
    user &&
      selectedReport &&
      selectedReport.reporterId === user.uid &&
      selectedReport.status === 'Resolved'
  );

  const handleSeedSamples = useCallback(async () => {
    if (!auth.currentUser || isSeedingSamples) return;
    setIsSeedingSamples(true);
    try {
      const addedCount = await seedSampleReportsIfMissing();
      if (addedCount > 0) {
        setNotice({
          tone: 'success',
          message: `Added ${addedCount} sample ${
            addedCount === 1 ? 'report' : 'reports'
          } around Providence University, Taichung.`,
        });
      }
    } catch {
      setNotice({
        tone: 'error',
        message: 'Could not add the sample reports. Please try again.',
      });
    } finally {
      setIsSeedingSamples(false);
    }
  }, [isSeedingSamples]);

  const openCreateForm = useCallback(() => {
    setActiveTab('nearby');
    setFormMode('create');
    setEditingReport(null);
    setSelectedReportId(null);
    setMobileSheetOpen(false);
    setPickedLocation(center);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        panelSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    }
  }, [center]);

  const handleSignIn = useCallback(async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setSignInError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setSignInPromptOpen(false);

      // Ensure the 8 sample reports are persisted in Firestore after explicit sign-in
      void handleSeedSamples();

      if (pendingOpenReportForm) {
        setPendingOpenReportForm(false);
        openCreateForm();
      }
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return;
      }
      const message =
        code === 'auth/popup-blocked'
          ? 'Your browser blocked the sign-in popup. Please allow popups and try again.'
          : 'Could not sign in with Google. Please try again.';
      setSignInError(message);
      setNotice({ tone: 'error', message });
    } finally {
      setIsSigningIn(false);
    }
  }, [isSigningIn, pendingOpenReportForm, openCreateForm, handleSeedSamples]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setActiveTab('nearby');
      setFormMode(null);
      setEditingReport(null);
      setPickedLocation(null);
      setPendingOpenReportForm(false);
      setSelectedReportId(null);
      setMobileSheetOpen(false);
    } catch {
      setNotice({
        tone: 'error',
        message: 'Could not sign out right now. Please try again.',
      });
    }
  }, []);

  const handleReportButtonClick = useCallback(() => {
    if (!user) {
      setSignInError(null);
      setPendingOpenReportForm(true);
      setSignInPromptOpen(true);
      return;
    }
    openCreateForm();
  }, [user, openCreateForm]);

  const handleTabChange = useCallback((nextTab: AppTab) => {
    setActiveTab(nextTab);
    setSelectedReportId(null);
    setMobileSheetOpen(false);
    if (nextTab !== 'nearby') {
      setFormMode(null);
      setEditingReport(null);
      setPickedLocation(null);
    }
  }, []);

  const applyFallbackLocation = useCallback((reason: string) => {
    setCenter(PROVIDENCE_UNIVERSITY_LOCATION);
    setLocationSource('fallback');
    setNotice({ tone: 'warning', message: reason });
    setActiveStatusFilter('All');
    setSelectedReportId(null);
    setMobileSheetOpen(false);
    setFitBoundsTrigger((n) => n + 1);
    setIsLocating(false);
  }, []);

  const handleFindNearbyReports = useCallback(() => {
    if (isLocating) return;

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      applyFallbackLocation(
        'Location services are not available in this browser. Showing Providence University, Taichung (24.2263, 120.5786) instead.'
      );
      return;
    }

    setIsLocating(true);
    setNotice(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextPoint: GeoPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setCenter(nextPoint);
        setLocationSource('device');
        setNotice(null);
        setActiveStatusFilter('All');
        setSelectedReportId(null);
        setMobileSheetOpen(false);
        setFitBoundsTrigger((n) => n + 1);
        setIsLocating(false);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          applyFallbackLocation(
            'Location access was denied. Using Providence University, Taichung (24.2263, 120.5786) as your current location.'
          );
        } else {
          applyFallbackLocation(
            'Could not determine your current location. Using Providence University, Taichung (24.2263, 120.5786) instead.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  }, [isLocating, applyFallbackLocation]);

  const handleUseCurrentLocationForForm = useCallback(() => {
    if (isLocatingForForm) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setPickedLocation(PROVIDENCE_UNIVERSITY_LOCATION);
      setNotice({
        tone: 'warning',
        message:
          'Location services are unavailable. Using Providence University, Taichung (24.2263, 120.5786) as the pin location.',
      });
      return;
    }

    setIsLocatingForForm(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setPickedLocation(point);
        setCenter(point);
        setLocationSource('device');
        setFitBoundsTrigger((n) => n + 1);
        setIsLocatingForForm(false);
      },
      () => {
        setPickedLocation(PROVIDENCE_UNIVERSITY_LOCATION);
        setNotice({
          tone: 'warning',
          message:
            'Could not read your current location. Placed the pin at Providence University, Taichung (24.2263, 120.5786).',
        });
        setIsLocatingForForm(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  }, [isLocatingForForm]);

  const handleUseProvidenceUniversity = useCallback(() => {
    setCenter(PROVIDENCE_UNIVERSITY_LOCATION);
    setLocationSource('default');
    setNotice(null);
    setActiveStatusFilter('All');
    setSelectedReportId(null);
    setMobileSheetOpen(false);
    setFitBoundsTrigger((n) => n + 1);
  }, []);

  const handleSelectReport = useCallback(
    (reportId: string) => {
      if (formMode !== null) return;
      setSelectedReportId(reportId);
      setMobileSheetOpen(true);
      setFocusTrigger((prev) => ({
        reportId,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    },
    [formMode]
  );

  const handleEditReport = useCallback((report: NearbyReport) => {
    setActiveTab('nearby');
    setFormMode('edit');
    setEditingReport(report);
    setPickedLocation({ lat: report.lat, lng: report.lng });
    setSelectedReportId(report.id);
    setMobileSheetOpen(false);
    setFocusTrigger((prev) => ({
      reportId: report.id,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        panelSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    }
  }, []);

  const handleCancelForm = useCallback(() => {
    setFormMode(null);
    setEditingReport(null);
    setPickedLocation(null);
  }, []);

  const handleSubmitForm = useCallback(
    async (payload: ReportFormPayload) => {
      if (!user) {
        throw new Error('Please sign in first to submit a report.');
      }

      if (formMode === 'edit' && editingReport) {
        await updateAnimalReport(editingReport.id, payload);
        setFormMode(null);
        setEditingReport(null);
        setPickedLocation(null);
        setSelectedReportId(editingReport.id);
        setNotice({
          tone: 'success',
          message: 'Report updated.',
        });
        setFocusTrigger((prev) => ({
          reportId: editingReport.id,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
      } else {
        const newId = await createAnimalReport(payload, user);
        setFormMode(null);
        setEditingReport(null);
        setPickedLocation(null);
        setActiveStatusFilter('All');

        const distanceFromCenter = calculateDistanceMeters(center, {
          lat: payload.lat,
          lng: payload.lng,
        });
        if (distanceFromCenter > SEARCH_RADIUS_METERS) {
          setCenter({ lat: payload.lat, lng: payload.lng });
          setLocationSource('device');
          setFitBoundsTrigger((n) => n + 1);
        }

        setSelectedReportId(newId);
        setNotice({
          tone: 'success',
          message: 'Report submitted with status New.',
        });
        setFocusTrigger((prev) => ({
          reportId: newId,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
      }
    },
    [user, formMode, editingReport, center]
  );

  const handleDeleteReport = useCallback(async (reportId: string) => {
    await deleteAnimalReport(reportId);
    setSelectedReportId(null);
    setMobileSheetOpen(false);
    setFormMode(null);
    setEditingReport(null);
    setNotice({
      tone: 'success',
      message: 'Report deleted.',
    });
  }, []);

  const handleSubmitRating = useCallback(
    async (reportId: string, payload: RatingPayload) => {
      await submitReportRating(reportId, payload);
      setNotice({
        tone: 'success',
        message: 'Handling rating saved.',
      });
    },
    []
  );

  const handleSaveAdminHandling = useCallback(
    async (reportId: string, payload: AdminHandlingPayload) => {
      await updateReportHandling(reportId, payload);
    },
    []
  );

  const handleFocusOnMap = useCallback(
    (reportId: string) => {
      const target = allReports.find((r) => r.id === reportId);
      if (target && activeTab !== 'nearby') {
        setActiveTab('nearby');
        const dist = calculateDistanceMeters(center, {
          lat: target.lat,
          lng: target.lng,
        });
        if (dist > SEARCH_RADIUS_METERS) {
          setCenter({ lat: target.lat, lng: target.lng });
          setLocationSource('device');
        }
      }
      setSelectedReportId(reportId);
      setFocusTrigger((prev) => ({
        reportId,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    },
    [allReports, activeTab, center]
  );

  const handleRecenterMap = useCallback(() => {
    setFitBoundsTrigger((n) => n + 1);
  }, []);

  const handleStatusFilterChange = useCallback(
    (nextFilter: ReportStatus | 'All') => {
      setActiveStatusFilter(nextFilter);
      if (nextFilter !== 'All' && selectedReportId) {
        const stillVisible = nearbyReports.some(
          (r) => r.id === selectedReportId && r.status === nextFilter
        );
        if (!stillVisible) {
          setSelectedReportId(null);
          setMobileSheetOpen(false);
        }
      }
    },
    [nearbyReports, selectedReportId]
  );

  const locationSummary =
    locationSource === 'device'
      ? `${nearbyReports.length} ${
          nearbyReports.length === 1 ? 'report' : 'reports'
        } within 2 km of your location`
      : `${nearbyReports.length} ${
          nearbyReports.length === 1 ? 'report' : 'reports'
        } within 2 km of Providence University, Taichung`;

  const noticeStyles: Record<NoticeTone, string> = {
    warning: 'border-[#e3d2ae] bg-[#faf5e8] text-[#4e3d16]',
    success: 'border-[#bdd9cf] bg-[#eff7f4] text-[#174f3b]',
    error: 'border-[#e6c9c6] bg-[#fcf2f1] text-[#75201a]',
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f4f6f5] text-[#14201c]">
      {/* Compact single-row top bar with Sign in / Sign out and user name */}
      <header className="sticky top-0 z-30 border-b border-[#dde3e1] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:gap-6 sm:px-6 lg:px-8">
          <h1 className="font-display min-w-0 truncate text-[15px] font-bold tracking-tight text-[#14201c] whitespace-nowrap sm:text-xl">
            <span className="sm:hidden">AAS Reporting</span>
            <span className="hidden sm:inline">
              AAS – Animal Anomaly Reporting
            </span>
          </h1>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {!authReady ? (
              <div
                className="h-9 w-20 animate-pulse rounded-lg bg-[#edf1f0]"
                aria-hidden="true"
              />
            ) : user ? (
              <>
                <span className="max-w-[110px] truncate text-xs font-medium text-[#2d3c37] sm:max-w-[200px] sm:text-sm">
                  {userDisplayName}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#cfd8d5] bg-white px-3 py-1.5 text-xs font-semibold text-[#14201c] transition-colors hover:bg-[#f2f5f4] sm:px-3.5 sm:text-sm whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#cfd8d5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14201c] transition-colors hover:bg-[#f2f5f4] disabled:cursor-wait disabled:opacity-75 sm:px-4 sm:text-sm whitespace-nowrap"
              >
                {isSigningIn ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" aria-hidden="true" />
                ) : (
                  <LogIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                )}
                <span>{isSigningIn ? 'Signing in…' : 'Sign in'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 pt-4 pb-8 sm:gap-5 sm:px-6 sm:pt-5 lg:px-8">
        {/* Workspace tabs (shown once signed in) */}
        {user && (
          <nav
            aria-label="Workspace sections"
            className="flex items-center gap-1 border-b border-[#dde3e1]"
          >
            <button
              type="button"
              onClick={() => handleTabChange('nearby')}
              aria-current={activeTab === 'nearby' ? 'page' : undefined}
              className={`min-h-[44px] border-b-2 px-3.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'nearby'
                  ? 'border-[#0f5c4e] text-[#0f5c4e]'
                  : 'border-transparent text-[#53615d] hover:text-[#14201c]'
              }`}
            >
              Nearby reports
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('mine')}
              aria-current={activeTab === 'mine' ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center gap-1.5 border-b-2 px-3.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'mine'
                  ? 'border-[#0f5c4e] text-[#0f5c4e]'
                  : 'border-transparent text-[#53615d] hover:text-[#14201c]'
              }`}
            >
              <span>My reports</span>
              <span className="text-xs text-[#677570] tabular-nums">
                {myReports.length}
              </span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => handleTabChange('admin')}
                aria-current={activeTab === 'admin' ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center gap-1.5 border-b-2 px-3.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'border-[#0f5c4e] text-[#0f5c4e]'
                    : 'border-transparent text-[#53615d] hover:text-[#14201c]'
                }`}
              >
                <span>Admin</span>
                <span className="text-xs text-[#677570] tabular-nums">
                  {allReports.length}
                </span>
              </button>
            )}
          </nav>
        )}

        {/* Notice banner */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${noticeStyles[notice.tone]}`}
          >
            {notice.tone === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1f7a53]"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  notice.tone === 'error' ? 'text-[#a3271f]' : 'text-[#9c6a0c]'
                }`}
                aria-hidden="true"
              />
            )}
            <p className="flex-1 leading-snug">{notice.message}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
              className="-my-1 -mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* NEARBY REPORTS TAB */}
        {activeTab === 'nearby' && (
          <>
            {/* Location summary + primary citizen actions */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[#14201c]">
                  {locationSummary}
                </p>
                <p className="mt-0.5 text-xs text-[#53615d]">
                  Tap any marker or report below to view details. Sample entries are marked (sample).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center sm:gap-2.5">
                <button
                  type="button"
                  onClick={handleFindNearbyReports}
                  disabled={isLocating}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#cfd8d5] bg-white px-3 py-2 text-xs font-semibold text-[#14201c] transition-colors hover:bg-[#f2f5f4] disabled:cursor-wait disabled:opacity-80 sm:min-h-[44px] sm:px-4 sm:text-sm whitespace-nowrap"
                >
                  {isLocating ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LocateFixed className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isLocating ? 'Locating…' : 'Find nearby reports'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReportButtonClick}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#0f5c4e] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0c4a3f] active:scale-[0.99] sm:min-h-[44px] sm:px-4 sm:text-sm whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Report an animal</span>
                </button>
              </div>
            </div>

            {/* Interactive status filter / marker color legend */}
            {!isPickingLocation && (
              <div
                className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
                role="group"
                aria-label="Filter reports by status"
              >
                <button
                  type="button"
                  onClick={() => handleStatusFilterChange('All')}
                  aria-pressed={activeStatusFilter === 'All'}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    activeStatusFilter === 'All'
                      ? 'bg-[#14201c] text-white'
                      : 'border border-[#d8dfdd] bg-white text-[#2e3d38] hover:bg-[#edf1f0]'
                  }`}
                >
                  <span>All</span>
                  <span
                    className={`tabular-nums ${
                      activeStatusFilter === 'All'
                        ? 'text-white/75'
                        : 'text-[#677570]'
                    }`}
                  >
                    {nearbyReports.length}
                  </span>
                </button>

                {REPORT_STATUS_ORDER.map((status) => {
                  const style = STATUS_STYLES[status];
                  const isActive = activeStatusFilter === status;
                  const count = statusCounts[status];

                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleStatusFilterChange(status)}
                      aria-pressed={isActive}
                      className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#14201c] text-white'
                          : 'border border-[#d8dfdd] bg-white text-[#2e3d38] hover:bg-[#edf1f0]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: style.color,
                          boxShadow: isActive
                            ? '0 0 0 1.5px rgba(255,255,255,0.8)'
                            : 'none',
                        }}
                        aria-hidden="true"
                      />
                      <span>{status}</span>
                      <span
                        className={`tabular-nums ${
                          isActive ? 'text-white/75' : 'text-[#677570]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main responsive layout: stacked on mobile, side-by-side on desktop */}
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_410px] lg:items-stretch lg:gap-5 xl:grid-cols-[minmax(0,1fr)_440px]">
              {/* Map panel */}
              <section
                aria-label="Nearby reports map"
                className={`${
                  isPickingLocation
                    ? 'h-[290px] sm:h-[380px]'
                    : 'h-[340px] sm:h-[430px]'
                } overflow-hidden rounded-2xl border border-[#d9e0de] bg-[#e9eeec] shadow-xs lg:h-[calc(100dvh-270px)] lg:min-h-[540px] lg:max-h-[780px]`}
              >
                <ReportsMap
                  center={center}
                  centerLabel={centerLabel}
                  reports={visibleReports}
                  selectedReportId={selectedReportId}
                  onSelectReport={handleSelectReport}
                  fitBoundsTrigger={fitBoundsTrigger}
                  focusTrigger={focusTrigger}
                  onRecenter={handleRecenterMap}
                  isPickingLocation={isPickingLocation}
                  pickedLocation={pickedLocation}
                  onPickLocation={setPickedLocation}
                />
              </section>

              {/* Right/Bottom panel: Report form, desktop detail inspector, or sorted list */}
              <section
                ref={panelSectionRef}
                aria-label={
                  formMode
                    ? formMode === 'edit'
                      ? 'Edit report'
                      : 'Report an animal'
                    : selectedReport
                      ? 'Selected report details'
                      : 'Nearby reports list'
                }
                className="flex flex-col overflow-hidden rounded-2xl border border-[#d9e0de] bg-white shadow-xs lg:h-[calc(100dvh-270px)] lg:min-h-[540px] lg:max-h-[780px]"
              >
                {formMode ? (
                  <div className="flex h-full flex-col">
                    <div className="flex shrink-0 items-center justify-between border-b border-[#e6ebe9] px-4 py-3 sm:px-5">
                      <h2 className="font-display text-base font-bold tracking-tight text-[#14201c]">
                        {formMode === 'edit'
                          ? 'Edit report'
                          : 'Report an animal'}
                      </h2>
                      <button
                        type="button"
                        onClick={handleCancelForm}
                        aria-label="Close report form"
                        className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-lg text-[#53615d] transition-colors hover:bg-[#f0f4f2] hover:text-[#14201c]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                      <ReportFormPanel
                        mode={formMode}
                        initialReport={editingReport}
                        pickedLocation={pickedLocation}
                        onUseCurrentLocation={handleUseCurrentLocationForForm}
                        isLocating={isLocatingForForm}
                        onSubmit={handleSubmitForm}
                        onCancel={handleCancelForm}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Desktop inline detail view */}
                    {selectedReport && (
                      <div className="hidden h-full flex-col lg:flex">
                        <div className="flex shrink-0 items-center justify-between border-b border-[#e6ebe9] px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => setSelectedReportId(null)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[#2d3c37] transition-colors hover:bg-[#f0f4f2] hover:text-[#14201c]"
                          >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            <span>Back to list</span>
                          </button>
                          <span className="text-xs font-medium text-[#64736e]">
                            Report details
                          </span>
                        </div>

                        <div className="flex-1 overflow-y-auto px-5 py-5">
                          <ReportDetailContent
                            report={selectedReport}
                            canManage={canManageSelectedReport}
                            isOwnerLocked={isSelectedOwnerLocked}
                            canRate={canRateSelectedReport}
                            onFocusOnMap={() =>
                              handleFocusOnMap(selectedReport.id)
                            }
                            onEdit={() => handleEditReport(selectedReport)}
                            onDelete={() =>
                              handleDeleteReport(selectedReport.id)
                            }
                            onSubmitRating={(payload) =>
                              handleSubmitRating(selectedReport.id, payload)
                            }
                          />
                        </div>
                      </div>
                    )}

                    {/* Nearby list */}
                    <div
                      className={`flex h-full flex-col ${
                        selectedReport ? 'lg:hidden' : ''
                      }`}
                    >
                      <div className="flex shrink-0 items-center justify-between border-b border-[#e6ebe9] px-4 py-3 sm:px-5">
                        <h2 className="font-display text-base font-bold tracking-tight text-[#14201c]">
                          Nearby reports
                        </h2>
                        <span className="text-xs font-medium text-[#5e6c67]">
                          Nearest to farthest
                        </span>
                      </div>

                      <div className="flex-1 overflow-y-auto">
                        <ReportList
                          reports={visibleReports}
                          totalReportsInDatabase={allReports.length}
                          totalWithinRadius={nearbyReports.length}
                          isLoading={isLoadingReports}
                          isSignedIn={Boolean(user)}
                          isSeedingSamples={isSeedingSamples}
                          selectedReportId={selectedReportId}
                          activeStatusFilter={activeStatusFilter}
                          onSelectReport={handleSelectReport}
                          onResetFilter={() => handleStatusFilterChange('All')}
                          onUseProvidenceUniversity={
                            handleUseProvidenceUniversity
                          }
                          onSeedSamples={handleSeedSamples}
                          onSignIn={handleSignIn}
                        />
                      </div>
                    </div>
                  </>
                )}
              </section>
            </div>
          </>
        )}

        {/* MY REPORTS TAB */}
        {activeTab === 'mine' && user && (
          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-5">
            <MyReportsView
              reports={myReports}
              selectedReportId={selectedReportId}
              onSelectReport={handleSelectReport}
              onCreateReport={openCreateForm}
            />

            <section
              aria-label="Selected report details"
              className="hidden overflow-hidden rounded-2xl border border-[#d9e0de] bg-white shadow-xs lg:block"
            >
              {selectedReport ? (
                <div className="p-5">
                  <ReportDetailContent
                    report={selectedReport}
                    canManage={canManageSelectedReport}
                    isOwnerLocked={isSelectedOwnerLocked}
                    canRate={canRateSelectedReport}
                    showDistance={false}
                    onFocusOnMap={() => handleFocusOnMap(selectedReport.id)}
                    onEdit={() => handleEditReport(selectedReport)}
                    onDelete={() => handleDeleteReport(selectedReport.id)}
                    onSubmitRating={(payload) =>
                      handleSubmitRating(selectedReport.id, payload)
                    }
                  />
                </div>
              ) : (
                <div className="px-6 py-12 text-center text-sm text-[#53615d]">
                  Select a report to view details, edit while New, navigate, or rate handling once Resolved.
                </div>
              )}
            </section>
          </div>
        )}

        {/* ADMIN TAB */}
        {activeTab === 'admin' && isAdmin && (
          <AdminDashboardView
            reports={allReports}
            onSaveHandling={handleSaveAdminHandling}
          />
        )}
      </main>

      {/* Mobile slide-up bottom sheet for report details (Nearby and My reports tabs) */}
      <ReportBottomSheet
        report={
          mobileSheetOpen && !formMode && activeTab !== 'admin'
            ? selectedReport
            : null
        }
        canManage={canManageSelectedReport}
        isOwnerLocked={isSelectedOwnerLocked}
        canRate={canRateSelectedReport}
        showDistance={activeTab === 'nearby'}
        onClose={() => setMobileSheetOpen(false)}
        onFocusOnMap={handleFocusOnMap}
        onEdit={handleEditReport}
        onDelete={handleDeleteReport}
        onSubmitRating={handleSubmitRating}
      />

      {/* Sign-in prompt when guests tap "Report an animal" */}
      <SignInPromptModal
        isOpen={signInPromptOpen}
        isSigningIn={isSigningIn}
        errorMessage={signInError}
        onSignIn={handleSignIn}
        onClose={() => {
          setSignInPromptOpen(false);
          setPendingOpenReportForm(false);
        }}
      />
    </div>
  );
}

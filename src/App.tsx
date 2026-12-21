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
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Compass,
  Loader2,
  LocateFixed,
  LogIn,
  LogOut,
  PawPrint,
  Plus,
  PlusCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  confirmReportSeen,
  createAnimalReport,
  deleteAnimalReport,
  hasUserConfirmedReport,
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
import { DashboardView } from './components/DashboardView';
import { AnimalIcon } from './components/AnimalIcon';
import { useLanguage } from './i18n/LanguageContext';

const HERO_ILLUSTRATION_URL =
  '/src/assets/images/wildlife_rescue_hero_1797864769902.jpg';

type NoticeTone = 'warning' | 'success' | 'error';

interface NoticeState {
  tone: NoticeTone;
  message: string;
}

export default function App() {
  const { language, setLanguage, t, tStatus } = useLanguage();
  const tRef = useRef(t);
  tRef.current = t;
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInPromptOpen, setSignInPromptOpen] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [pendingOpenReportForm, setPendingOpenReportForm] = useState(false);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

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
  const [confirmedReportIds, setConfirmedReportIds] = useState<
    Record<string, boolean>
  >({});
  const [checkingConfirmationId, setCheckingConfirmationId] = useState<
    string | null
  >(null);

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
      setConfirmedReportIds({});
    });
    return unsubscribe;
  }, []);

  // Check once per signed-in user + selected report whether they already clicked "I saw this too"
  useEffect(() => {
    if (!user || !selectedReportId) return;
    if (selectedReportId in confirmedReportIds) return;

    let cancelled = false;
    setCheckingConfirmationId(selectedReportId);
    void hasUserConfirmedReport(selectedReportId, user.uid)
      .then((confirmed) => {
        if (!cancelled) {
          setConfirmedReportIds((prev) => ({
            ...prev,
            [selectedReportId]: confirmed,
          }));
        }
      })
      .catch(() => {
        // Leave unchecked so button remains usable; Firestore rules enforce once-per-user.
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingConfirmationId((current) =>
            current === selectedReportId ? null : current
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, selectedReportId, confirmedReportIds]);

  // Ensure users cannot stay on restricted tabs after auth changes
  useEffect(() => {
    if (!authReady) return;
    if (!user && activeTab !== 'nearby' && activeTab !== 'dashboard') {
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
            ? tRef.current.noticePermissionsErr
            : tRef.current.noticeLoadDbErr,
        });
      }
    );
    return unsubscribe;
  }, []);

  const centerLabel =
    locationSource === 'device'
      ? t.locationCurrentLabel
      : t.locationDefaultLabel;

  const userDisplayName = useMemo(() => {
    if (!user) return '';
    return user.displayName || user.email?.split('@')[0] || t.signedInFallback;
  }, [user, t.signedInFallback]);

  const allReportsWithDistance = useMemo<NearbyReport[]>(() => {
    return allReports.map((report) => ({
      ...report,
      distanceMeters: calculateDistanceMeters(center, {
        lat: report.lat,
        lng: report.lng,
      }),
    }));
  }, [allReports, center]);

  const nearbyReports = useMemo<NearbyReport[]>(() => {
    return allReportsWithDistance
      .filter((report) => report.distanceMeters <= SEARCH_RADIUS_METERS)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }, [allReportsWithDistance]);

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
          message: t.noticeAddedSamples(addedCount),
        });
      }
    } catch {
      setNotice({
        tone: 'error',
        message: t.noticeLoadSamplesErr,
      });
    } finally {
      setIsSeedingSamples(false);
    }
  }, [isSeedingSamples, t]);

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
          ? t.noticePopupBlocked
          : t.noticeSignInErr;
      setSignInError(message);
      setNotice({ tone: 'error', message });
    } finally {
      setIsSigningIn(false);
    }
  }, [isSigningIn, pendingOpenReportForm, openCreateForm, handleSeedSamples, t]);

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
        message: t.noticeSignOutErr,
      });
    }
  }, [t]);

  const handleReportButtonClick = useCallback(() => {
    if (!user) {
      setSignInError(null);
      setPendingOpenReportForm(true);
      setSignInPromptOpen(true);
      return;
    }
    openCreateForm();
  }, [user, openCreateForm]);

  const handleTabChange = useCallback(
    (nextTab: AppTab) => {
      if (nextTab === 'mine' && !user) {
        setSignInError(null);
        setPendingOpenReportForm(false);
        setSignInPromptOpen(true);
        return;
      }
      setActiveTab(nextTab);
      setSelectedReportId(null);
      setMobileSheetOpen(false);
      if (nextTab !== 'nearby') {
        setFormMode(null);
        setEditingReport(null);
        setPickedLocation(null);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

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
      applyFallbackLocation(t.noticeGeoUnavailable);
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
          applyFallbackLocation(t.noticeGeoDenied);
        } else {
          applyFallbackLocation(t.noticeGeoFailed);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  }, [isLocating, applyFallbackLocation, t]);

  const handleUseCurrentLocationForForm = useCallback(() => {
    if (isLocatingForForm) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setPickedLocation(PROVIDENCE_UNIVERSITY_LOCATION);
      setNotice({
        tone: 'warning',
        message: t.noticeGeoFormUnavailable,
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
          message: t.noticeGeoFormFailed,
        });
        setIsLocatingForForm(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  }, [isLocatingForForm, t]);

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
        throw new Error(t.formErrSignInRequired);
      }

      if (formMode === 'edit' && editingReport) {
        await updateAnimalReport(editingReport.id, payload);
        setFormMode(null);
        setEditingReport(null);
        setPickedLocation(null);
        setSelectedReportId(editingReport.id);
        setNotice({
          tone: 'success',
          message: t.noticeReportUpdated,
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
          message: t.noticeReportSubmitted,
        });
        setFocusTrigger((prev) => ({
          reportId: newId,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
      }
    },
    [user, formMode, editingReport, center, t]
  );

  const handleDeleteReport = useCallback(async (reportId: string) => {
    await deleteAnimalReport(reportId);
    setSelectedReportId(null);
    setMobileSheetOpen(false);
    setFormMode(null);
    setEditingReport(null);
    setNotice({
      tone: 'success',
      message: t.noticeReportDeleted,
    });
  }, [t]);

  const handleSubmitRating = useCallback(
    async (reportId: string, payload: RatingPayload) => {
      await submitReportRating(reportId, payload);
      setNotice({
        tone: 'success',
        message: t.noticeRatingSaved,
      });
    },
    [t]
  );

  const handleConfirmSeen = useCallback(
    async (reportId: string) => {
      if (!user) {
        throw new Error(t.signInToConfirmErr);
      }
      await confirmReportSeen(reportId, user.uid);
      setConfirmedReportIds((prev) => ({
        ...prev,
        [reportId]: true,
      }));
      setNotice({
        tone: 'success',
        message: t.confirmSeenSuccessNotice,
      });
    },
    [user, t]
  );

  const handleSaveAdminHandling = useCallback(
    async (
      reportId: string,
      payload: AdminHandlingPayload,
      previousStatus: ReportStatus
    ) => {
      await updateReportHandling(reportId, payload, previousStatus);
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

  const locationSummary = t.summaryWithinRadius(
    nearbyReports.length,
    locationSource === 'device'
  );

  const noticeStyles: Record<NoticeTone, string> = {
    warning: 'border-[#e8d29e] bg-[#fbf2dc] text-[#594418]',
    success: 'border-[#c0dacb] bg-[#e6f1ea] text-[#1c4a38]',
    error: 'border-[#ecc4bc] bg-[#fbe9e4] text-[#8f291c]',
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#faf5ec] text-[#1f241f]">
      {/* Warm sticky top bar */}
      <header className="sticky top-0 z-30 border-b border-[#e6dac4] bg-[#faf5ec]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleTabChange('nearby')}
            className="flex min-w-0 shrink items-center gap-2 text-left whitespace-nowrap sm:gap-2.5 lg:shrink-0"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#1c4a38] text-[#faf5ec] shadow-xs">
              <PawPrint className="h-4.5 w-4.5 text-[#f4a48f]" aria-hidden="true" />
            </span>
            <span className="font-display truncate text-sm font-semibold tracking-tight text-[#1c4a38] sm:text-xl">
              <span className="sm:hidden">{t.brandShort}</span>
              <span className="hidden sm:inline">{t.brandFull}</span>
            </span>
          </button>

          {/* Desktop navigation tabs */}
          <nav
            aria-label={t.primaryNavAria}
            className="hidden items-center gap-1 rounded-2xl bg-[#f1e9da] p-1 md:flex"
          >
            <button
              type="button"
              onClick={() => handleTabChange('nearby')}
              aria-current={activeTab === 'nearby' ? 'page' : undefined}
              className={`min-h-[38px] rounded-xl px-4 text-sm font-bold transition-all duration-200 whitespace-nowrap ${
                activeTab === 'nearby'
                  ? 'bg-[#fffdf8] text-[#1c4a38] shadow-xs'
                  : 'text-[#5b6258] hover:text-[#1c4a38]'
              }`}
            >
              {t.navNearby}
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('dashboard')}
              aria-current={activeTab === 'dashboard' ? 'page' : undefined}
              className={`min-h-[38px] rounded-xl px-4 text-sm font-bold transition-all duration-200 whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'bg-[#fffdf8] text-[#1c4a38] shadow-xs'
                  : 'text-[#5b6258] hover:text-[#1c4a38]'
              }`}
            >
              {t.navDashboard}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => handleTabChange('mine')}
                aria-current={activeTab === 'mine' ? 'page' : undefined}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-all duration-200 whitespace-nowrap ${
                  activeTab === 'mine'
                    ? 'bg-[#fffdf8] text-[#1c4a38] shadow-xs'
                    : 'text-[#5b6258] hover:text-[#1c4a38]'
                }`}
              >
                <span>{t.navMyReports}</span>
                <span className="text-xs text-[#7b786a] tabular-nums">
                  {myReports.length}
                </span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => handleTabChange('admin')}
                aria-current={activeTab === 'admin' ? 'page' : undefined}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-all duration-200 whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'bg-[#fffdf8] text-[#1c4a38] shadow-xs'
                    : 'text-[#5b6258] hover:text-[#1c4a38]'
                }`}
              >
                <span>{t.navAdmin}</span>
                <span className="text-xs text-[#7b786a] tabular-nums">
                  {allReports.length}
                </span>
              </button>
            )}
          </nav>

          {/* Right language switch + auth zone */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <div
              role="group"
              aria-label={t.languageSwitchAria}
              className="inline-flex shrink-0 items-center rounded-xl border border-[#dfd2bc] bg-[#f1e9da] p-0.5"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`min-h-[30px] rounded-[9px] px-2 text-[11px] font-extrabold transition-all duration-150 whitespace-nowrap sm:min-h-[32px] sm:px-2.5 sm:text-xs ${
                  language === 'en'
                    ? 'bg-[#1c4a38] text-[#faf5ec] shadow-xs'
                    : 'text-[#535c52] hover:text-[#1c4a38]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('zh-TW')}
                aria-pressed={language === 'zh-TW'}
                className={`min-h-[30px] rounded-[9px] px-2 text-[11px] font-extrabold transition-all duration-150 whitespace-nowrap sm:min-h-[32px] sm:px-2.5 sm:text-xs ${
                  language === 'zh-TW'
                    ? 'bg-[#1c4a38] text-[#faf5ec] shadow-xs'
                    : 'text-[#535c52] hover:text-[#1c4a38]'
                }`}
              >
                繁中
              </button>
            </div>

            {!authReady ? (
              <div
                className="h-9 w-16 animate-pulse rounded-xl bg-[#ede3d2] sm:w-20"
                aria-hidden="true"
              />
            ) : user ? (
              <>
                <span className="hidden max-w-[140px] truncate text-sm font-bold text-[#313a32] xl:inline">
                  {userDisplayName}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-2.5 py-1.5 text-xs font-bold text-[#1c4a38] transition-all duration-150 hover:bg-[#e4eee8] sm:min-h-[40px] sm:px-3.5 sm:text-sm whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span>{t.signOut}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#1c4a38]/25 bg-[#fffdf8] px-2.5 py-1.5 text-xs font-bold text-[#1c4a38] transition-all duration-150 hover:bg-[#e4eee8] disabled:cursor-wait disabled:opacity-75 sm:min-h-[40px] sm:px-4 sm:text-sm whitespace-nowrap"
              >
                {isSigningIn ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" aria-hidden="true" />
                ) : (
                  <LogIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                )}
                <span>{isSigningIn ? t.signingIn : t.signIn}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 pt-4 pb-28 sm:gap-6 sm:px-6 sm:pt-6 md:pb-12 lg:px-8">
        {/* Notice banner */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className={`aas-panel-enter flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${noticeStyles[notice.tone]}`}
          >
            {notice.tone === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1c593f]"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  notice.tone === 'error' ? 'text-[#b53728]' : 'text-[#96580c]'
                }`}
                aria-hidden="true"
              />
            )}
            <p className="flex-1 leading-snug">{notice.message}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label={t.dismissNotice}
              className="-my-1 -mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* NEARBY REPORTS TAB */}
        {activeTab === 'nearby' && (
          <>
            {/* Playful Wildlife Rescue Hero Section */}
            {!isPickingLocation && (
              <section
                aria-label={t.heroAria}
                className="aas-panel-enter aas-hero-shadow relative overflow-hidden rounded-[28px] bg-[#1c4a38] text-[#faf5ec]"
              >
                <div className="grid items-stretch lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                  <div className="flex flex-col justify-center gap-4 px-6 py-7 sm:px-9 sm:py-10 lg:px-11">
                    <div>
                      <h1 className="font-display text-3xl font-semibold leading-[1.12] tracking-tight text-[#faf5ec] [text-wrap:balance] sm:text-4xl lg:text-[42px]">
                        {t.heroTitle}
                      </h1>
                      <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#dbe7df] sm:text-base">
                        {t.heroSubtitle}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                      <button
                        type="button"
                        onClick={handleReportButtonClick}
                        className="aas-coral-shadow inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#e4654b] px-7 py-3 text-base font-extrabold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#cf5238] active:scale-[0.98] whitespace-nowrap"
                      >
                        <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                        <span>{t.heroReportCta}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleFindNearbyReports}
                        disabled={isLocating}
                        className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#faf5ec]/30 bg-[#faf5ec]/10 px-5 py-3 text-sm font-bold text-[#faf5ec] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#faf5ec]/20 active:scale-[0.98] disabled:cursor-wait disabled:opacity-80 whitespace-nowrap"
                      >
                        {isLocating ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <LocateFixed className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>
                          {isLocating ? t.heroLocating : t.heroFindNearby}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Generated wildlife rescue artwork */}
                  <div className="relative hidden overflow-hidden bg-[#173d2e] lg:block">
                    {!heroImageFailed ? (
                      <img
                        src={HERO_ILLUSTRATION_URL}
                        alt={t.heroImageAlt}
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImageFailed(true)}
                        className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center gap-3 p-8">
                        <AnimalIcon animalType="Dog" size="lg" />
                        <AnimalIcon animalType="Cat" size="lg" />
                        <AnimalIcon animalType="Bird" size="lg" />
                        <AnimalIcon animalType="Turtle" size="lg" />
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Area summary + interactive status filter controls */}
            {!isPickingLocation && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-bold text-[#1f241f]">
                  {locationSummary}
                  <span className="ml-2 text-xs font-medium text-[#6a685b]">
                    {t.sampleSuffixHint}
                  </span>
                </p>

                <div
                  className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
                  role="group"
                  aria-label={t.filterByStatusAria}
                >
                  <button
                    type="button"
                    onClick={() => handleStatusFilterChange('All')}
                    aria-pressed={activeStatusFilter === 'All'}
                    className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-1.5 text-[13px] font-bold transition-all duration-150 whitespace-nowrap ${
                      activeStatusFilter === 'All'
                        ? 'bg-[#1c4a38] text-[#faf5ec]'
                        : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f2eadc]'
                    }`}
                  >
                    <span>{t.filterAll}</span>
                    <span
                      className={`tabular-nums ${
                        activeStatusFilter === 'All'
                          ? 'text-[#faf5ec]/75'
                          : 'text-[#787467]'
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
                        className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-1.5 text-[13px] font-bold transition-all duration-150 whitespace-nowrap ${
                          isActive
                            ? 'bg-[#1c4a38] text-[#faf5ec]'
                            : 'border border-[#e2d5be] bg-[#fffdf8] text-[#3f463d] hover:bg-[#f2eadc]'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: style.color,
                            boxShadow: isActive
                              ? '0 0 0 1.5px rgba(250,245,236,0.9)'
                              : 'none',
                          }}
                          aria-hidden="true"
                        />
                        <span>{tStatus(status)}</span>
                        <span
                          className={`tabular-nums ${
                            isActive ? 'text-[#faf5ec]/75' : 'text-[#787467]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main map + rounded card list/details/form split */}
            <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_450px]">
              <section
                aria-label={t.mapSectionAria}
                className={`${
                  isPickingLocation
                    ? 'h-[300px] sm:h-[400px]'
                    : 'h-[350px] sm:h-[440px]'
                } aas-card-shadow overflow-hidden rounded-3xl border border-[#e6dac4] bg-[#ebe4d5] lg:h-[calc(100dvh-210px)] lg:min-h-[540px] lg:max-h-[760px]`}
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

              <section
                ref={panelSectionRef}
                aria-label={
                  formMode
                    ? formMode === 'edit'
                      ? t.panelEditReport
                      : t.panelCreateReport
                    : selectedReport
                      ? t.panelSelectedDetails
                      : t.panelNearbyList
                }
                className="aas-card-shadow flex flex-col overflow-hidden rounded-3xl border border-[#e6dac4] bg-[#fffdf8] lg:h-[calc(100dvh-210px)] lg:min-h-[540px] lg:max-h-[760px]"
              >
                {formMode ? (
                  <div className="flex h-full flex-col">
                    <div className="flex shrink-0 items-center justify-between border-b border-[#efe6d6] px-5 py-3.5">
                      <h2 className="font-display text-lg font-semibold text-[#1f241f]">
                        {formMode === 'edit'
                          ? t.panelEditReport
                          : t.panelCreateReport}
                      </h2>
                      <button
                        type="button"
                        onClick={handleCancelForm}
                        aria-label={t.closeReportForm}
                        className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-xl text-[#5a6158] transition-colors hover:bg-[#f2eadc] hover:text-[#1c4a38]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-5 py-4">
                      <ReportFormPanel
                        mode={formMode}
                        initialReport={editingReport}
                        existingReports={allReports}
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
                        <div className="flex shrink-0 items-center justify-between border-b border-[#efe6d6] px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedReportId(null)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 text-sm font-bold text-[#1c4a38] transition-colors hover:bg-[#e4eee8]"
                          >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            <span>{t.backToList}</span>
                          </button>
                          <span className="text-xs font-semibold text-[#6a685b]">
                            {t.reportDetailsLabel}
                          </span>
                        </div>

                        <div className="flex-1 overflow-y-auto px-5 py-5">
                          <ReportDetailContent
                            report={selectedReport}
                            canManage={canManageSelectedReport}
                            isOwnerLocked={isSelectedOwnerLocked}
                            canRate={canRateSelectedReport}
                            currentUser={user}
                            hasConfirmedSeen={Boolean(
                              confirmedReportIds[selectedReport.id]
                            )}
                            isCheckingConfirmation={
                              checkingConfirmationId === selectedReport.id
                            }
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
                            onConfirmSeen={() =>
                              handleConfirmSeen(selectedReport.id)
                            }
                            onRequestSignIn={() => void handleSignIn()}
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
                      <div className="flex shrink-0 items-center justify-between border-b border-[#efe6d6] px-5 py-4">
                        <h2 className="font-display text-lg font-semibold text-[#1f241f]">
                          {t.nearbyListTitle}
                        </h2>
                        <span className="text-xs font-semibold text-[#6a685b]">
                          {t.nearestToFarthest}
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
          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_430px] lg:items-start">
            <MyReportsView
              reports={myReports}
              selectedReportId={selectedReportId}
              onSelectReport={handleSelectReport}
              onCreateReport={openCreateForm}
            />

            <section
              aria-label={t.panelSelectedDetails}
              className="aas-card-shadow hidden overflow-hidden rounded-3xl border border-[#e6dac4] bg-[#fffdf8] lg:block"
            >
              {selectedReport ? (
                <div className="p-5">
                  <ReportDetailContent
                    report={selectedReport}
                    canManage={canManageSelectedReport}
                    isOwnerLocked={isSelectedOwnerLocked}
                    canRate={canRateSelectedReport}
                    currentUser={user}
                    hasConfirmedSeen={Boolean(
                      confirmedReportIds[selectedReport.id]
                    )}
                    isCheckingConfirmation={
                      checkingConfirmationId === selectedReport.id
                    }
                    showDistance={false}
                    onFocusOnMap={() => handleFocusOnMap(selectedReport.id)}
                    onEdit={() => handleEditReport(selectedReport)}
                    onDelete={() => handleDeleteReport(selectedReport.id)}
                    onSubmitRating={(payload) =>
                      handleSubmitRating(selectedReport.id, payload)
                    }
                    onConfirmSeen={() => handleConfirmSeen(selectedReport.id)}
                    onRequestSignIn={() => void handleSignIn()}
                  />
                </div>
              ) : (
                <div className="px-6 py-12 text-center text-sm font-medium text-[#5a6158]">
                  {t.selectReportHint}
                </div>
              )}
            </section>
          </div>
        )}

        {/* DASHBOARD TAB (visible to everyone) */}
        {activeTab === 'dashboard' && (
          <DashboardView
            reports={allReports}
            isLoading={isLoadingReports}
            onReportClick={handleReportButtonClick}
            onViewNearby={() => handleTabChange('nearby')}
          />
        )}

        {/* ADMIN TAB */}
        {activeTab === 'admin' && isAdmin && (
          <AdminDashboardView
            reports={allReports}
            onSaveHandling={handleSaveAdminHandling}
          />
        )}
      </main>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label={t.mobileNavAria}
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#e6dac4] bg-[#fffdf8]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div
          className={`grid h-16 items-center ${
            isAdmin ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleTabChange('nearby')}
            aria-current={activeTab === 'nearby' && !formMode ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'nearby' && !formMode
                ? 'text-[#1c4a38]'
                : 'text-[#6e746c] hover:text-[#1c4a38]'
            }`}
          >
            <Compass className="h-[22px] w-[22px]" strokeWidth={2.2} aria-hidden="true" />
            <span className="text-[10.5px] font-bold tracking-tight">
              {t.navNearby}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('dashboard')}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'dashboard'
                ? 'text-[#1c4a38]'
                : 'text-[#6e746c] hover:text-[#1c4a38]'
            }`}
          >
            <BarChart3 className="h-[22px] w-[22px]" strokeWidth={2.2} aria-hidden="true" />
            <span className="text-[10.5px] font-bold tracking-tight">
              {t.navDashboard}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReportButtonClick}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[#e4654b] transition-transform active:scale-95"
          >
            <PlusCircle className="h-[24px] w-[24px]" strokeWidth={2.3} aria-hidden="true" />
            <span className="text-[10.5px] font-extrabold tracking-tight">
              {t.navReportShort}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('mine')}
            aria-current={activeTab === 'mine' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'mine'
                ? 'text-[#1c4a38]'
                : 'text-[#6e746c] hover:text-[#1c4a38]'
            }`}
          >
            <ClipboardList
              className="h-[22px] w-[22px]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span className="text-[10.5px] font-bold tracking-tight">
              {t.navMyReports}
            </span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleTabChange('admin')}
              aria-current={activeTab === 'admin' ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
                activeTab === 'admin'
                  ? 'text-[#1c4a38]'
                  : 'text-[#6e746c] hover:text-[#1c4a38]'
              }`}
            >
              <ShieldCheck
                className="h-[22px] w-[22px]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span className="text-[10.5px] font-bold tracking-tight">
                {t.navAdmin}
              </span>
            </button>
          )}
        </div>
      </nav>

      {/* Mobile slide-up bottom sheet */}
      <ReportBottomSheet
        report={
          mobileSheetOpen &&
          !formMode &&
          activeTab !== 'admin' &&
          activeTab !== 'dashboard'
            ? selectedReport
            : null
        }
        canManage={canManageSelectedReport}
        isOwnerLocked={isSelectedOwnerLocked}
        canRate={canRateSelectedReport}
        currentUser={user}
        hasConfirmedSeen={Boolean(
          selectedReport && confirmedReportIds[selectedReport.id]
        )}
        isCheckingConfirmation={Boolean(
          selectedReport && checkingConfirmationId === selectedReport.id
        )}
        showDistance={activeTab === 'nearby'}
        onClose={() => setMobileSheetOpen(false)}
        onFocusOnMap={handleFocusOnMap}
        onEdit={handleEditReport}
        onDelete={handleDeleteReport}
        onSubmitRating={handleSubmitRating}
        onConfirmSeen={handleConfirmSeen}
        onRequestSignIn={() => void handleSignIn()}
      />

      {/* Sign-in prompt */}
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

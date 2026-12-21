import {
  AnomalyType,
  ReportStatus,
  RescueTeam,
  UrgencyLevel,
} from '../types/report';

export type Language = 'en' | 'zh-TW';

export interface Translations {
  // Brand & Header
  brandShort: string;
  brandFull: string;
  navNearby: string;
  navDashboard: string;
  navMyReports: string;
  navAdmin: string;
  navReportShort: string;
  primaryNavAria: string;
  mobileNavAria: string;
  signIn: string;
  signingIn: string;
  signOut: string;
  signedInFallback: string;
  languageSwitchAria: string;

  // Hero
  heroAria: string;
  heroTitle: string;
  heroSubtitle: string;
  heroReportCta: string;
  heroFindNearby: string;
  heroLocating: string;
  heroImageAlt: string;

  // Area summary & filters
  locationCurrentLabel: string;
  locationDefaultLabel: string;
  sampleSuffixHint: string;
  filterAll: string;
  filterByStatusAria: string;
  nearbyListTitle: string;
  nearestToFarthest: string;
  reportDetailsLabel: string;
  backToList: string;
  dismissNotice: string;
  mapSectionAria: string;
  panelEditReport: string;
  panelCreateReport: string;
  panelSelectedDetails: string;
  panelNearbyList: string;
  closeReportForm: string;
  selectReportHint: string;
  summaryWithinRadius: (count: number, isCurrent: boolean) => string;

  // Map
  mapAria: string;
  mapSelectedLocationTooltip: string;
  mapPickBanner: string;
  mapRecenterTitle: string;

  // Report List
  loadingNearby: string;
  noReportsDbTitle: string;
  noReportsDbSignedIn: string;
  noReportsDbSignedOut: string;
  loadingSamples: string;
  loadSamplesBtn: string;
  signInWithGoogle: string;
  noReportsRadiusTitle: string;
  noReportsFilteredTitle: (statusLabel: string) => string;
  noReportsFilteredDesc: string;
  noReportsRadiusDesc: string;
  showAllStatuses: string;
  viewProvidenceArea: string;

  // Report Details
  awaySuffix: string;
  animalTypeLabel: string;
  anomalyTypeLabel: string;
  urgencyLabel: string;
  statusLabel: string;
  distanceFromYou: string;
  assignedTeamLabel: string;
  unassigned: string;
  descriptionLabel: string;
  rescueHandlingUpdate: string;
  addressLabel: string;
  reportedTimeLabel: string;
  reportedByLabel: string;
  navigate: string;
  showOnMap: string;
  edit: string;
  delete: string;
  confirmDeleteTitle: string;
  cancel: string;
  deleting: string;
  confirmDeleteBtn: string;
  ownerLockedHint: string;
  closeReportDetailsAria: string;

  // Status Timeline
  timelineAria: string;
  timelineTitle: string;
  timelineCurrentStage: string;
  timelinePreviously: (time: string) => string;
  timelineNotRecorded: string;
  timelinePending: string;

  // Rating
  rateTitleUpdate: string;
  rateTitleNew: string;
  rateSubtitle: string;
  rateGroupAria: string;
  rateStarAria: (stars: number) => string;
  feedbackLabel: string;
  optionalLabel: string;
  feedbackPlaceholder: string;
  saving: string;
  updateRatingBtn: string;
  submitRatingBtn: string;
  ratingUpdatedMsg: string;
  ratingSavedMsg: string;
  ratingChooseStarsErr: string;
  ratingSaveErr: string;
  reporterRatingTitle: string;
  ratedAria: (stars: number) => string;

  // I saw this too
  confirming: string;
  youSawThisToo: string;
  iSawThisToo: string;
  confirmSeenErr: string;
  noExtraSightings: string;
  peopleSawThisToo: (count: number) => string;
  signInToConfirm: string;
  confirmSeenSuccessNotice: string;
  signInToConfirmErr: string;

  // Comments
  commentsAria: string;
  commentsTitle: string;
  loadingComments: string;
  commentsLoadErr: string;
  noCommentsYet: string;
  deleteCommentQuestion: string;
  confirmBtn: string;
  deleteCommentErr: string;
  addCommentLabel: string;
  commentPlaceholder: string;
  commentEmptyErr: string;
  commentMaxErr: (max: number) => string;
  commentPostErr: string;
  posting: string;
  postCommentBtn: string;
  signInToComment: string;

  // Report Form
  selectedLocationLabel: string;
  chooseLocationLabel: string;
  tapMapHint: string;
  useCurrentLocation: string;
  whatHappenedLabel: string;
  customAnimalPlaceholder: string;
  descriptionPlaceholder: string;
  titleLabel: string;
  addressOrLandmarkLabel: string;
  addressPlaceholder: string;
  photoLabel: string;
  photoHint: string;
  photoReady: string;
  removePhoto: string;
  resizingPhoto: string;
  attachOnePhoto: string;
  submitting: string;
  saveChanges: string;
  submitReport: string;
  formErrNoLocation: string;
  formErrDescriptionMin: (min: number) => string;
  formErrDescriptionMax: (max: number) => string;
  formErrAnimalType: string;
  formErrTitleMin: (min: number) => string;
  formErrPhotoProcess: string;
  formErrSaveReport: string;
  formErrDeleteReport: string;
  formErrSignInRequired: string;

  // Duplicate warning modal
  dupTitle: string;
  dupSingleDesc: (animalLabel: string) => string;
  dupMultiDesc: (count: number, animalLabel: string) => string;
  submitAnyway: string;

  // My Reports
  myReportsEmptyTitle: string;
  myReportsEmptyDesc: string;
  myReportsAria: string;
  myReportsTitle: string;
  myReportsCount: (count: number) => string;
  newestFirst: string;
  resolvedTapToRate: string;
  ratedBadge: (rating: number) => string;

  // Admin Dashboard
  adminMetricsAria: string;
  adminTotalReports: string;
  adminAvgRating: string;
  adminNoRatings: string;
  adminFilterStatusAria: string;
  adminFilterUrgencyAria: string;
  adminUrgencyLabel: string;
  adminUrgencySuffix: (levelLabel: string) => string;
  adminAllReportsTitle: string;
  adminRowHint: string;
  adminNoMatches: string;
  adminAnimalShort: string;
  adminReporterShort: string;
  adminAddressShort: string;
  adminReportedShort: string;
  adminReporterRatingLabel: string;
  adminRescueTeamLabel: string;
  adminHandlingNoteLabel: string;
  adminHandlingNotePlaceholder: string;
  adminSaveUpdate: string;
  adminChangesSaved: string;
  adminSaveErr: string;

  // Public Dashboard
  dashTitle: string;
  dashSubtitle: string;
  dashExploreMap: string;
  dashTotalsAria: string;
  dashTotalReports: string;
  dashAnimalTypesReported: (count: number) => string;
  dashOpenReports: string;
  dashOpenBreakdown: (n: number, a: number, ip: number) => string;
  dashResolvedReports: string;
  dashEmptyTitle: string;
  dashEmptyDesc: string;
  dashByStatusAria: string;
  dashByStatusTitle: string;
  dashByStatusHint: string;
  dashDonutResolvedPct: (pct: string) => string;
  dashDonutOfReports: (pct: string) => string;
  dashNoDataYet: string;
  dashByUrgencyAria: string;
  dashByUrgencyTitle: string;
  dashByUrgencyHint: string;
  dashOpenResolvedPair: (open: number, resolved: number) => string;
  dashByAnimalAria: string;
  dashByAnimalTitle: string;
  dashByAnimalHint: string;

  // Sign-In Modal
  signInDialogCloseAria: string;
  signInPromptTitle: string;
  signInPromptDesc: string;
  keepBrowsing: string;

  // Notices & Auth Errors
  noticeAddedSamples: (count: number) => string;
  noticeLoadSamplesErr: string;
  noticePopupBlocked: string;
  noticeSignInErr: string;
  noticeSignOutErr: string;
  noticePermissionsErr: string;
  noticeLoadDbErr: string;
  noticeGeoUnavailable: string;
  noticeGeoDenied: string;
  noticeGeoFailed: string;
  noticeGeoFormUnavailable: string;
  noticeGeoFormFailed: string;
  noticeReportUpdated: string;
  noticeReportSubmitted: string;
  noticeReportDeleted: string;
  noticeRatingSaved: string;

  // Error Boundary
  errBoundaryTitle: string;
  errBoundaryDesc: string;
  errBoundaryReload: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandShort: 'AAS Rescue',
    brandFull: 'AAS – Animal Anomaly Reporting',
    navNearby: 'Nearby',
    navDashboard: 'Dashboard',
    navMyReports: 'My reports',
    navAdmin: 'Admin',
    navReportShort: 'Report',
    primaryNavAria: 'Primary navigation',
    mobileNavAria: 'Mobile navigation',
    signIn: 'Sign in',
    signingIn: 'Signing in…',
    signOut: 'Sign out',
    signedInFallback: 'Signed in',
    languageSwitchAria: 'Switch language',

    heroAria: 'Welcome hero',
    heroTitle: 'Help animals in trouble near you',
    heroSubtitle:
      'Spotted an injured, sick, trapped, or abandoned animal? Drop a pin on the map so neighbors and rescue teams can act quickly.',
    heroReportCta: 'Report an animal',
    heroFindNearby: 'Find nearby reports',
    heroLocating: 'Locating…',
    heroImageAlt:
      'Playful illustration of a dog, cat, bird, and turtle gathered in a sunlit green park',

    locationCurrentLabel: 'Your current location',
    locationDefaultLabel: 'Providence University, Taichung',
    sampleSuffixHint: '· Sample entries end with (sample)',
    filterAll: 'All',
    filterByStatusAria: 'Filter reports by status',
    nearbyListTitle: 'Nearby reports',
    nearestToFarthest: 'Nearest to farthest',
    reportDetailsLabel: 'Report details',
    backToList: 'Back to list',
    dismissNotice: 'Dismiss notice',
    mapSectionAria: 'Nearby reports map',
    panelEditReport: 'Edit report',
    panelCreateReport: 'Report an animal',
    panelSelectedDetails: 'Selected report details',
    panelNearbyList: 'Nearby reports list',
    closeReportForm: 'Close report form',
    selectReportHint:
      'Select a report to view details, edit while New, navigate, or rate handling once Resolved.',
    summaryWithinRadius: (count, isCurrent) =>
      isCurrent
        ? `${count} ${count === 1 ? 'report' : 'reports'} within 2 km of your location`
        : `${count} ${count === 1 ? 'report' : 'reports'} within 2 km of Providence University, Taichung`,

    mapAria: 'Interactive map of nearby animal anomaly reports',
    mapSelectedLocationTooltip: 'Selected report location',
    mapPickBanner: 'Tap anywhere on the map to drop the coral pin',
    mapRecenterTitle: 'Fit 2 km search area',

    loadingNearby: 'Loading nearby reports…',
    noReportsDbTitle: 'No reports in the database yet',
    noReportsDbSignedIn:
      'Load the 8 sample reports around Providence University, Taichung or submit your own report.',
    noReportsDbSignedOut:
      'Sign in with Google to load the 8 sample reports around Providence University, Taichung or submit a new report.',
    loadingSamples: 'Loading samples…',
    loadSamplesBtn: 'Load 8 sample reports',
    signInWithGoogle: 'Sign in with Google',
    noReportsRadiusTitle: 'No reports within 2 km',
    noReportsFilteredTitle: (statusLabel) =>
      `No ${statusLabel.toLowerCase()} reports within 2 km`,
    noReportsFilteredDesc:
      'Try switching the status filter back to All to inspect other nearby reports.',
    noReportsRadiusDesc:
      'Switch back to Providence University in Taichung to view reports in that area.',
    showAllStatuses: 'Show all statuses',
    viewProvidenceArea: 'View Providence University area',

    awaySuffix: 'away',
    animalTypeLabel: 'Animal type',
    anomalyTypeLabel: 'Anomaly type',
    urgencyLabel: 'Urgency',
    statusLabel: 'Status',
    distanceFromYou: 'Distance from you',
    assignedTeamLabel: 'Assigned team',
    unassigned: 'Unassigned',
    descriptionLabel: 'Description',
    rescueHandlingUpdate: 'Rescue handling update',
    addressLabel: 'Address',
    reportedTimeLabel: 'Reported time',
    reportedByLabel: 'Reported by',
    navigate: 'Navigate',
    showOnMap: 'Show on map',
    edit: 'Edit',
    delete: 'Delete',
    confirmDeleteTitle: 'Delete this report permanently?',
    cancel: 'Cancel',
    deleting: 'Deleting…',
    confirmDeleteBtn: 'Confirm delete',
    ownerLockedHint:
      'Editing and deleting are only available while status is New.',
    closeReportDetailsAria: 'Close report details',

    timelineAria: 'Status timeline',
    timelineTitle: 'Status timeline',
    timelineCurrentStage: 'Current stage',
    timelinePreviously: (time) => `Previously ${time}`,
    timelineNotRecorded: 'Time not recorded',
    timelinePending: 'Pending',

    rateTitleUpdate: 'Update your rating',
    rateTitleNew: 'Rate the handling',
    rateSubtitle: 'Share how this resolved rescue was handled (1–5 stars).',
    rateGroupAria: 'Rate handling from 1 to 5 stars',
    rateStarAria: (stars) => `Rate ${stars} ${stars === 1 ? 'star' : 'stars'}`,
    feedbackLabel: 'Feedback',
    optionalLabel: '(optional)',
    feedbackPlaceholder: 'Share a quick note about the response…',
    saving: 'Saving…',
    updateRatingBtn: 'Update rating',
    submitRatingBtn: 'Submit rating',
    ratingUpdatedMsg: 'Rating updated.',
    ratingSavedMsg: 'Thank you for your rating.',
    ratingChooseStarsErr: 'Please choose 1 to 5 stars.',
    ratingSaveErr: 'Could not save your rating. Please try again.',
    reporterRatingTitle: 'Reporter rating',
    ratedAria: (stars) => `Rated ${stars} out of 5 stars`,

    confirming: 'Confirming…',
    youSawThisToo: 'You saw this too',
    iSawThisToo: 'I saw this too',
    confirmSeenErr: 'Could not save your confirmation. Please try again.',
    noExtraSightings: 'No extra sightings confirmed yet',
    peopleSawThisToo: (count) =>
      `${count} ${count === 1 ? 'person' : 'people'} saw this too`,
    signInToConfirm: 'Sign in to confirm',
    confirmSeenSuccessNotice: 'Thanks for confirming you saw this animal too.',
    signInToConfirmErr: 'Please sign in first to confirm this sighting.',

    commentsAria: 'Comments',
    commentsTitle: 'Comments',
    loadingComments: 'Loading comments…',
    commentsLoadErr: 'Could not load comments right now.',
    noCommentsYet:
      'No comments yet. Share an update if you have news about this animal.',
    deleteCommentQuestion: 'Delete this comment?',
    confirmBtn: 'Confirm',
    deleteCommentErr: 'Could not delete this comment.',
    addCommentLabel: 'Add a comment',
    commentPlaceholder: 'Share a quick sighting update or helpful tip…',
    commentEmptyErr: 'Please write a comment before posting.',
    commentMaxErr: (max) => `Comments must be ${max} characters or fewer.`,
    commentPostErr: 'Could not post your comment. Please try again.',
    posting: 'Posting…',
    postCommentBtn: 'Post comment',
    signInToComment: 'Sign in to join the conversation and post a comment.',

    selectedLocationLabel: 'Selected location',
    chooseLocationLabel: 'Choose a location',
    tapMapHint: 'Tap anywhere on the map to drop pin',
    useCurrentLocation: 'Use current',
    whatHappenedLabel: 'What happened?',
    customAnimalPlaceholder: 'Specify animal (e.g., Fox, Duck, Hedgehog)',
    descriptionPlaceholder:
      "Describe the animal's condition and nearby landmarks…",
    titleLabel: 'Title',
    addressOrLandmarkLabel: 'Address or landmark',
    addressPlaceholder: 'e.g., Near Main Gate bus stop, Taiwan Blvd',
    photoLabel: 'Photo',
    photoHint: '(optional, max 800 px wide)',
    photoReady: 'JPEG ready to save',
    removePhoto: 'Remove',
    resizingPhoto: 'Resizing photo…',
    attachOnePhoto: 'Attach one photo',
    submitting: 'Submitting…',
    saveChanges: 'Save changes',
    submitReport: 'Submit report',
    formErrNoLocation:
      'Tap the map to choose the location, or use your current location.',
    formErrDescriptionMin: (min) =>
      `Please write a brief description (at least ${min} characters).`,
    formErrDescriptionMax: (max) =>
      `Description must be ${max} characters or fewer.`,
    formErrAnimalType: 'Please choose or enter an animal type.',
    formErrTitleMin: (min) => `Title must be at least ${min} characters.`,
    formErrPhotoProcess: 'Could not process the selected photo.',
    formErrSaveReport: 'Could not save the report. Please try again.',
    formErrDeleteReport: 'Could not delete this report.',
    formErrSignInRequired: 'Please sign in first to submit a report.',

    dupTitle: 'Possible duplicate nearby',
    dupSingleDesc: (animalLabel) =>
      `An unresolved ${animalLabel} report already exists within 100 m:`,
    dupMultiDesc: (count, animalLabel) =>
      `${count} unresolved ${animalLabel} reports already exist within 100 m:`,
    submitAnyway: 'Submit anyway',

    myReportsEmptyTitle: "You haven't submitted any reports yet",
    myReportsEmptyDesc:
      'Reports you submit while signed in appear here with their live status, team updates, and rating option once resolved.',
    myReportsAria: 'My submitted reports',
    myReportsTitle: 'My reports',
    myReportsCount: (count) =>
      `${count} submitted ${count === 1 ? 'report' : 'reports'}`,
    newestFirst: 'Newest first',
    resolvedTapToRate: 'Resolved — tap to rate handling',
    ratedBadge: (rating) => `Rated ${rating}/5`,

    adminMetricsAria: 'Report summary metrics',
    adminTotalReports: 'Total reports',
    adminAvgRating: 'Avg resolved rating',
    adminNoRatings: 'No ratings yet',
    adminFilterStatusAria: 'Filter all reports by status',
    adminFilterUrgencyAria: 'Filter all reports by urgency',
    adminUrgencyLabel: 'Urgency',
    adminUrgencySuffix: (levelLabel) => `${levelLabel} urgency`,
    adminAllReportsTitle: 'All reports',
    adminRowHint: 'Tap any report to assign, update, or add a note',
    adminNoMatches:
      'No reports match the selected status and urgency filters.',
    adminAnimalShort: 'Animal:',
    adminReporterShort: 'Reporter:',
    adminAddressShort: 'Address:',
    adminReportedShort: 'Reported:',
    adminReporterRatingLabel: 'Reporter rating:',
    adminRescueTeamLabel: 'Rescue team',
    adminHandlingNoteLabel: 'Handling note',
    adminHandlingNotePlaceholder:
      'Dispatch details, clinic handoff, or resolution notes…',
    adminSaveUpdate: 'Save update',
    adminChangesSaved: 'Changes saved.',
    adminSaveErr: 'Could not save handling updates.',

    dashTitle: 'Community rescue dashboard',
    dashSubtitle:
      'Live overview of all public animal reports and rescue progress.',
    dashExploreMap: 'Explore map',
    dashTotalsAria: 'Report totals',
    dashTotalReports: 'Total reports',
    dashAnimalTypesReported: (count) =>
      `${count} ${count === 1 ? 'animal type' : 'animal types'} reported`,
    dashOpenReports: 'Open reports',
    dashOpenBreakdown: (n, a, ip) =>
      `${n} New · ${a} Assigned · ${ip} In progress`,
    dashResolvedReports: 'Resolved reports',
    dashEmptyTitle: 'No reports to chart yet',
    dashEmptyDesc:
      'Once animal sighting reports are submitted, status, animal type, and urgency charts will appear here automatically.',
    dashByStatusAria: 'Reports by status chart',
    dashByStatusTitle: 'Reports by status',
    dashByStatusHint: 'Hover or focus a segment to inspect each stage.',
    dashDonutResolvedPct: (pct) => `${pct} resolved`,
    dashDonutOfReports: (pct) => `${pct} of reports`,
    dashNoDataYet: 'No data yet',
    dashByUrgencyAria: 'Reports by urgency chart',
    dashByUrgencyTitle: 'Reports by urgency',
    dashByUrgencyHint:
      'Breakdown across Low, Medium, and High priority sightings.',
    dashOpenResolvedPair: (open, resolved) =>
      `${open} open · ${resolved} resolved`,
    dashByAnimalAria: 'Reports by animal type chart',
    dashByAnimalTitle: 'Reports by animal type',
    dashByAnimalHint: 'Sorted from most frequently reported to least.',

    signInDialogCloseAria: 'Close sign-in dialog',
    signInPromptTitle: 'Sign in to help',
    signInPromptDesc:
      'Anyone can explore nearby wildlife reports. Sign in with your Google account to submit a report, track your submissions, or rate rescue handling.',
    keepBrowsing: 'Keep browsing',

    noticeAddedSamples: (count) =>
      `Added ${count} sample ${count === 1 ? 'report' : 'reports'} around Providence University, Taichung.`,
    noticeLoadSamplesErr:
      'Could not add the sample reports. Please try again.',
    noticePopupBlocked:
      'Your browser blocked the sign-in popup. Please allow popups and try again.',
    noticeSignInErr: 'Could not sign in with Google. Please try again.',
    noticeSignOutErr: 'Could not sign out right now. Please try again.',
    noticePermissionsErr:
      'Unable to load reports right now due to database permissions.',
    noticeLoadDbErr:
      'Could not load reports from the database. Please refresh and try again.',
    noticeGeoUnavailable:
      'Location services are not available in this browser. Showing Providence University, Taichung (24.2263, 120.5786) instead.',
    noticeGeoDenied:
      'Location access was denied. Using Providence University, Taichung (24.2263, 120.5786) as your current location.',
    noticeGeoFailed:
      'Could not determine your current location. Using Providence University, Taichung (24.2263, 120.5786) instead.',
    noticeGeoFormUnavailable:
      'Location services are unavailable. Using Providence University, Taichung (24.2263, 120.5786) as the pin location.',
    noticeGeoFormFailed:
      'Could not read your current location. Placed the pin at Providence University, Taichung (24.2263, 120.5786).',
    noticeReportUpdated: 'Report updated.',
    noticeReportSubmitted: 'Report submitted with status New.',
    noticeReportDeleted: 'Report deleted.',
    noticeRatingSaved: 'Handling rating saved.',

    errBoundaryTitle: 'Something went wrong',
    errBoundaryDesc:
      'The app ran into an unexpected issue loading reports. Reload the page to try again.',
    errBoundaryReload: 'Reload app',
  },

  'zh-TW': {
    brandShort: 'AAS 救援',
    brandFull: 'AAS 動物異常通報系統',
    navNearby: '附近通報',
    navDashboard: '儀表板',
    navMyReports: '我的通報',
    navAdmin: '管理後台',
    navReportShort: '通報',
    primaryNavAria: '主要導覽列',
    mobileNavAria: '行動版導覽列',
    signIn: '登入',
    signingIn: '登入中…',
    signOut: '登出',
    signedInFallback: '已登入',
    languageSwitchAria: '切換語言',

    heroAria: '歡迎橫幅',
    heroTitle: '即時協助您身邊遇難的動物',
    heroSubtitle:
      '發現受傷、生病、受困或被棄養的動物嗎？在地圖上標記位置，讓鄰近民眾與救援隊能迅速前往協助。',
    heroReportCta: '通報動物',
    heroFindNearby: '尋找附近通報',
    heroLocating: '定位中…',
    heroImageAlt: '狗、貓、鳥與烏龜齊聚在陽光綠意公園的溫暖插圖',

    locationCurrentLabel: '您目前的位置',
    locationDefaultLabel: '台中靜宜大學',
    sampleSuffixHint: '· 範例資料標題結尾標示 (sample)',
    filterAll: '全部',
    filterByStatusAria: '依狀態篩選通報',
    nearbyListTitle: '附近通報',
    nearestToFarthest: '由近至遠排序',
    reportDetailsLabel: '通報詳情',
    backToList: '返回列表',
    dismissNotice: '關閉通知',
    mapSectionAria: '附近通報地圖',
    panelEditReport: '編輯通報',
    panelCreateReport: '通報動物',
    panelSelectedDetails: '已選取的通報詳情',
    panelNearbyList: '附近通報列表',
    closeReportForm: '關閉通報表單',
    selectReportHint:
      '點選任一筆通報即可查看詳情、在「新通報」階段編輯、開啟導航，或於結案後評分處理情形。',
    summaryWithinRadius: (count, isCurrent) =>
      isCurrent
        ? `您目前位置 2 公里內共有 ${count} 筆通報`
        : `台中靜宜大學 2 公里內共有 ${count} 筆通報`,

    mapAria: '附近動物異常通報互動地圖',
    mapSelectedLocationTooltip: '已選取的通報位置',
    mapPickBanner: '點擊地圖任一處以放置珊瑚色標記',
    mapRecenterTitle: '縮放至 2 公里搜尋範圍',

    loadingNearby: '載入附近通報中…',
    noReportsDbTitle: '資料庫目前尚無通報',
    noReportsDbSignedIn:
      '載入台中靜宜大學周邊的 8 筆範例通報，或立即新增一筆通報。',
    noReportsDbSignedOut:
      '使用 Google 帳號登入，即可載入靜宜大學周邊的 8 筆範例通報或新增通報。',
    loadingSamples: '載入範例中…',
    loadSamplesBtn: '載入 8 筆範例通報',
    signInWithGoogle: '使用 Google 登入',
    noReportsRadiusTitle: '2 公里內目前沒有通報',
    noReportsFilteredTitle: (statusLabel) =>
      `2 公里內沒有「${statusLabel}」的通報`,
    noReportsFilteredDesc: '請將狀態篩選切回「全部」，以查看其他附近通報。',
    noReportsRadiusDesc: '請切回台中靜宜大學以查看該區域的通報。',
    showAllStatuses: '顯示所有狀態',
    viewProvidenceArea: '查看靜宜大學周邊',

    awaySuffix: '外',
    animalTypeLabel: '動物種類',
    anomalyTypeLabel: '異常類型',
    urgencyLabel: '緊急程度',
    statusLabel: '處理狀態',
    distanceFromYou: '距離您',
    assignedTeamLabel: '指派團隊',
    unassigned: '未指派',
    descriptionLabel: '詳細說明',
    rescueHandlingUpdate: '救援處理更新',
    addressLabel: '地址 / 地標',
    reportedTimeLabel: '通報時間',
    reportedByLabel: '通報人',
    navigate: '步行導航',
    showOnMap: '在地圖顯示',
    edit: '編輯',
    delete: '刪除',
    confirmDeleteTitle: '確定要永久刪除此筆通報嗎？',
    cancel: '取消',
    deleting: '刪除中…',
    confirmDeleteBtn: '確認刪除',
    ownerLockedHint: '僅在狀態為「新通報」時才能編輯或刪除。',
    closeReportDetailsAria: '關閉通報詳情',

    timelineAria: '處理進度時間軸',
    timelineTitle: '處理進度時間軸',
    timelineCurrentStage: '目前階段',
    timelinePreviously: (time) => `先前時間：${time}`,
    timelineNotRecorded: '未記錄時間',
    timelinePending: '等待中',

    rateTitleUpdate: '更新您的評分',
    rateTitleNew: '評價救援處理',
    rateSubtitle: '歡迎分享這次已結案救援的處理體驗（1–5 顆星）。',
    rateGroupAria: '為處理情形評分 1 至 5 顆星',
    rateStarAria: (stars) => `評為 ${stars} 顆星`,
    feedbackLabel: '意見回饋',
    optionalLabel: '（選填）',
    feedbackPlaceholder: '簡短分享救援團隊的回應情形…',
    saving: '儲存中…',
    updateRatingBtn: '更新評分',
    submitRatingBtn: '送出評分',
    ratingUpdatedMsg: '評分已更新。',
    ratingSavedMsg: '感謝您的評分。',
    ratingChooseStarsErr: '請選擇 1 至 5 顆星。',
    ratingSaveErr: '無法儲存您的評分，請再試一次。',
    reporterRatingTitle: '通報人評分',
    ratedAria: (stars) => `評分 ${stars} 顆星（滿分 5 顆星）`,

    confirming: '確認中…',
    youSawThisToo: '您也目擊了此通報',
    iSawThisToo: '我也看到了',
    confirmSeenErr: '無法儲存確認紀錄，請再試一次。',
    noExtraSightings: '目前尚無其他目擊確認',
    peopleSawThisToo: (count) => `另有 ${count} 人表示也看到了`,
    signInToConfirm: '登入即可確認',
    confirmSeenSuccessNotice: '感謝您確認也目擊了這隻動物。',
    signInToConfirmErr: '請先登入以確認目擊。',

    commentsAria: '留言討論',
    commentsTitle: '留言',
    loadingComments: '載入留言中…',
    commentsLoadErr: '目前無法載入留言。',
    noCommentsYet: '目前還沒有留言，歡迎補充這隻動物的最新動態。',
    deleteCommentQuestion: '確定要刪除此留言嗎？',
    confirmBtn: '確認',
    deleteCommentErr: '無法刪除此留言。',
    addCommentLabel: '新增留言',
    commentPlaceholder: '分享最新的目擊情況或有用資訊…',
    commentEmptyErr: '請先輸入留言內容再送出。',
    commentMaxErr: (max) => `留言內容不可超過 ${max} 字。`,
    commentPostErr: '無法發佈留言，請再試一次。',
    posting: '發佈中…',
    postCommentBtn: '發佈留言',
    signInToComment: '登入即可加入討論並發表留言。',

    selectedLocationLabel: '已選取位置',
    chooseLocationLabel: '選擇地點',
    tapMapHint: '請點擊地圖任一處以放置標記',
    useCurrentLocation: '使用目前位置',
    whatHappenedLabel: '發生什麼狀況？',
    customAnimalPlaceholder: '請輸入動物種類（例如：狐狸、鴨子、刺蝟）',
    descriptionPlaceholder: '請描述動物的狀況與附近地標…',
    titleLabel: '標題',
    addressOrLandmarkLabel: '地址或地標',
    addressPlaceholder: '例如：台灣大道靜宜大學大門公車站附近',
    photoLabel: '照片',
    photoHint: '（選填，自動縮至最寬 800 px）',
    photoReady: 'JPEG 已就緒可儲存',
    removePhoto: '移除',
    resizingPhoto: '調整照片大小中…',
    attachOnePhoto: '附加一張照片',
    submitting: '送出中…',
    saveChanges: '儲存變更',
    submitReport: '送出通報',
    formErrNoLocation: '請點擊地圖選擇地點，或點擊「使用目前位置」。',
    formErrDescriptionMin: (min) => `請填寫簡短說明（至少 ${min} 個字）。`,
    formErrDescriptionMax: (max) => `說明不可超過 ${max} 個字。`,
    formErrAnimalType: '請選擇或輸入動物種類。',
    formErrTitleMin: (min) => `標題至少需要 ${min} 個字。`,
    formErrPhotoProcess: '無法處理選取的照片。',
    formErrSaveReport: '無法儲存通報，請再試一次。',
    formErrDeleteReport: '無法刪除此筆通報。',
    formErrSignInRequired: '請先登入後再送出通報。',

    dupTitle: '附近可能已有重複通報',
    dupSingleDesc: (animalLabel) =>
      `此位置 100 公尺內已有一筆尚未結案的「${animalLabel}」通報：`,
    dupMultiDesc: (count, animalLabel) =>
      `此位置 100 公尺內已有 ${count} 筆尚未結案的「${animalLabel}」通報：`,
    submitAnyway: '仍要送出',

    myReportsEmptyTitle: '您尚未送出任何通報',
    myReportsEmptyDesc:
      '登入後送出的通報會顯示於此，方便您追蹤處理進度、團隊備註，並在結案後評分。',
    myReportsAria: '我送出的通報',
    myReportsTitle: '我的通報',
    myReportsCount: (count) => `共 ${count} 筆已送出通報`,
    newestFirst: '由新至舊',
    resolvedTapToRate: '已結案 — 點此評分處理情形',
    ratedBadge: (rating) => `已評分 ${rating}/5`,

    adminMetricsAria: '通報統計摘要',
    adminTotalReports: '總通報數',
    adminAvgRating: '結案平均評分',
    adminNoRatings: '尚無評分',
    adminFilterStatusAria: '依狀態篩選所有通報',
    adminFilterUrgencyAria: '依緊急程度篩選所有通報',
    adminUrgencyLabel: '緊急程度',
    adminUrgencySuffix: (levelLabel) => `緊急程度：${levelLabel}`,
    adminAllReportsTitle: '所有通報',
    adminRowHint: '點選任一筆通報以指派團隊、更新狀態或填寫備註',
    adminNoMatches: '沒有符合目前狀態與緊急程度篩選的通報。',
    adminAnimalShort: '動物：',
    adminReporterShort: '通報人：',
    adminAddressShort: '地址：',
    adminReportedShort: '通報時間：',
    adminReporterRatingLabel: '通報人評分：',
    adminRescueTeamLabel: '救援團隊',
    adminHandlingNoteLabel: '處理備註',
    adminHandlingNotePlaceholder: '派隊資訊、轉送診所紀錄或結案說明…',
    adminSaveUpdate: '儲存更新',
    adminChangesSaved: '變更已儲存。',
    adminSaveErr: '無法儲存處理更新。',

    dashTitle: '社群救援儀表板',
    dashSubtitle: '即時掌握所有公開動物通報與救援處理進度。',
    dashExploreMap: '瀏覽地圖',
    dashTotalsAria: '通報總覽',
    dashTotalReports: '總通報數',
    dashAnimalTypesReported: (count) => `共涵蓋 ${count} 種動物`,
    dashOpenReports: '處理中／未結案',
    dashOpenBreakdown: (n, a, ip) =>
      `${n} 新通報 · ${a} 已指派 · ${ip} 處理中`,
    dashResolvedReports: '已結案',
    dashEmptyTitle: '目前尚無可統計的通報',
    dashEmptyDesc:
      '一旦有動物異常通報送出，系統便會自動於此顯示狀態、動物種類與緊急程度圖表。',
    dashByStatusAria: '依處理狀態統計圖表',
    dashByStatusTitle: '各狀態通報數',
    dashByStatusHint: '滑鼠移上或選取區段可查看各階段詳情。',
    dashDonutResolvedPct: (pct) => `已結案 ${pct}`,
    dashDonutOfReports: (pct) => `佔總數 ${pct}`,
    dashNoDataYet: '尚無資料',
    dashByUrgencyAria: '依緊急程度統計圖表',
    dashByUrgencyTitle: '各緊急程度通報數',
    dashByUrgencyHint: '低、中、高優先順序案件分布。',
    dashOpenResolvedPair: (open, resolved) =>
      `未結案 ${open} · 已結案 ${resolved}`,
    dashByAnimalAria: '依動物種類統計圖表',
    dashByAnimalTitle: '各動物種類通報數',
    dashByAnimalHint: '依通報次數由高至低排序。',

    signInDialogCloseAria: '關閉登入視窗',
    signInPromptTitle: '登入以一起協助救援',
    signInPromptDesc:
      '任何人都能瀏覽附近的動物通報。使用 Google 帳號登入後，即可送出新通報、追蹤進度、留言或在結案後評分處理情形。',
    keepBrowsing: '繼續瀏覽',

    noticeAddedSamples: (count) =>
      `已在台中靜宜大學周邊新增 ${count} 筆範例通報。`,
    noticeLoadSamplesErr: '無法新增範例通報，請再試一次。',
    noticePopupBlocked:
      '您的瀏覽器封鎖了登入視窗，請允許彈出視窗後再試一次。',
    noticeSignInErr: '無法使用 Google 登入，請再試一次。',
    noticeSignOutErr: '目前無法登出，請再試一次。',
    noticePermissionsErr: '因資料庫權限限制，目前無法載入通報。',
    noticeLoadDbErr: '無法從資料庫載入通報，請重新整理後再試一次。',
    noticeGeoUnavailable:
      '此瀏覽器不支援定位功能，已改顯示台中靜宜大學 (24.2263, 120.5786)。',
    noticeGeoDenied:
      '位置存取權限遭拒，已使用台中靜宜大學 (24.2263, 120.5786) 作為目前位置。',
    noticeGeoFailed:
      '無法取得您目前的位置，已改顯示台中靜宜大學 (24.2263, 120.5786)。',
    noticeGeoFormUnavailable:
      '不支援定位功能，已將標記設於台中靜宜大學 (24.2263, 120.5786)。',
    noticeGeoFormFailed:
      '無法讀取目前位置，已將標記設於台中靜宜大學 (24.2263, 120.5786)。',
    noticeReportUpdated: '通報已更新。',
    noticeReportSubmitted: '通報已送出，狀態為「新通報」。',
    noticeReportDeleted: '通報已刪除。',
    noticeRatingSaved: '已儲存處理評分。',

    errBoundaryTitle: '發生了預期外的錯誤',
    errBoundaryDesc:
      '應用程式在載入通報時遇到問題，請重新整理頁面後再試一次。',
    errBoundaryReload: '重新載入應用程式',
  },
};

const STATUS_ZH: Record<ReportStatus, string> = {
  New: '新通報',
  Assigned: '已指派',
  'In progress': '處理中',
  Resolved: '已結案',
};

const URGENCY_ZH: Record<UrgencyLevel, string> = {
  Low: '低',
  Medium: '中',
  High: '高',
};

const ANOMALY_ZH: Record<AnomalyType, string> = {
  Injured: '受傷',
  Sick: '生病',
  Trapped: '受困',
  Abandoned: '棄養',
  Dead: '死亡',
  Other: '其他',
};

const ANIMAL_ZH: Record<string, string> = {
  Dog: '狗',
  Cat: '貓',
  Bird: '鳥類',
  Squirrel: '松鼠',
  Turtle: '烏龜',
  Rabbit: '兔子',
  Bat: '蝙蝠',
  Other: '其他',
};

const TEAM_ZH: Record<Exclude<RescueTeam, ''>, string> = {
  'Team A': 'A 隊',
  'Team B': 'B 隊',
  'Team C': 'C 隊',
};

export function translateStatus(status: ReportStatus, lang: Language): string {
  return lang === 'zh-TW' ? STATUS_ZH[status] : status;
}

export function translateUrgency(
  urgency: UrgencyLevel,
  lang: Language
): string {
  return lang === 'zh-TW' ? URGENCY_ZH[urgency] : urgency;
}

export function translateAnomaly(
  anomaly: AnomalyType,
  lang: Language
): string {
  return lang === 'zh-TW' ? ANOMALY_ZH[anomaly] : anomaly;
}

export function translateAnimalOption(
  animalType: string,
  lang: Language
): string {
  if (lang !== 'zh-TW') return animalType;
  return ANIMAL_ZH[animalType] ?? animalType;
}

export function translateTeam(team: RescueTeam, lang: Language): string {
  if (!team) return lang === 'zh-TW' ? '未指派' : 'Unassigned';
  return lang === 'zh-TW' ? TEAM_ZH[team] : team;
}

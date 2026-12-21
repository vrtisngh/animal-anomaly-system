import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { SAMPLE_REPORTS } from '../data/sampleReports';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  AdminHandlingPayload,
  AnimalReport,
  AnomalyType,
  RatingPayload,
  REPORT_LIMITS,
  ReportComment,
  ReportFormPayload,
  ReportStatus,
  RescueTeam,
  SAMPLE_REPORTER_ID,
  SAMPLE_REPORTER_NAME,
  UrgencyLevel,
} from '../types/report';
import { formatCoordinates } from '../utils/geo';

export const REPORTS_COLLECTION = 'reports';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function optionalTimestampToIso(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return null;
}

function mapDocToReport(id: string, data: Record<string, unknown>): AnimalReport {
  const validTeam =
    data.assignedTeam === 'Team A' ||
    data.assignedTeam === 'Team B' ||
    data.assignedTeam === 'Team C'
      ? (data.assignedTeam as RescueTeam)
      : '';

  const validRating =
    typeof data.rating === 'number' &&
    Number.isInteger(data.rating) &&
    data.rating >= 1 &&
    data.rating <= 5
      ? data.rating
      : null;

  const validUrgency: UrgencyLevel =
    data.urgency === 'Low' ||
    data.urgency === 'Medium' ||
    data.urgency === 'High'
      ? data.urgency
      : 'Medium';

  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Untitled report',
    animalType:
      typeof data.animalType === 'string' ? data.animalType : 'Other',
    anomalyType: (typeof data.anomalyType === 'string'
      ? data.anomalyType
      : 'Other') as AnomalyType,
    urgency: validUrgency,
    description:
      typeof data.description === 'string' ? data.description : '',
    photo: typeof data.photo === 'string' ? data.photo : '',
    address: typeof data.address === 'string' ? data.address : '',
    lat: typeof data.lat === 'number' ? data.lat : 0,
    lng: typeof data.lng === 'number' ? data.lng : 0,
    status: (typeof data.status === 'string'
      ? data.status
      : 'New') as ReportStatus,
    reporterId:
      typeof data.reporterId === 'string' ? data.reporterId : SAMPLE_REPORTER_ID,
    reporterName:
      typeof data.reporterName === 'string' ? data.reporterName : 'Citizen',
    createdAt: timestampToIso(data.createdAt),
    assignedAt: optionalTimestampToIso(data.assignedAt),
    inProgressAt: optionalTimestampToIso(data.inProgressAt),
    resolvedAt: optionalTimestampToIso(data.resolvedAt),
    assignedTeam: validTeam,
    handlingNote:
      typeof data.handlingNote === 'string' ? data.handlingNote : '',
    rating: validRating,
    feedback: typeof data.feedback === 'string' ? data.feedback : '',
    seenCount:
      typeof data.seenCount === 'number' &&
      Number.isInteger(data.seenCount) &&
      data.seenCount >= 0
        ? data.seenCount
        : 0,
  };
}

function sanitizeFormPayload(payload: ReportFormPayload): ReportFormPayload {
  const rawAnimalType = payload.animalType.trim().slice(0, REPORT_LIMITS.animalTypeMax);
  const animalType = rawAnimalType.length >= REPORT_LIMITS.animalTypeMin ? rawAnimalType : 'Other';

  const fallbackTitle = `${payload.anomalyType} ${animalType.toLowerCase()}`;
  const rawTitle = payload.title.trim().slice(0, REPORT_LIMITS.titleMax);
  const title = rawTitle.length >= REPORT_LIMITS.titleMin ? rawTitle : fallbackTitle;

  const description = payload.description.trim().slice(0, REPORT_LIMITS.descriptionMax);
  const rawAddress = payload.address.trim().slice(0, REPORT_LIMITS.addressMax);
  const address =
    rawAddress.length >= REPORT_LIMITS.addressMin
      ? rawAddress
      : `Near ${formatCoordinates(payload.lat, payload.lng)}`;

  const photo =
    payload.photo &&
    payload.photo.startsWith('data:image/jpeg;base64,') &&
    payload.photo.length <= REPORT_LIMITS.photoMaxLength
      ? payload.photo
      : '';

  const urgency: UrgencyLevel =
    payload.urgency === 'Low' ||
    payload.urgency === 'Medium' ||
    payload.urgency === 'High'
      ? payload.urgency
      : 'Medium';

  return {
    title,
    animalType,
    anomalyType: payload.anomalyType,
    urgency,
    description,
    photo,
    address,
    lat: Number(payload.lat.toFixed(6)),
    lng: Number(payload.lng.toFixed(6)),
  };
}

/** Subscribes to public animal anomaly reports (bounded to latest 100 docs). */
export function subscribeToReports(
  onReports: (reports: AnimalReport[]) => void,
  onError: (error: Error) => void
): () => void {
  const reportsQuery = query(
    collection(db, REPORTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    reportsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToReport(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onReports(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, REPORTS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Ensures the 8 sample reports exist in Firestore. Runs in a single query
 * plus a single atomic batch write strictly for missing sample document IDs.
 */
export async function seedSampleReportsIfMissing(): Promise<number> {
  try {
    const sampleIds = SAMPLE_REPORTS.map((r) => r.id);
    const existingSnap = await getDocs(
      query(
        collection(db, REPORTS_COLLECTION),
        where(documentId(), 'in', sampleIds)
      )
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const missing = SAMPLE_REPORTS.filter((r) => !existingIds.has(r.id));

    if (missing.length === 0) {
      return 0;
    }

    const batch = writeBatch(db);
    missing.forEach((sample) => {
      const sampleData: Record<string, unknown> = {
        title: sample.title,
        animalType: sample.animalType,
        anomalyType: sample.anomalyType,
        urgency: sample.urgency,
        description: sample.description,
        photo: '',
        address: sample.address,
        lat: sample.lat,
        lng: sample.lng,
        status: sample.status,
        reporterId: SAMPLE_REPORTER_ID,
        reporterName: SAMPLE_REPORTER_NAME,
        createdAt: serverTimestamp(),
      };
      if (sample.status === 'Assigned') {
        sampleData.assignedAt = serverTimestamp();
      } else if (sample.status === 'In progress') {
        sampleData.assignedAt = serverTimestamp();
        sampleData.inProgressAt = serverTimestamp();
      } else if (sample.status === 'Resolved') {
        sampleData.assignedAt = serverTimestamp();
        sampleData.inProgressAt = serverTimestamp();
        sampleData.resolvedAt = serverTimestamp();
      }
      batch.set(doc(db, REPORTS_COLLECTION, sample.id), sampleData);
    });

    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, REPORTS_COLLECTION);
  }
}

export async function createAnimalReport(
  payload: ReportFormPayload,
  user: User
): Promise<string> {
  const clean = sanitizeFormPayload(payload);
  const reporterName = (user.displayName || user.email?.split('@')[0] || 'Citizen')
    .trim()
    .slice(0, REPORT_LIMITS.reporterNameMax);

  try {
    const docRef = await addDoc(collection(db, REPORTS_COLLECTION), {
      title: clean.title,
      animalType: clean.animalType,
      anomalyType: clean.anomalyType,
      urgency: clean.urgency,
      description: clean.description,
      photo: clean.photo,
      address: clean.address,
      lat: clean.lat,
      lng: clean.lng,
      status: 'New',
      reporterId: user.uid,
      reporterName: reporterName || 'Citizen',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, REPORTS_COLLECTION);
  }
}

export async function updateAnimalReport(
  reportId: string,
  payload: ReportFormPayload
): Promise<void> {
  const clean = sanitizeFormPayload(payload);
  const path = `${REPORTS_COLLECTION}/${reportId}`;

  try {
    await updateDoc(doc(db, REPORTS_COLLECTION, reportId), {
      title: clean.title,
      animalType: clean.animalType,
      anomalyType: clean.anomalyType,
      urgency: clean.urgency,
      description: clean.description,
      photo: clean.photo,
      address: clean.address,
      lat: clean.lat,
      lng: clean.lng,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/** Reporter rates handling of their own Resolved report (1-5 stars + feedback <= 200 chars). */
export async function submitReportRating(
  reportId: string,
  payload: RatingPayload
): Promise<void> {
  const clampedRating = Math.min(5, Math.max(1, Math.round(payload.rating)));
  const cleanFeedback = payload.feedback.trim().slice(0, REPORT_LIMITS.feedbackMax);
  const path = `${REPORTS_COLLECTION}/${reportId}`;

  try {
    await updateDoc(doc(db, REPORTS_COLLECTION, reportId), {
      rating: clampedRating,
      feedback: cleanFeedback,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/** Admin updates status, assigned rescue team, handling note, and records the server timestamp on status change. */
export async function updateReportHandling(
  reportId: string,
  payload: AdminHandlingPayload,
  previousStatus: ReportStatus
): Promise<void> {
  const cleanNote = payload.handlingNote
    .trim()
    .slice(0, REPORT_LIMITS.handlingNoteMax);
  const path = `${REPORTS_COLLECTION}/${reportId}`;

  const updates: Record<string, unknown> = {
    assignedTeam: payload.assignedTeam,
    handlingNote: cleanNote,
  };

  if (payload.status !== previousStatus) {
    updates.status = payload.status;
    if (payload.status === 'Assigned') {
      updates.assignedAt = serverTimestamp();
    } else if (payload.status === 'In progress') {
      updates.inProgressAt = serverTimestamp();
    } else if (payload.status === 'Resolved') {
      updates.resolvedAt = serverTimestamp();
    }
  }

  try {
    await updateDoc(doc(db, REPORTS_COLLECTION, reportId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAnimalReport(reportId: string): Promise<void> {
  const path = `${REPORTS_COLLECTION}/${reportId}`;

  try {
    await deleteDoc(doc(db, REPORTS_COLLECTION, reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export const CONFIRMATIONS_SUBCOLLECTION = 'confirmations';

/** Checks whether the signed-in user has already confirmed "I saw this too" on a report. */
export async function hasUserConfirmedReport(
  reportId: string,
  userId: string
): Promise<boolean> {
  const path = `${REPORTS_COLLECTION}/${reportId}/${CONFIRMATIONS_SUBCOLLECTION}/${userId}`;
  try {
    const snap = await getDoc(
      doc(db, REPORTS_COLLECTION, reportId, CONFIRMATIONS_SUBCOLLECTION, userId)
    );
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Records a user's one-time "I saw this too" confirmation atomically with
 * incrementing the parent report's seenCount by 1.
 */
export async function confirmReportSeen(
  reportId: string,
  userId: string
): Promise<void> {
  const reportRef = doc(db, REPORTS_COLLECTION, reportId);
  const confirmRef = doc(
    db,
    REPORTS_COLLECTION,
    reportId,
    CONFIRMATIONS_SUBCOLLECTION,
    userId
  );
  const path = `${REPORTS_COLLECTION}/${reportId}/${CONFIRMATIONS_SUBCOLLECTION}/${userId}`;

  try {
    const batch = writeBatch(db);
    batch.set(confirmRef, {
      userId,
      createdAt: serverTimestamp(),
    });
    batch.update(reportRef, {
      seenCount: increment(1),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export const COMMENTS_SUBCOLLECTION = 'comments';

/** Subscribes to public comments on a report (chronological, bounded to 50 comments). */
export function subscribeToComments(
  reportId: string,
  onComments: (comments: ReportComment[]) => void,
  onError: (error: Error) => void
): () => void {
  const path = `${REPORTS_COLLECTION}/${reportId}/${COMMENTS_SUBCOLLECTION}`;
  const commentsQuery = query(
    collection(db, REPORTS_COLLECTION, reportId, COMMENTS_SUBCOLLECTION),
    orderBy('createdAt', 'asc'),
    limit(50)
  );

  return onSnapshot(
    commentsQuery,
    (snapshot) => {
      const items: ReportComment[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        return {
          id: docSnap.id,
          text: typeof data.text === 'string' ? data.text : '',
          authorId: typeof data.authorId === 'string' ? data.authorId : '',
          authorName:
            typeof data.authorName === 'string' ? data.authorName : 'Citizen',
          createdAt: timestampToIso(data.createdAt),
        };
      });
      onComments(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/** Posts a new public comment on a report (max 200 characters). */
export async function addReportComment(
  reportId: string,
  text: string,
  user: User
): Promise<string> {
  const cleanText = text.trim().slice(0, REPORT_LIMITS.commentMax);
  const authorName = (user.displayName || user.email?.split('@')[0] || 'Citizen')
    .trim()
    .slice(0, REPORT_LIMITS.reporterNameMax);
  const path = `${REPORTS_COLLECTION}/${reportId}/${COMMENTS_SUBCOLLECTION}`;

  try {
    const docRef = await addDoc(
      collection(db, REPORTS_COLLECTION, reportId, COMMENTS_SUBCOLLECTION),
      {
        text: cleanText,
        authorId: user.uid,
        authorName: authorName || 'Citizen',
        createdAt: serverTimestamp(),
      }
    );
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/** Deletes the author's own comment from a report. */
export async function deleteReportComment(
  reportId: string,
  commentId: string
): Promise<void> {
  const path = `${REPORTS_COLLECTION}/${reportId}/${COMMENTS_SUBCOLLECTION}/${commentId}`;
  try {
    await deleteDoc(
      doc(db, REPORTS_COLLECTION, reportId, COMMENTS_SUBCOLLECTION, commentId)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

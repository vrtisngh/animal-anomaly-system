export type AnomalyType =
  | 'Injured'
  | 'Sick'
  | 'Trapped'
  | 'Abandoned'
  | 'Dead'
  | 'Other';

export type ReportStatus =
  | 'New'
  | 'Assigned'
  | 'In progress'
  | 'Resolved';

export type RescueTeam = '' | 'Team A' | 'Team B' | 'Team C';

export type UrgencyLevel = 'Low' | 'Medium' | 'High';

export interface AnimalReport {
  id: string;
  title: string;
  animalType: string;
  anomalyType: AnomalyType;
  urgency: UrgencyLevel;
  description: string;
  photo: string;
  address: string;
  lat: number;
  lng: number;
  status: ReportStatus;
  reporterId: string;
  reporterName: string;
  createdAt: string;
  assignedTeam: RescueTeam;
  handlingNote: string;
  rating: number | null;
  feedback: string;
}

export interface NearbyReport extends AnimalReport {
  distanceMeters: number;
}

export interface ReportFormPayload {
  title: string;
  animalType: string;
  anomalyType: AnomalyType;
  urgency: UrgencyLevel;
  description: string;
  photo: string;
  address: string;
  lat: number;
  lng: number;
}

export interface AdminHandlingPayload {
  status: ReportStatus;
  assignedTeam: RescueTeam;
  handlingNote: string;
}

export interface RatingPayload {
  rating: number;
  feedback: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export type LocationSource = 'default' | 'device' | 'fallback';

export type AppTab = 'nearby' | 'mine' | 'admin';

export const ADMIN_EMAIL = 'vratisingh1@gmail.com';

export const RESCUE_TEAMS: Exclude<RescueTeam, ''>[] = [
  'Team A',
  'Team B',
  'Team C',
];

export const PROVIDENCE_UNIVERSITY_LOCATION: GeoPoint = {
  lat: 24.2263,
  lng: 120.5786,
};

export const PROVIDENCE_UNIVERSITY_LABEL = 'Providence University, Taichung';

export const SEARCH_RADIUS_METERS = 2000;

export const REPORT_STATUS_ORDER: ReportStatus[] = [
  'New',
  'Assigned',
  'In progress',
  'Resolved',
];

export const ANOMALY_TYPES: AnomalyType[] = [
  'Injured',
  'Sick',
  'Trapped',
  'Abandoned',
  'Dead',
  'Other',
];

export const ANIMAL_TYPE_OPTIONS: string[] = [
  'Dog',
  'Cat',
  'Bird',
  'Squirrel',
  'Turtle',
  'Rabbit',
  'Bat',
  'Other',
];

export const SAMPLE_REPORTER_ID = 'sample-seed';
export const SAMPLE_REPORTER_NAME = 'AAS Sample Data';

export const REPORT_LIMITS = {
  titleMin: 3,
  titleMax: 120,
  animalTypeMin: 2,
  animalTypeMax: 50,
  descriptionMin: 5,
  descriptionMax: 300,
  addressMin: 1,
  addressMax: 250,
  photoMaxLength: 550000,
  reporterNameMax: 100,
  handlingNoteMax: 500,
  feedbackMax: 200,
} as const;

export interface StatusStyle {
  label: ReportStatus;
  color: string;
  textClass: string;
}

export const STATUS_STYLES: Record<ReportStatus, StatusStyle> = {
  New: {
    label: 'New',
    color: '#c8372d',
    textClass: 'text-[#a3271f]',
  },
  Assigned: {
    label: 'Assigned',
    color: '#c26f0d',
    textClass: 'text-[#8f5006]',
  },
  'In progress': {
    label: 'In progress',
    color: '#1e5cb3',
    textClass: 'text-[#17488e]',
  },
  Resolved: {
    label: 'Resolved',
    color: '#1f7a53',
    textClass: 'text-[#175c3e]',
  },
};

export const URGENCY_LEVELS: UrgencyLevel[] = ['Low', 'Medium', 'High'];

export interface UrgencyStyle {
  label: UrgencyLevel;
  color: string;
  textClass: string;
}

export const URGENCY_STYLES: Record<UrgencyLevel, UrgencyStyle> = {
  Low: {
    label: 'Low',
    color: '#5c706a',
    textClass: 'text-[#475852]',
  },
  Medium: {
    label: 'Medium',
    color: '#b86b11',
    textClass: 'text-[#8c4f08]',
  },
  High: {
    label: 'High',
    color: '#c8372d',
    textClass: 'text-[#a3271f]',
  },
};

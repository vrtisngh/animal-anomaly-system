import {
  AnimalReport,
  SAMPLE_REPORTER_ID,
  SAMPLE_REPORTER_NAME,
} from '../types/report';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

/**
 * 8 sample animal anomaly reports placed within 2 km of
 * Providence University, Taichung (24.2263, 120.5786).
 */
export const SAMPLE_REPORTS: AnimalReport[] = [
  {
    id: 'rep-01',
    title: 'Injured stray dog near Main Gate (sample)',
    animalType: 'Dog',
    anomalyType: 'Injured',
    urgency: 'High',
    description:
      'Medium brown mixed-breed dog resting under the shaded awning beside the pedestrian crossing. Appears to have a scraped front left paw and is hesitant to stand when approached.',
    photo: '',
    address:
      'Sec. 7, Taiwan Blvd, near Providence University Main Gate, Shalu District, Taichung',
    lat: 24.2252,
    lng: 120.5791,
    status: 'New',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: minutesAgo(28),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
  {
    id: 'rep-02',
    title: 'Cat trapped in courtyard drainage grate (sample)',
    animalType: 'Cat',
    anomalyType: 'Trapped',
    urgency: 'High',
    description:
      'Small tuxedo cat stuck inside a shallow concrete storm drain behind the bicycle rack. It is meowing loudly and seems alert, but the metal cover is too heavy to lift by hand.',
    photo: '',
    address:
      '200 Sec. 7, Taiwan Blvd, Providence University Chapel Courtyard, Shalu District, Taichung',
    lat: 24.2277,
    lng: 120.5774,
    status: 'In progress',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: hoursAgo(2.2),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
  {
    id: 'rep-03',
    title: 'Sick pigeon unable to fly on walkway (sample)',
    animalType: 'Bird',
    anomalyType: 'Sick',
    urgency: 'Medium',
    description:
      'Grey pigeon hunched near the planter ledge with ruffled feathers and closed eyes. It moved slowly away from foot traffic and did not attempt to fly off.',
    photo: '',
    address:
      'North Walkway near Luking Library, Providence University, Shalu District, Taichung',
    lat: 24.2286,
    lng: 120.5808,
    status: 'Assigned',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: hoursAgo(4),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
  {
    id: 'rep-04',
    title: 'Abandoned litter of kittens in cardboard box (sample)',
    animalType: 'Cat',
    anomalyType: 'Abandoned',
    urgency: 'High',
    description:
      'Three young kittens left inside an open cardboard box with a damp towel beside a scooter parking bay. No mother cat has been seen in the area for over two hours.',
    photo: '',
    address: 'Lane 11, Zhongshan Rd., Shalu District, Taichung',
    lat: 24.2233,
    lng: 120.5762,
    status: 'New',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: minutesAgo(52),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
  {
    id: 'rep-05',
    title: 'Dead squirrel along roadside curb (sample)',
    animalType: 'Squirrel',
    anomalyType: 'Dead',
    urgency: 'Low',
    description:
      'Deceased Formosan squirrel found beside the curb near the crosswalk ramp, likely struck by a passing scooter earlier this morning. Needs safe roadside removal.',
    photo: '',
    address:
      'Intersection of Taiwan Blvd Sec. 7 & Dongjin Rd., Shalu District, Taichung',
    lat: 24.222,
    lng: 120.5829,
    status: 'Resolved',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: hoursAgo(19),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
  {
    id: 'rep-06',
    title: 'Dog limping near bus stop shelter (sample)',
    animalType: 'Dog',
    anomalyType: 'Injured',
    urgency: 'Medium',
    description:
      'Older black dog wearing a faded red collar with no ID tag. Walking with a noticeable limp on its back right leg and seeking shade behind the transit shelter.',
    photo: '',
    address:
      'Beishi East Rd., near Providence University Bus Stop, Shalu District, Taichung',
    lat: 24.2315,
    lng: 120.5725,
    status: 'Assigned',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: hoursAgo(5.5),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
  {
    id: 'rep-07',
    title: 'Disoriented turtle crossing busy alley (sample)',
    animalType: 'Turtle',
    anomalyType: 'Other',
    urgency: 'Medium',
    description:
      'Freshwater turtle repeatedly trying to climb the roadside curb between parked cars after morning rain. Volunteers placed it temporarily inside a shaded corner near the pond path.',
    photo: '',
    address: 'Zhennan Rd. Sec. 2, near Beishi Park Pond, Shalu District, Taichung',
    lat: 24.2191,
    lng: 120.5861,
    status: 'In progress',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: hoursAgo(3.1),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
  {
    id: 'rep-08',
    title: 'Injured heron caught in roadside netting (sample)',
    animalType: 'Bird',
    anomalyType: 'Trapped',
    urgency: 'Low',
    description:
      'White egret-like heron had one wing entangled in discarded garden netting next to a drainage ditch. Field responders freed the bird and transported it to a local wildlife clinic.',
    photo: '',
    address: 'Near Yingcai Rd. & Shalu Trailhead, Shalu District, Taichung',
    lat: 24.2372,
    lng: 120.5895,
    status: 'Resolved',
    reporterId: SAMPLE_REPORTER_ID,
    reporterName: SAMPLE_REPORTER_NAME,
    createdAt: hoursAgo(27),
    assignedTeam: '',
    handlingNote: '',
    rating: null,
    feedback: '',
  },
];

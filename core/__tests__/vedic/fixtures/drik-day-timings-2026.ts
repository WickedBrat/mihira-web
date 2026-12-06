// Drik Panchang day timings, collected 2026-12-06 by Claude from drikpanchang.com:
//   day-panchang.html?geoname-id=<ID>&date=DD/MM/YYYY  (sunrise, sunset, Rahu Kalam, Yamaganda,
//   Gulikai Kalam, Abhijit, Dur Muhurtam, Brahma Muhurta)
//   muhurat/choghadiya.html?geoname-id=<ID>&date=DD/MM/YYYY  (Choghadiya)
// geoname-ids: New Delhi 1261481, Mumbai 1275339, New York 5128581, London 2643743.
// Times are copied as printed (local civil time, DST included). "+1" = the next calendar day.
// `durUnlabelled`: a range printed on the line after Dur Muhurtam with no label of its own;
// each one falls exactly on the weekday's second Durmuhurta (Mon 12th, Thu 12th, Fri 9th).
// Choghadiya: first and last day and night periods for every city/date; the full New York
// 15 Jan 2026 sequence is in CHOGHADIYA_FULL.
// Abhijit: Drik prints "None" on Wednesdays (null here).

export interface DrikDay {
  city: 'New Delhi' | 'Mumbai' | 'New York' | 'London';
  date: string;
  sunrise: string;
  sunset: string;
  brahma: string;
  abhijit: string | null;
  rahu: string;
  yama: string;
  gulika: string;
  dur: string[];
  durUnlabelled?: string[];
  /** [name, range] for day 1, day 8, night 1, night 8. Absent for the two extra Delhi days. */
  chog?: [string, string][];
}

export const CITIES = {
  'New Delhi': { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' },
  Mumbai: { latitude: 19.076, longitude: 72.8777, timeZone: 'Asia/Kolkata' },
  'New York': { latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' },
  London: { latitude: 51.5074, longitude: -0.1278, timeZone: 'Europe/London' },
} as const;

export const DRIK_DAYS: DrikDay[] = [
  // ---- New Delhi
  { city: 'New Delhi', date: '2026-01-15', sunrise: '07:15 AM', sunset: '05:46 PM', brahma: '05:27 AM-06:21 AM', abhijit: '12:10 PM-12:52 PM', rahu: '01:50 PM-03:08 PM', yama: '07:15 AM-08:34 AM', gulika: '09:53 AM-11:12 AM', dur: ['10:45 AM-11:27 AM'],
    chog: [['Shubh', '07:15 AM-08:34 AM'], ['Shubh', '04:27 PM-05:46 PM'], ['Amrit', '05:46 PM-07:27 PM'], ['Amrit', '05:34 AM+1-07:15 AM+1']] },
  { city: 'New Delhi', date: '2026-03-08', sunrise: '06:39 AM', sunset: '06:25 PM', brahma: '05:01 AM-05:50 AM', abhijit: '12:09 PM-12:56 PM', rahu: '04:57 PM-06:25 PM', yama: '12:32 PM-02:00 PM', gulika: '03:29 PM-04:57 PM', dur: ['04:51 PM-05:38 PM'],
    chog: [['Udveg', '06:39 AM-08:07 AM'], ['Udveg', '04:57 PM-06:25 PM'], ['Shubh', '06:25 PM-07:57 PM'], ['Shubh', '05:06 AM+1-06:38 AM+1']] },
  { city: 'New Delhi', date: '2026-03-29', sunrise: '06:15 AM', sunset: '06:37 PM', brahma: '04:42 AM-05:28 AM', abhijit: '12:01 PM-12:51 PM', rahu: '05:04 PM-06:37 PM', yama: '12:26 PM-01:59 PM', gulika: '03:32 PM-05:04 PM', dur: ['04:58 PM-05:48 PM'],
    chog: [['Udveg', '06:15 AM-07:48 AM'], ['Udveg', '05:04 PM-06:37 PM'], ['Shubh', '06:37 PM-08:04 PM'], ['Shubh', '04:47 AM+1-06:14 AM+1']] },
  { city: 'New Delhi', date: '2026-06-21', sunrise: '05:24 AM', sunset: '07:22 PM', brahma: '04:04 AM-04:44 AM', abhijit: '11:55 AM-12:51 PM', rahu: '05:37 PM-07:22 PM', yama: '12:23 PM-02:08 PM', gulika: '03:52 PM-05:37 PM', dur: ['05:30 PM-06:26 PM'],
    chog: [['Udveg', '05:24 AM-07:09 AM'], ['Udveg', '05:37 PM-07:22 PM'], ['Shubh', '07:22 PM-08:37 PM'], ['Shubh', '04:09 AM+1-05:24 AM+1']] },
  { city: 'New Delhi', date: '2026-08-12', sunrise: '05:49 AM', sunset: '07:03 PM', brahma: '04:23 AM-05:06 AM', abhijit: null, rahu: '12:26 PM-02:05 PM', yama: '07:28 AM-09:07 AM', gulika: '10:47 AM-12:26 PM', dur: ['11:59 AM-12:52 PM'],
    chog: [['Labh', '05:49 AM-07:28 AM'], ['Labh', '05:24 PM-07:03 PM'], ['Udveg', '07:03 PM-08:24 PM'], ['Udveg', '04:28 AM+1-05:49 AM+1']] },
  { city: 'New Delhi', date: '2026-10-16', sunrise: '06:22 AM', sunset: '05:51 PM', brahma: '04:42 AM-05:32 AM', abhijit: '11:43 AM-12:29 PM', rahu: '10:40 AM-12:06 PM', yama: '02:59 PM-04:25 PM', gulika: '07:48 AM-09:14 AM', dur: ['08:40 AM-09:26 AM'],
    chog: [['Char', '06:22 AM-07:48 AM'], ['Char', '04:25 PM-05:51 PM'], ['Rog', '05:51 PM-07:25 PM'], ['Rog', '04:49 AM+1-06:23 AM+1']] },
  { city: 'New Delhi', date: '2026-11-01', sunrise: '06:33 AM', sunset: '05:36 PM', brahma: '04:49 AM-05:41 AM', abhijit: '11:42 AM-12:27 PM', rahu: '04:13 PM-05:36 PM', yama: '12:04 PM-01:27 PM', gulika: '02:50 PM-04:13 PM', dur: ['04:08 PM-04:52 PM'],
    chog: [['Udveg', '06:33 AM-07:56 AM'], ['Udveg', '04:13 PM-05:36 PM'], ['Shubh', '05:36 PM-07:13 PM'], ['Shubh', '04:56 AM+1-06:34 AM+1']] },
  { city: 'New Delhi', date: '2026-12-21', sunrise: '07:10 AM', sunset: '05:29 PM', brahma: '05:20 AM-06:15 AM', abhijit: '11:59 AM-12:40 PM', rahu: '08:27 AM-09:44 AM', yama: '11:02 AM-12:19 PM', gulika: '01:37 PM-02:54 PM', dur: ['12:40 PM-01:21 PM'],
    chog: [['Amrit', '07:10 AM-08:27 AM'], ['Amrit', '04:11 PM-05:29 PM'], ['Char', '05:29 PM-07:11 PM'], ['Char', '05:27 AM+1-07:10 AM+1']] },
  // Extra weekdays (Saturday, Tuesday) to confirm the Durmuhurta table.
  { city: 'New Delhi', date: '2026-12-19', sunrise: '07:09 AM', sunset: '05:28 PM', brahma: '05:19 AM-06:14 AM', abhijit: '11:58 AM-12:39 PM', rahu: '09:43 AM-11:01 AM', yama: '01:36 PM-02:53 PM', gulika: '07:09 AM-08:26 AM', dur: ['07:09 AM-07:50 AM'] },
  { city: 'New Delhi', date: '2026-12-22', sunrise: '07:10 AM', sunset: '05:29 PM', brahma: '05:21 AM-06:15 AM', abhijit: '11:59 AM-12:40 PM', rahu: '02:54 PM-04:12 PM', yama: '09:45 AM-11:02 AM', gulika: '12:20 PM-01:37 PM', dur: ['09:14 AM-09:55 AM'] },

  // ---- Mumbai
  { city: 'Mumbai', date: '2026-01-15', sunrise: '07:15 AM', sunset: '06:21 PM', brahma: '05:31 AM-06:23 AM', abhijit: '12:26 PM-01:10 PM', rahu: '02:11 PM-03:35 PM', yama: '07:15 AM-08:38 AM', gulika: '10:01 AM-11:25 AM', dur: ['10:57 AM-11:41 AM'],
    chog: [['Shubh', '07:15 AM-08:38 AM'], ['Shubh', '04:58 PM-06:21 PM'], ['Amrit', '06:21 PM-07:58 PM'], ['Amrit', '05:38 AM+1-07:15 AM+1']] },
  { city: 'Mumbai', date: '2026-03-08', sunrise: '06:53 AM', sunset: '06:46 PM', brahma: '05:16 AM-06:04 AM', abhijit: '12:26 PM-01:13 PM', rahu: '05:17 PM-06:46 PM', yama: '12:49 PM-02:19 PM', gulika: '03:48 PM-05:17 PM', dur: ['05:11 PM-05:59 PM'],
    chog: [['Udveg', '06:53 AM-08:22 AM'], ['Udveg', '05:17 PM-06:46 PM'], ['Shubh', '06:46 PM-08:17 PM'], ['Shubh', '05:21 AM+1-06:52 AM+1']] },
  { city: 'Mumbai', date: '2026-03-29', sunrise: '06:35 AM', sunset: '06:52 PM', brahma: '05:01 AM-05:48 AM', abhijit: '12:19 PM-01:08 PM', rahu: '05:19 PM-06:52 PM', yama: '12:43 PM-02:15 PM', gulika: '03:47 PM-05:19 PM', dur: ['05:13 PM-06:02 PM'],
    chog: [['Udveg', '06:35 AM-08:07 AM'], ['Udveg', '05:19 PM-06:52 PM'], ['Shubh', '06:52 PM-08:19 PM'], ['Shubh', '05:06 AM+1-06:34 AM+1']] },
  { city: 'Mumbai', date: '2026-06-21', sunrise: '06:02 AM', sunset: '07:19 PM', brahma: '04:36 AM-05:19 AM', abhijit: '12:14 PM-01:07 PM', rahu: '05:39 PM-07:19 PM', yama: '12:40 PM-02:20 PM', gulika: '04:00 PM-05:39 PM', dur: ['05:32 PM-06:26 PM'],
    chog: [['Udveg', '06:02 AM-07:41 AM'], ['Udveg', '05:39 PM-07:19 PM'], ['Shubh', '07:19 PM-08:39 PM'], ['Shubh', '04:42 AM+1-06:02 AM+1']] },
  { city: 'Mumbai', date: '2026-08-12', sunrise: '06:19 AM', sunset: '07:08 PM', brahma: '04:49 AM-05:34 AM', abhijit: null, rahu: '12:43 PM-02:20 PM', yama: '07:55 AM-09:31 AM', gulika: '11:07 AM-12:43 PM', dur: ['12:18 PM-01:09 PM'],
    chog: [['Labh', '06:19 AM-07:55 AM'], ['Labh', '05:32 PM-07:08 PM'], ['Udveg', '07:08 PM-08:32 PM'], ['Udveg', '04:55 AM+1-06:19 AM+1']] },
  { city: 'Mumbai', date: '2026-10-16', sunrise: '06:33 AM', sunset: '06:15 PM', brahma: '04:55 AM-05:44 AM', abhijit: '12:00 PM-12:47 PM', rahu: '10:56 AM-12:24 PM', yama: '03:19 PM-04:47 PM', gulika: '08:01 AM-09:28 AM', dur: ['08:53 AM-09:40 AM'], durUnlabelled: ['12:47 PM-01:34 PM'],
    chog: [['Char', '06:33 AM-08:01 AM'], ['Char', '04:47 PM-06:15 PM'], ['Rog', '06:15 PM-07:47 PM'], ['Rog', '05:01 AM+1-06:33 AM+1']] },
  { city: 'Mumbai', date: '2026-11-01', sunrise: '06:39 AM', sunset: '06:05 PM', brahma: '04:58 AM-05:48 AM', abhijit: '11:59 AM-12:45 PM', rahu: '04:39 PM-06:05 PM', yama: '12:22 PM-01:48 PM', gulika: '03:13 PM-04:39 PM', dur: ['04:34 PM-05:19 PM'],
    chog: [['Udveg', '06:39 AM-08:04 AM'], ['Udveg', '04:39 PM-06:05 PM'], ['Shubh', '06:05 PM-07:39 PM'], ['Shubh', '05:05 AM+1-06:39 AM+1']] },
  { city: 'Mumbai', date: '2026-12-21', sunrise: '07:07 AM', sunset: '06:06 PM', brahma: '05:23 AM-06:15 AM', abhijit: '12:15 PM-12:59 PM', rahu: '08:29 AM-09:52 AM', yama: '11:14 AM-12:37 PM', gulika: '01:59 PM-03:21 PM', dur: ['12:59 PM-01:42 PM'], durUnlabelled: ['03:10 PM-03:54 PM'],
    chog: [['Amrit', '07:07 AM-08:29 AM'], ['Amrit', '04:44 PM-06:06 PM'], ['Char', '06:06 PM-07:44 PM'], ['Char', '05:30 AM+1-07:08 AM+1']] },

  // ---- New York (EST, EDT from 8 March to 1 November)
  { city: 'New York', date: '2026-01-15', sunrise: '07:18 AM', sunset: '04:53 PM', brahma: '05:22 AM-06:20 AM', abhijit: '11:46 AM-12:25 PM', rahu: '01:18 PM-02:29 PM', yama: '07:18 AM-08:30 AM', gulika: '09:42 AM-10:54 AM', dur: ['10:30 AM-11:08 AM', '02:20 PM-02:58 PM'],
    chog: [['Shubh', '07:18 AM-08:30 AM'], ['Shubh', '03:41 PM-04:53 PM'], ['Amrit', '04:53 PM-06:41 PM'], ['Amrit', '05:29 AM+1-07:17 AM+1']] },
  { city: 'New York', date: '2026-03-08', sunrise: '07:19 AM', sunset: '06:55 PM', brahma: '05:40 AM-06:29 AM', abhijit: '12:44 PM-01:30 PM', rahu: '05:28 PM-06:55 PM', yama: '01:07 PM-02:34 PM', gulika: '04:01 PM-05:28 PM', dur: ['05:22 PM-06:09 PM'],
    chog: [['Udveg', '07:19 AM-08:46 AM'], ['Udveg', '05:28 PM-06:55 PM'], ['Shubh', '06:55 PM-08:28 PM'], ['Shubh', '05:45 AM+1-07:17 AM+1']] },
  { city: 'New York', date: '2026-03-29', sunrise: '06:44 AM', sunset: '07:18 PM', brahma: '05:13 AM-05:59 AM', abhijit: '12:36 PM-01:26 PM', rahu: '05:44 PM-07:18 PM', yama: '01:01 PM-02:35 PM', gulika: '04:09 PM-05:44 PM', dur: ['05:37 PM-06:28 PM'],
    chog: [['Udveg', '06:44 AM-08:19 AM'], ['Udveg', '05:44 PM-07:18 PM'], ['Shubh', '07:18 PM-08:43 PM'], ['Shubh', '05:17 AM+1-06:43 AM+1']] },
  { city: 'New York', date: '2026-06-21', sunrise: '05:25 AM', sunset: '08:31 PM', brahma: '04:14 AM-04:49 AM', abhijit: '12:28 PM-01:28 PM', rahu: '06:37 PM-08:31 PM', yama: '12:58 PM-02:51 PM', gulika: '04:44 PM-06:37 PM', dur: ['06:30 PM-07:30 PM'],
    chog: [['Udveg', '05:25 AM-07:18 AM'], ['Udveg', '06:37 PM-08:31 PM'], ['Shubh', '08:31 PM-09:38 PM'], ['Shubh', '04:18 AM+1-05:25 AM+1']] },
  { city: 'New York', date: '2026-08-12', sunrise: '06:04 AM', sunset: '07:58 PM', brahma: '04:43 AM-05:23 AM', abhijit: null, rahu: '01:01 PM-02:45 PM', yama: '07:48 AM-09:32 AM', gulika: '11:16 AM-01:01 PM', dur: ['12:33 PM-01:29 PM'],
    chog: [['Labh', '06:04 AM-07:48 AM'], ['Labh', '06:14 PM-07:58 PM'], ['Udveg', '07:58 PM-09:14 PM'], ['Udveg', '04:49 AM+1-06:04 AM+1']] },
  { city: 'New York', date: '2026-10-16', sunrise: '07:08 AM', sunset: '06:14 PM', brahma: '05:25 AM-06:17 AM', abhijit: '12:19 PM-01:03 PM', rahu: '11:18 AM-12:41 PM', yama: '03:28 PM-04:51 PM', gulika: '08:32 AM-09:55 AM', dur: ['09:22 AM-10:06 AM'], durUnlabelled: ['01:03 PM-01:48 PM'],
    chog: [['Char', '07:08 AM-08:32 AM'], ['Char', '04:51 PM-06:14 PM'], ['Rog', '06:14 PM-07:51 PM'], ['Rog', '05:33 AM+1-07:09 AM+1']] },
  { city: 'New York', date: '2026-11-01', sunrise: '06:26 AM', sunset: '04:52 PM', brahma: '04:38 AM-05:32 AM', abhijit: '11:18 AM-12:00 PM', rahu: '03:34 PM-04:52 PM', yama: '11:39 AM-12:58 PM', gulika: '02:16 PM-03:34 PM', dur: ['03:29 PM-04:10 PM'],
    chog: [['Udveg', '06:26 AM-07:45 AM'], ['Udveg', '03:34 PM-04:52 PM'], ['Shubh', '04:52 PM-06:34 PM'], ['Shubh', '04:46 AM+1-06:28 AM+1']] },
  { city: 'New York', date: '2026-12-21', sunrise: '07:16 AM', sunset: '04:32 PM', brahma: '05:18 AM-06:17 AM', abhijit: '11:36 AM-12:13 PM', rahu: '08:26 AM-09:35 AM', yama: '10:45 AM-11:54 AM', gulika: '01:04 PM-02:13 PM', dur: ['12:13 PM-12:50 PM'],
    chog: [['Amrit', '07:16 AM-08:26 AM'], ['Amrit', '03:22 PM-04:32 PM'], ['Char', '04:32 PM-06:22 PM'], ['Char', '05:26 AM+1-07:17 AM+1']] },

  // ---- London (GMT, BST from 29 March to 25 October)
  { city: 'London', date: '2026-01-15', sunrise: '07:59 AM', sunset: '04:21 PM', brahma: '05:54 AM-06:57 AM', abhijit: '11:53 AM-12:27 PM', rahu: '01:13 PM-02:15 PM', yama: '07:59 AM-09:02 AM', gulika: '10:05 AM-11:07 AM', dur: ['10:47 AM-11:20 AM', '02:07 PM-02:41 PM'],
    chog: [['Shubh', '07:59 AM-09:02 AM'], ['Shubh', '03:18 PM-04:21 PM'], ['Amrit', '04:21 PM-06:18 PM'], ['Amrit', '06:01 AM+1-07:59 AM+1']] },
  { city: 'London', date: '2026-03-08', sunrise: '06:30 AM', sunset: '05:53 PM', brahma: '04:49 AM-05:40 AM', abhijit: '11:49 AM-12:34 PM', rahu: '04:28 PM-05:53 PM', yama: '12:12 PM-01:37 PM', gulika: '03:02 PM-04:28 PM', dur: ['04:22 PM-05:07 PM'],
    chog: [['Udveg', '06:30 AM-07:56 AM'], ['Udveg', '04:28 PM-05:53 PM'], ['Shubh', '05:53 PM-07:27 PM'], ['Shubh', '04:54 AM+1-06:28 AM+1']] },
  { city: 'London', date: '2026-03-29', sunrise: '06:43 AM', sunset: '07:29 PM', brahma: '05:13 AM-05:58 AM', abhijit: '12:40 PM-01:31 PM', rahu: '05:53 PM-07:29 PM', yama: '01:06 PM-02:41 PM', gulika: '04:17 PM-05:53 PM', dur: ['05:47 PM-06:38 PM'],
    chog: [['Udveg', '06:43 AM-08:19 AM'], ['Udveg', '05:53 PM-07:29 PM'], ['Shubh', '07:29 PM-08:53 PM'], ['Shubh', '05:17 AM+1-06:41 AM+1']] },
  { city: 'London', date: '2026-06-21', sunrise: '04:43 AM', sunset: '09:22 PM', brahma: '03:44 AM-04:14 AM', abhijit: '12:29 PM-01:36 PM', rahu: '07:17 PM-09:22 PM', yama: '01:02 PM-03:07 PM', gulika: '05:12 PM-07:17 PM', dur: ['07:08 PM-08:15 PM'],
    chog: [['Udveg', '04:43 AM-06:48 AM'], ['Udveg', '07:17 PM-09:22 PM'], ['Shubh', '09:22 PM-10:17 PM'], ['Shubh', '03:48 AM+1-04:43 AM+1']] },
  { city: 'London', date: '2026-08-12', sunrise: '05:41 AM', sunset: '08:29 PM', brahma: '04:28 AM-05:04 AM', abhijit: null, rahu: '01:05 PM-02:56 PM', yama: '07:32 AM-09:23 AM', gulika: '11:14 AM-01:05 PM', dur: ['12:35 PM-01:35 PM'],
    chog: [['Labh', '05:41 AM-07:32 AM'], ['Labh', '06:38 PM-08:29 PM'], ['Udveg', '08:29 PM-09:38 PM'], ['Udveg', '04:33 AM+1-05:43 AM+1']] },
  { city: 'London', date: '2026-10-16', sunrise: '07:26 AM', sunset: '06:05 PM', brahma: '05:40 AM-06:33 AM', abhijit: '12:24 PM-01:07 PM', rahu: '11:26 AM-12:46 PM', yama: '03:25 PM-04:45 PM', gulika: '08:46 AM-10:06 AM', dur: ['09:34 AM-10:16 AM'], durUnlabelled: ['01:07 PM-01:50 PM'],
    chog: [['Char', '07:26 AM-08:46 AM'], ['Char', '04:45 PM-06:05 PM'], ['Rog', '06:05 PM-07:46 PM'], ['Rog', '05:47 AM+1-07:28 AM+1']] },
  { city: 'London', date: '2026-11-01', sunrise: '06:54 AM', sunset: '04:33 PM', brahma: '04:59 AM-05:57 AM', abhijit: '11:24 AM-12:03 PM', rahu: '03:21 PM-04:33 PM', yama: '11:44 AM-12:56 PM', gulika: '02:09 PM-03:21 PM', dur: ['03:16 PM-03:55 PM'],
    chog: [['Udveg', '06:54 AM-08:06 AM'], ['Udveg', '03:21 PM-04:33 PM'], ['Shubh', '04:33 PM-06:21 PM'], ['Shubh', '05:08 AM+1-06:56 AM+1']] },
  { city: 'London', date: '2026-12-21', sunrise: '08:04 AM', sunset: '03:53 PM', brahma: '05:54 AM-06:59 AM', abhijit: '11:43 AM-12:14 PM', rahu: '09:02 AM-10:01 AM', yama: '11:00 AM-11:59 AM', gulika: '12:57 PM-01:56 PM', dur: ['12:14 PM-12:46 PM'],
    chog: [['Amrit', '08:04 AM-09:02 AM'], ['Amrit', '02:55 PM-03:53 PM'], ['Char', '03:53 PM-05:55 PM'], ['Char', '06:03 AM+1-08:04 AM+1']] },
];

/** New York, Thursday 15 January 2026: every Choghadiya, day then night. */
export const CHOGHADIYA_FULL = {
  city: 'New York' as const,
  date: '2026-01-15',
  day: ['Shubh', 'Rog', 'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh'],
  night: ['Amrit', 'Char', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit'],
};

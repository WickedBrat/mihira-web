import type { DayTimingsResponse, SacredCalendar } from '@/features/muhurat/calendar/timingClient';

const tithi = (name: string, paksha: 'Shukla' | 'Krishna', start: string, end: string) => ({ name, paksha, start, end });
const month = (label: string) => ({ name: 'Margashirsha' as const, adhik: false, convention: 'purnimanta' as const, label });

export const CALENDAR_2026: SacredCalendar = {
  year: 2026,
  timeZone: 'Asia/Kolkata',
  location: { label: 'New Delhi', timeZone: 'Asia/Kolkata', source: 'ip' },
  festivals: [
    {
      id: 'diwali', name: 'Diwali (Lakshmi Puja)', date: '2026-11-08', window: null, rule: 'Amavasya in Pradosh',
      tithi: tithi('Amavasya', 'Krishna', '2026-11-08T11:27+05:30', '2026-11-09T12:31+05:30'),
      month: month('Kartika Krishna Amavasya'), sacredDayId: 'diwali-2026-11-08',
    },
  ],
  ekadashis: [
    {
      name: 'Utpanna Ekadashi', date: '2026-12-04', touchesNoSunrise: false,
      tithi: tithi('Ekadashi', 'Krishna', '2026-12-03T23:03+05:30', '2026-12-04T23:44+05:30'),
      month: month('Margashirsha Krishna Ekadashi'),
      parana: { date: '2026-12-05', start: '2026-12-05T06:59+05:30', end: '2026-12-05T09:04+05:30', rule: 'Pratahkal, within Dwadashi', dwadashiEnd: '2026-12-06T00:51+05:30', hariVasaraEnd: '2026-12-05T05:40+05:30' },
      sacredDayId: 'ekadashi-utpanna-2026-12-04',
    },
  ],
  moonDays: [
    {
      kind: 'amavasya', name: 'Pausha Amavasya', date: '2026-12-08', vratDate: '2026-12-08',
      tithi: tithi('Amavasya', 'Krishna', '2026-12-08T04:12+05:30', '2026-12-09T06:21+05:30'), month: month('Pausha Krishna Amavasya'),
    },
    {
      kind: 'purnima', name: 'Margashirsha Purnima', date: '2026-12-23', vratDate: '2026-12-22',
      tithi: tithi('Purnima', 'Shukla', '2026-12-22T10:47+05:30', '2026-12-23T08:57+05:30'), month: month('Margashirsha Shukla Purnima'),
    },
  ],
  // From core eclipsesOfYear(2026, New Delhi city bucket): one visible, one not.
  eclipses: [
    {
      "kind": "lunar",
      "type": "total",
      "name": "Total Lunar Eclipse (Chandra Grahan)",
      "date": "2026-03-03",
      "greatest": "2026-03-03T17:04+05:30",
      "magnitude": 1.151,
      "contacts": [
        {
          "name": "Penumbral phase begins",
          "at": "2026-03-03T14:15+05:30"
        },
        {
          "name": "Partial phase begins",
          "at": "2026-03-03T15:20+05:30"
        },
        {
          "name": "Total phase begins",
          "at": "2026-03-03T16:35+05:30"
        },
        {
          "name": "Greatest eclipse",
          "at": "2026-03-03T17:04+05:30"
        },
        {
          "name": "Total phase ends",
          "at": "2026-03-03T17:33+05:30"
        },
        {
          "name": "Partial phase ends",
          "at": "2026-03-03T18:47+05:30"
        },
        {
          "name": "Penumbral phase ends",
          "at": "2026-03-03T19:53+05:30"
        }
      ],
      "local": {
        "visible": true,
        "type": "partial",
        "start": "2026-03-03T18:26+05:30",
        "end": "2026-03-03T18:47+05:30",
        "maximum": "2026-03-03T18:26+05:30",
        "startsWith": "moonrise",
        "endsWith": null,
        "magnitude": null
      },
      "sutak": {
        "start": "2026-03-03T09:39+05:30",
        "end": "2026-03-03T18:47+05:30",
        "vulnerableStart": "2026-03-03T15:28+05:30",
        "rule": "Begins 3 prahars (quarters of the day or night) before the prahar in which the eclipse becomes visible, and ends with it; for children, the elderly and the sick, one prahar before (Drik Panchang)"
      },
      "source": "Moon against the Earth's umbra and penumbra (Danjon enlargement), precise Moon (Meeus ch. 47); visibility from the Moon's altitude at the place; sutak by Drik Panchang's prahar rule"
    },
    {
      "kind": "lunar",
      "type": "partial",
      "name": "Partial Lunar Eclipse (Chandra Grahan)",
      "date": "2026-08-28",
      "greatest": "2026-08-28T09:43+05:30",
      "magnitude": 0.929,
      "contacts": [
        {
          "name": "Penumbral phase begins",
          "at": "2026-08-28T06:54+05:30"
        },
        {
          "name": "Partial phase begins",
          "at": "2026-08-28T08:04+05:30"
        },
        {
          "name": "Greatest eclipse",
          "at": "2026-08-28T09:43+05:30"
        },
        {
          "name": "Partial phase ends",
          "at": "2026-08-28T11:22+05:30"
        },
        {
          "name": "Penumbral phase ends",
          "at": "2026-08-28T12:32+05:30"
        }
      ],
      "local": {
        "visible": false,
        "type": null,
        "start": null,
        "end": null,
        "maximum": null,
        "startsWith": null,
        "endsWith": null,
        "magnitude": null
      },
      "sutak": null,
      "source": "Moon against the Earth's umbra and penumbra (Danjon enlargement), precise Moon (Meeus ch. 47); visibility from the Moon's altitude at the place; sutak by Drik Panchang's prahar rule"
    }
  ] as SacredCalendar['eclipses'],
};

const period = (kind: string, name: string, start: string, end: string, quality: 'good' | 'avoid' | 'neutral', extra = {}) => ({
  kind, name, start, end, quality, reason: `${name} reason text`, source: `${name} source text`, ...extra,
});

export const DAY_2026_12_06: DayTimingsResponse = {
  date: '2026-12-06',
  timeZone: 'Asia/Kolkata',
  weekday: 0,
  sunrise: '2026-12-06T07:00+05:30',
  sunset: '2026-12-06T17:24+05:30',
  nextSunrise: '2026-12-07T07:01+05:30',
  location: { label: 'New Delhi', timeZone: 'Asia/Kolkata', source: 'ip' },
  periods: [
    period('brahma-muhurta', 'Brahma Muhurta', '2026-12-06T05:11+05:30', '2026-12-06T06:06+05:30', 'good'),
    period('chaughadiya', 'Udveg', '2026-12-06T07:00+05:30', '2026-12-06T08:18+05:30', 'avoid'),
    period('nakshatra-change', 'Hasta begins', '2026-12-06T10:15+05:30', '2026-12-06T10:15+05:30', 'neutral'),
    period('abhijit', 'Abhijit Muhurta', '2026-12-06T11:51+05:30', '2026-12-06T12:33+05:30', 'good'),
    period('hora', 'Hora of Sun', '2026-12-06T07:00+05:30', '2026-12-06T07:52+05:30', 'neutral'),
    period('rahu-kaal', 'Rahu Kaal', '2026-12-06T16:06+05:30', '2026-12-06T17:24+05:30', 'avoid'),
    period('chaughadiya', 'Shubh', '2026-12-06T17:24+05:30', '2026-12-06T19:06+05:30', 'good', { night: true }),
  ] as DayTimingsResponse['periods'],
};

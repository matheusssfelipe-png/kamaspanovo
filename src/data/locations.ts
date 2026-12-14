/**
 * Single source of truth for both KAMA Spa locations.
 *
 * GOLDEN RULE: there is no central booking line. Each spa has its own phone and
 * WhatsApp, and each number may appear ONLY on its own spa's page. A wrong number
 * means a client books at the wrong spa. `validateLocations()` (src/lib/validate.ts)
 * fails the build if the two spas ever share a number.
 *
 * PRIVACY: the client does not publish the house number or Eircode. Only the
 * street is shown; the full address is sent on WhatsApp once a booking is confirmed.
 */
import { treatmentMenu, type TreatmentCategory } from './treatments';

export type LocationId = 'd8' | 'd2';

export interface Therapist {
  /** Professional name only. */
  name: string;
  /** Path under /public, 3:4 portrait, face not shown. Empty = placeholder. */
  photo?: string;
}

export interface ScheduleDay {
  /** YYYY-MM-DD */
  date: string;
  /** 2 per day as standard, a 3rd is optional. Names must exist in `therapists`. */
  therapists: string[];
}

export interface Location {
  id: LocationId;
  /** URL path. Must match the Website field of this spa's Google Business Profile. */
  slug: string;
  name: string;
  area: string;
  /** Short form for buttons, e.g. "Stephen's Green". */
  shortName: string;
  district: string;
  /** Meta description lead. */
  tagline: string;
  /** Reference point on the location picker. */
  landmark: string;
  phone: { display: string; e164: string };
  whatsapp: { e164: string; message: string };
  /**
   * Live chat: the Website ID of THIS spa's own Crisp workspace (Crisp > Settings >
   * Workspace Settings > Setup & Integrations). Never reuse the other spa's ID.
   */
  chat: { websiteId: string };
  address: {
    /** Street only, no house number (client's privacy rule). */
    street: string;
    area: string;
    postalCode: string;
  };
  /** What the Google Maps embed searches for: the street, never the building. */
  mapQuery: string;
  hours: {
    days: string;
    /** 24h "HH:MM". */
    open: string;
    close: string;
    lastAppointment: string;
  };
  copy: {
    spaTitle: string;
    spaText: string[];
    visitTagline: string;
    locationAnswer: string;
  };
  therapists: Therapist[];
  /** Fortnightly rota (Monday to Sunday x 2). Empty = therapist step hidden in the booking form. */
  schedule: ScheduleDay[];
  menu: TreatmentCategory[];
  /** Hero / picker photo, path under /public. Empty = placeholder. */
  photo?: string;
  /** Data still to be confirmed by the client. Printed as a warning at build time. */
  pending: string[];
}

const TODO = 'TODO';

const placeholderTherapists = (count: number): Therapist[] =>
  Array.from({ length: count }, () => ({ name: 'Therapist' }));

const standardHours: Location['hours'] = {
  days: 'Monday to Sunday',
  open: '11:00',
  close: '22:00',
  lastAppointment: '21:30',
};

export const locations: Record<LocationId, Location> = {
  d8: {
    id: 'd8',
    slug: 'dublin-8-portobello',
    name: 'KAMA Spa Portobello',
    area: 'Portobello',
    shortName: 'Portobello',
    district: 'Dublin 8',
    tagline: 'An intimate boutique massage spa on Clanbrassil Street Upper, Portobello, Dublin 8.',
    landmark: 'Clanbrassil Street Upper, Portobello',
    phone: { display: '+353 89 976 3979', e164: '+353899763979' },
    whatsapp: {
      e164: '+353899763979',
      message: "Hello KAMA Spa Portobello (Dublin 8), I'd like to book an appointment.",
    },
    chat: { websiteId: TODO },
    address: { street: 'Clanbrassil Street Upper', area: 'Portobello', postalCode: 'Dublin 8' },
    mapQuery: 'Clanbrassil Street Upper, Dublin 8, Ireland',
    hours: standardHours,
    copy: {
      spaTitle: 'Your Private Sanctuary in Portobello.',
      spaText: [
        'Nestled in the heart of Dublin 8, KAMA Spa offers an intimate and thoughtfully designed retreat from the rhythm of everyday life.',
        'Warm lighting, rich textures and subtle Eastern influences come together to create an environment where comfort, discretion and elegance are at the heart of every experience.',
      ],
      visitTagline: 'Your private sanctuary in Portobello.',
      locationAnswer:
        'KAMA Spa is located on Clanbrassil Street Upper, Portobello, Dublin 8. The full address will be provided once your appointment has been confirmed.',
    },
    therapists: placeholderTherapists(4),
    schedule: [],
    menu: treatmentMenu,
    pending: ['therapist names and photos'],
  },
  d2: {
    id: 'd2',
    slug: 'dublin-2-stephens-green',
    name: "KAMA Spa St. Stephen's Green",
    area: "St. Stephen's Green",
    shortName: "Stephen's Green",
    district: 'Dublin 2',
    tagline: "An intimate boutique massage spa moments from St. Stephen's Green, Dublin 2.",
    landmark: "City centre, moments from St. Stephen's Green",
    phone: { display: '+353 83 885 5339', e164: '+353838855339' },
    whatsapp: {
      e164: '+353838855339',
      message: "Hello KAMA Spa St. Stephen's Green (Dublin 2), I'd like to book an appointment.",
    },
    chat: { websiteId: TODO },
    address: { street: TODO, area: "St. Stephen's Green", postalCode: 'Dublin 2' },
    mapQuery: "St Stephen's Green, Dublin 2, Ireland",
    hours: standardHours,
    copy: {
      spaTitle: "Your Private Sanctuary by St. Stephen's Green.",
      spaText: [
        "Moments from St. Stephen's Green in the heart of Dublin 2, KAMA Spa offers an intimate and thoughtfully designed retreat from the rhythm of city life.",
        'Warm lighting, rich textures and subtle Eastern influences come together to create an environment where comfort, discretion and elegance are at the heart of every experience.',
      ],
      visitTagline: "Your private sanctuary in Dublin city centre.",
      locationAnswer:
        "KAMA Spa St. Stephen's Green is located in Dublin 2, moments from St. Stephen's Green. The full address will be provided once your appointment has been confirmed.",
    },
    therapists: placeholderTherapists(4),
    schedule: [],
    menu: treatmentMenu,
    pending: [
      'opening hours (copied from Dublin 8)',
      'treatment menu and prices (copied from Dublin 8)',
      'spa description (adapted from the Dublin 8 text)',
      'therapist names and photos',
    ],
  },
};

/** Display order on the location picker. */
export const allLocations: Location[] = [locations.d8, locations.d2];

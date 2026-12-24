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
  /** Path under src/assets/photos, 3:4 portrait, face not shown. Empty = placeholder. */
  photo?: string;
}

/**
 * A photo in src/assets/photos, e.g. 'd8/reception.jpg'. Astro makes the light
 * versions (WebP, several widths) at build time; the build fails if the file is missing.
 */
export interface PhotoRef {
  src: string;
  /** Which part stays in view when the frame crops the photo (CSS object-position). */
  position?: string;
}

export interface SpacePhoto extends PhotoRef {
  /** Short label on the photo: Reception, Treatment room, Shower room. */
  caption: string;
  alt: string;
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
   * Live chat: the Website ID of the Crisp workspace that answers this spa (Crisp > Settings >
   * Workspace Settings > Setup & Integrations). Not a secret: Crisp shows it in the page. Each
   * spa has its own workspace because each has its own attendant, who must not see the other
   * spa's conversations (client's decision, 22 Dec 2026). The build fails if both use the same.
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
  /** Hero photo on this spa's page (4:5). Empty = placeholder. */
  photo?: PhotoRef;
  /** Photo on the location picker card (16:9): the reception (client's choice). Empty = `photo`. */
  pickerPhoto?: PhotoRef;
  /**
   * "Our Space" gallery, real rooms of THIS spa only (client's rule): the first one
   * is shown wide, the others in pairs. Empty = placeholders.
   */
  space: SpacePhoto[];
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
    // Crisp workspace "Kama Spa D08". Crisp suspended the account on 24 Dec 2026, so nobody can
    // answer; kept on while the site is not promoted (user's decision). TODO = WhatsApp mode.
    chat: { websiteId: 'cebedd28-4e6b-4075-aa98-b13086bb01a7' },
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
    photo: { src: 'd8/treatment-room.jpg', position: '35% 50%' },
    pickerPhoto: { src: 'd8/reception.jpg', position: '50% 40%' },
    space: [
      {
        src: 'd8/reception.jpg',
        position: '50% 45%',
        caption: 'Reception',
        alt: 'Reception at KAMA Spa Portobello, with terracotta walls and a midnight-navy feature wall',
      },
      {
        src: 'd8/treatment-room-2.jpg',
        position: '50% 45%',
        caption: 'Treatment room',
        alt: 'Treatment room at KAMA Spa Portobello, with a lit arched mirror and trailing greenery',
      },
      {
        src: 'd8/treatment-room-detail.jpg',
        caption: 'Treatment room',
        alt: 'Rolled towels, a diffuser and a candle in the treatment room at KAMA Spa Portobello',
      },
    ],
    pending: ['therapist names and photos', 'shower room photo (Our Space)'],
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
    phone: { display: '+353 83 375 8160', e164: '+353833758160' },
    whatsapp: {
      e164: '+353833758160',
      message: "Hello KAMA Spa St. Stephen's Green (Dublin 2), I'd like to book an appointment.",
    },
    // Crisp workspace "Kama Spa D02". Blocked by Crisp on 24 Dec 2026 (`blocked_website`), so the
    // chat button falls back to this spa's WhatsApp.
    chat: { websiteId: '7d5b961a-3bef-4a3a-a7f7-2aa8298d603c' },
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
    photo: { src: 'd2/treatment-room.jpg', position: '30% 50%' },
    pickerPhoto: { src: 'd2/reception.jpg', position: '50% 70%' },
    space: [
      {
        src: 'd2/reception.jpg',
        position: '50% 70%',
        caption: 'Reception',
        alt: "Reception lounge at KAMA Spa St. Stephen's Green, with a velvet armchair and warm lighting",
      },
      {
        src: 'd2/treatment-room.jpg',
        position: '95% 50%',
        caption: 'Treatment room',
        alt: "Treatment room at KAMA Spa St. Stephen's Green, with a lit arched mirror and a velvet chaise",
      },
      {
        src: 'd2/shower-room.jpg',
        position: '35% 50%',
        caption: 'Shower room',
        alt: "Shower room at KAMA Spa St. Stephen's Green, with a walk-in shower and twin basins",
      },
    ],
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

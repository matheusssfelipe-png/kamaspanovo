/**
 * Official treatment menu, in the client's own words (texts and prices of 22 Dec 2026).
 *
 * The client wants the menu to say plainly that these are sensual massages. Her notes in
 * [brackets] are kept as `note` / `menuNote` and shown smaller, in italics. One rule stays:
 * the site never says which sexual or intimate acts a price includes (Irish law forbids
 * advertising a service as prostitution); the client's sentence that did is left out on
 * purpose, and such details are discussed with the therapist in person.
 */

export interface TreatmentOption {
  minutes: 30 | 60;
  /** Euro, whole number. */
  price: number;
}

export interface Treatment {
  id: string;
  name: string;
  tagline?: string;
  description: string;
  /** The client's bracketed note under the description. */
  note?: string;
  options: TreatmentOption[];
}

export interface TreatmentCategory {
  id: string;
  name: string;
  intro?: string;
  treatments: Treatment[];
}

const prices = (thirty: number, sixty: number): TreatmentOption[] => [
  { minutes: 30, price: thirty },
  { minutes: 60, price: sixty },
];

const intimateNote =
  'Intimate touch is included and is optional – please discuss this with your therapist in person.';

/** Shown once at the top of the menu (the client wrote it under both categories). */
export const menuNote = {
  title: 'Personal Preferences & Intimate Touch',
  paragraphs: [
    'Our therapists begin each session wearing elegant silk robes, which may be removed during the treatment by mutual consent.',
    'To ensure a personalised experience, clients are encouraged to discuss their preferences regarding intimate touch directly, in person and in private with their therapist, always respecting mutual comfort, discretion and personal boundaries.',
  ],
};

export const treatmentMenu: TreatmentCategory[] = [
  {
    id: 'exclusive',
    name: 'Exclusive Massage Experiences',
    intro:
      'Discover a refined collection of sensual and erotic massage experiences, where the art of touch meets elegance, intimacy and deep relaxation. Each treatment is designed to awaken the senses in a private, sophisticated and welcoming environment.',
    treatments: [
      {
        id: 'signature-body-to-body',
        name: 'Signature Body-to-Body Massage',
        description:
          'An intimate and sensual massage combining flowing body-to-body movements with delicate manual techniques. A harmonious balance of touch, warmth and rhythm creates a deeply immersive experience of sensory relaxation.',
        note: intimateNote,
        options: prices(120, 150),
      },
      {
        id: 'japanese-nuru',
        name: 'Japanese Nuru Ritual',
        description:
          'Inspired by Japanese massage traditions, this distinctive erotic ritual is characterised by continuous, fluid body-to-body movements. A seamless combination of sensuality, warmth and graceful motion creates an exceptionally immersive and refined sensory experience.',
        note: intimateNote,
        options: prices(150, 200),
      },
      {
        id: 'four-hands-harmony',
        name: 'Four Hands Harmony',
        description:
          'An exclusive sensual massage performed by two therapists working in perfect harmony. Synchronised movements and complementary techniques create a heightened sensory experience, enveloping the body in warmth, rhythm and relaxation.',
        note: intimateNote,
        options: prices(240, 300),
      },
      {
        id: 'couples',
        name: 'Couples Massage',
        description:
          'Share a unique and relaxing experience together in a private and elegant environment. Designed for couples seeking quality time and relaxation, this treatment allows both guests to enjoy simultaneous massages performed by experienced therapists, creating moments of comfort, connection and well-being. Two therapists are reserved for you, in a private room with two massage tables.',
        note: intimateNote,
        options: prices(300, 400),
      },
      {
        id: 'female-to-female',
        name: 'Female-to-Female Signature Massage',
        description:
          'An intimate and refined sensual massage exclusively designed for women and performed by a female therapist. An experience that celebrates feminine sensuality, mindful touch and deep relaxation in a comfortable, respectful and private setting.',
        note: intimateNote,
        options: prices(140, 170),
      },
    ],
  },
  {
    id: 'wellness',
    name: 'Luxury Body & Wellness',
    intro:
      'A collection of luxurious body rituals that combine sensory indulgence, physical relaxation and exceptional personal care.',
    treatments: [
      {
        // Priced by the client on 22 Dec 2026; her description is still to come (this one is ours).
        id: 'relaxing',
        name: 'Relaxing Massage',
        description:
          'A soothing full-body massage with slow, flowing movements that melt away tension and leave body and mind deeply relaxed.',
        note: intimateNote,
        options: prices(120, 150),
      },
      {
        id: 'hot-stone',
        name: 'Hot Stone Relaxation Ritual',
        description:
          'A luxurious ritual combining the soothing warmth of heated stones with slow, flowing massage movements. Designed to release tension, awaken the senses and encourage profound relaxation through the interplay of warmth and touch.',
        note: intimateNote,
        options: prices(150, 170),
      },
      {
        id: 'full-body-renewal',
        name: 'Full Body Renewal Ritual',
        description:
          'An indulgent full-body treatment combining delicate exfoliation with deeply nourishing hydration. Gentle, attentive movements leave the skin beautifully soft, smooth and radiant, while creating a refined experience of sensory indulgence.',
        note: intimateNote,
        options: prices(150, 170),
      },
    ],
  },
];

export const formatPrice = (price: number) => `€${price}`;

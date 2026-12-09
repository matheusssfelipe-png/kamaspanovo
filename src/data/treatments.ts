/**
 * Official treatment menu, as approved by the client (names, categories,
 * 30/60-minute prices, descriptions). Descriptions stay discreet and neutral
 * on purpose: no product mentions (e.g. no gel for Nuru), no explicit wording.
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
  options: TreatmentOption[];
}

export interface TreatmentCategory {
  id: string;
  name: string;
  treatments: Treatment[];
}

const prices = (thirty: number, sixty: number): TreatmentOption[] => [
  { minutes: 30, price: thirty },
  { minutes: 60, price: sixty },
];

export const treatmentMenu: TreatmentCategory[] = [
  {
    id: 'exclusive',
    name: 'Exclusive Massage Experiences',
    treatments: [
      {
        id: 'signature-body-to-body',
        name: 'Signature Body-to-Body Massage',
        description:
          'A body-to-body massage offered in a private treatment setting. Please contact our team for further information about the techniques and treatment guidelines.',
        options: prices(100, 120),
      },
      {
        id: 'japanese-nuru',
        name: 'Japanese Nuru Ritual',
        description:
          'A Japanese-inspired massage distinguished by its flowing movements and distinctive technique, performed in a private and comfortable setting.',
        options: prices(150, 170),
      },
      {
        id: 'four-hands-harmony',
        name: 'Four Hands Harmony',
        description: 'A massage performed by two therapists using coordinated movements.',
        options: prices(200, 240),
      },
      {
        id: 'female-to-female',
        name: 'Female-to-Female Signature Massage',
        description:
          'A massage experience exclusively for female clients, performed by a female therapist.',
        options: prices(150, 170),
      },
    ],
  },
  {
    id: 'wellness',
    name: 'Luxury Body & Wellness Rituals',
    treatments: [
      {
        id: 'hot-stone',
        name: 'Hot Stone Relaxation Ritual',
        tagline: 'Warmth. Serenity. Renewal.',
        description:
          'Indulge in the comforting warmth of heated stones, combined with gentle massage techniques to ease muscular tension and encourage deep relaxation. A restorative ritual designed to bring a sense of calm to both body and mind.',
        options: prices(150, 170),
      },
      {
        id: 'full-body-renewal',
        name: 'Full Body Renewal Ritual',
        tagline: 'Full-body exfoliation and nourishing hydration.',
        description:
          'A luxurious full-body treatment combining gentle exfoliation with intensive hydration. Carefully selected products leave the skin feeling silky, smooth and beautifully nourished, restoring its natural radiance.',
        options: prices(150, 170),
      },
    ],
  },
];

export const formatPrice = (price: number) => `€${price}`;

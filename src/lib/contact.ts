import type { Location } from '../data/locations';

export const isPlaceholder = (value: string | undefined): boolean =>
  !value || value.trim() === '' || value.includes('TODO');

export const digitsOnly = (value: string) => value.replace(/\D/g, '');

export const telHref = (location: Location): string => `tel:${location.phone.e164}`;

export const whatsappHref = (location: Location, message = location.whatsapp.message): string =>
  `https://wa.me/${digitsOnly(location.whatsapp.e164)}?text=${encodeURIComponent(message)}`;

/**
 * GA4 / GTM event names agreed in the brief:
 * whatsapp_click_d8, whatsapp_click_d2, call_click_d8, call_click_d2.
 */
export const trackingEvent = (kind: 'whatsapp' | 'call', location: Location): string =>
  `${kind}_click_${location.id}`;

export const mapsSearchHref = (location: Location): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.mapQuery)}`;

export const mapsEmbedSrc = (location: Location): string =>
  `https://www.google.com/maps?q=${encodeURIComponent(location.mapQuery)}&output=embed`;

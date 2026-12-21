import type { Location } from '../data/locations';

export const isPlaceholder = (value: string | undefined): boolean =>
  !value || value.trim() === '' || value.includes('TODO');

export const digitsOnly = (value: string) => value.replace(/\D/g, '');

export const telHref = (location: Location): string => `tel:${location.phone.e164}`;

export const whatsappHref = (location: Location, message = location.whatsapp.message): string =>
  `https://wa.me/${digitsOnly(location.whatsapp.e164)}?text=${encodeURIComponent(message)}`;

/**
 * live    = this spa has a Crisp inbox connected (both spas share one)
 * preview = local development without an ID: shows the buttons, the chat itself is simulated
 * off     = published site without an ID: no chat button, WhatsApp keeps its place
 */
export const chatMode = (location: Location): 'live' | 'preview' | 'off' => {
  if (!isPlaceholder(location.chat.websiteId)) return 'live';
  return import.meta.env.DEV ? 'preview' : 'off';
};

/**
 * GA4 / GTM event names agreed in the brief:
 * whatsapp_click_d8, whatsapp_click_d2, call_click_d8, call_click_d2. Same pattern: chat_click_d8, chat_click_d2.
 */
export const trackingEvent = (kind: 'whatsapp' | 'call' | 'chat', location: Location): string =>
  `${kind}_click_${location.id}`;

export const mapsSearchHref = (location: Location): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.mapQuery)}`;

export const mapsEmbedSrc = (location: Location): string =>
  `https://www.google.com/maps?q=${encodeURIComponent(location.mapQuery)}&output=embed`;

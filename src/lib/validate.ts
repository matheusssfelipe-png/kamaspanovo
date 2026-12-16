import type { Location } from '../data/locations';
import { isPlaceholder } from './contact';
import { photoExists } from './photos';

/**
 * Runs at build time (from getStaticPaths). Stops the build if the two spas share a
 * slug, phone, WhatsApp number or chat inbox, if a rota names an unknown therapist or if a
 * photo file is missing. Warns
 * about data that is still a placeholder or waiting for the client's confirmation.
 */
export function validateLocations(locations: Location[]): void {
  const errors: string[] = [];
  const warnings: string[] = [];

  const seen = new Map<string, string>();
  const claim = (label: string, value: string, owner: string) => {
    if (isPlaceholder(value)) return;
    const key = `${label}:${value.replace(/\D/g, '') || value}`;
    const previous = seen.get(key);
    if (previous && previous !== owner) {
      errors.push(`${label} "${value}" is used by both ${previous} and ${owner}.`);
    }
    seen.set(key, owner);
  };

  const chats = new Map<string, string>();

  for (const location of locations) {
    const owner = `${location.name} (${location.id})`;
    claim('slug', location.slug, owner);
    claim('number', location.phone.e164, owner);
    claim('number', location.whatsapp.e164, owner);

    // Same golden rule as the numbers: a chat must reach its own spa's reception.
    const chat = location.chat.websiteId.trim().toLowerCase();
    if (!isPlaceholder(location.chat.websiteId)) {
      if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(chat)) {
        errors.push(`${owner}: chat.websiteId "${location.chat.websiteId}" is not a Crisp Website ID.`);
      }
      const previous = chats.get(chat);
      if (previous) errors.push(`Chat inbox "${chat}" is used by both ${previous} and ${owner}.`);
      chats.set(chat, owner);
    }

    const names = new Set(location.therapists.map((t) => t.name));
    for (const day of location.schedule) {
      for (const name of day.therapists) {
        if (!names.has(name)) errors.push(`${owner}: rota for ${day.date} names unknown therapist "${name}".`);
      }
    }

    const photos = [
      location.photo?.src,
      location.pickerPhoto?.src,
      ...location.space.map((photo) => photo.src),
      ...location.therapists.map((therapist) => therapist.photo),
    ].filter((src): src is string => Boolean(src));
    for (const src of photos) {
      if (!photoExists(src)) errors.push(`${owner}: photo "${src}" is not in src/assets/photos.`);
    }

    const placeholders = [
      ['phone', location.phone.e164],
      ['whatsapp', location.whatsapp.e164],
      ['address.street', location.address.street],
      ['live chat (Crisp Website ID)', location.chat.websiteId],
    ]
      .filter(([, value]) => isPlaceholder(value))
      .map(([key]) => key);

    const pending = [...placeholders, ...location.pending];
    if (pending.length) warnings.push(`${owner}: to confirm: ${pending.join('; ')}`);
  }

  for (const warning of warnings) console.warn(`[kama] ${warning}`);

  if (errors.length) {
    throw new Error(`[kama] Location data is inconsistent:\n- ${errors.join('\n- ')}`);
  }
}

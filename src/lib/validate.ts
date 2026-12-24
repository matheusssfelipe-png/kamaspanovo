import type { Location } from '../data/locations';
import { isPlaceholder } from './contact';
import { photoExists } from './photos';
import { THERAPIST_NAME } from './rota';

/**
 * Runs at build time (from getStaticPaths). Stops the build if the two spas share an
 * id, slug, phone or WhatsApp number or Crisp chat workspace, if a chat ID is malformed, if a therapist name is not a plain professional
 * name (no digits) or appears twice, if a rota names an unknown therapist or if a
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
  // Crisp Website IDs, compared whole (not digits only, as numbers are).
  const inboxes = new Map<string, string>();

  for (const location of locations) {
    const owner = `${location.name} (${location.id})`;
    // The id also labels each chat conversation ("Maria · D2"), so it must be unique.
    claim('id', location.id, owner);
    claim('slug', location.slug, owner);
    claim('number', location.phone.e164, owner);
    claim('number', location.whatsapp.e164, owner);

    // Each spa answers from its own Crisp workspace: its attendant must not see the other
    // spa's conversations (client's decision, 22 Dec 2026).
    const chat = location.chat.websiteId.trim().toLowerCase();
    if (!isPlaceholder(location.chat.websiteId)) {
      if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(chat)) {
        errors.push(`${owner}: chat.websiteId "${location.chat.websiteId}" is not a Crisp Website ID.`);
      }
      const other = inboxes.get(chat);
      if (other && other !== owner) {
        errors.push(`chat.websiteId "${location.chat.websiteId}" is used by both ${other} and ${owner}: each spa needs its own Crisp workspace.`);
      }
      inboxes.set(chat, owner);
    }

    // Placeholders share the name "Therapist"; real teams must not repeat a name.
    const names = new Set(location.therapists.map((t) => t.name));
    const real = location.therapists.filter((t) => t.name !== 'Therapist');
    if (new Set(real.map((t) => t.name)).size !== real.length) {
      errors.push(`${owner}: a therapist name appears twice in the team.`);
    }
    for (const { name } of location.therapists) {
      if (!THERAPIST_NAME.test(name)) {
        errors.push(`${owner}: therapist "${name}" is not a professional name (letters only, no numbers).`);
      }
    }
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

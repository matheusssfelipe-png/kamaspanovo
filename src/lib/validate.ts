import type { Location } from '../data/locations';
import { isPlaceholder } from './contact';

/**
 * Runs at build time (from getStaticPaths). Stops the build if the two spas share a
 * slug, phone or WhatsApp number, or if a rota names an unknown therapist. Warns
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

  for (const location of locations) {
    const owner = `${location.name} (${location.id})`;
    claim('slug', location.slug, owner);
    claim('number', location.phone.e164, owner);
    claim('number', location.whatsapp.e164, owner);

    const names = new Set(location.therapists.map((t) => t.name));
    for (const day of location.schedule) {
      for (const name of day.therapists) {
        if (!names.has(name)) errors.push(`${owner}: rota for ${day.date} names unknown therapist "${name}".`);
      }
    }

    const placeholders = [
      ['phone', location.phone.e164],
      ['whatsapp', location.whatsapp.e164],
      ['address.street', location.address.street],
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

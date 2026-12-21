/**
 * Site photos live in src/assets/photos/<spa>/ and are named by path in
 * src/data/locations.ts (e.g. 'd8/reception.jpg'). Astro turns each one into light
 * WebP files in several widths at build time, so the originals can stay full size.
 */
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/**/*.{jpg,jpeg,png,webp}', {
  eager: true,
});

const prefix = '../assets/photos/';

export function findPhoto(path: string): ImageMetadata | undefined {
  return files[prefix + path]?.default;
}

export function photoExists(path: string): boolean {
  return Boolean(findPhoto(path));
}

/** "Bella" -> "bella", "Ana Luísa" -> "ana-luisa": the file name of a therapist's portrait. */
export const photoSlug = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * A therapist's portrait, found by name: src/assets/photos/team/<name>.jpg (or .jpeg,
 * .png, .webp). The same photo serves both spas. None yet = the silhouette.
 */
export function findTeamPhoto(name: string): string | undefined {
  const slug = photoSlug(name);
  return ['jpg', 'jpeg', 'png', 'webp'].map((ext) => `team/${slug}.${ext}`).find(photoExists);
}

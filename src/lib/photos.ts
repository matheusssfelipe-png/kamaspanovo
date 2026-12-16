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

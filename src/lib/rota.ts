/**
 * Therapist rota from the client's Google Sheet (scripts/rota-sheet/Code.gs).
 *
 * The sheet's Apps Script serves a small JSON feed (a Web App). The site reads it at
 * BUILD time only: pages stay static and fast, and the visitor's browser works out
 * "today" in Dublin. The sheet starts a new build (Vercel deploy hook) when it changes.
 *
 * Fail closed: if the feed cannot be read or reports an error, the build stops and
 * Vercel keeps the last good version online. The site never shows a wrong rota.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import type { Location, LocationId, ScheduleDay } from '../data/locations';
import { site } from '../data/site';
import { findTeamPhoto } from './photos';

export interface RotaFeed {
  updated: string;
  spas: Record<LocationId, { team: string[]; days: ScheduleDay[] }>;
}

/**
 * Professional names only: letters, spaces, apostrophes, dots and hyphens, up to 30.
 * No digits or @, so a phone number or an email typed by mistake never reaches the site.
 * Same rule as NAME_RULE in scripts/rota-sheet/Code.gs.
 */
export const THERAPIST_NAME = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'’-]{0,29}$/;

/** Most therapists on one day at one spa (the sheet has 2 columns for D8 and 3 for D2). */
const MAX_PER_DAY = 6;
/** How far ahead the site keeps days (the booking form shows 14). */
const DAYS_AHEAD = 90;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** KAMA_ROTA_URL overrides the sheet (a file: URL for tests); "off" ignores the sheet. */
const source = (): string => {
  const override = process.env.KAMA_ROTA_URL?.trim();
  if (override === 'off') return '';
  return override || site.rotaFeedUrl;
};

const dublinToday = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin' }).format(new Date());

const addDays = (iso: string, days: number): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

async function download(url: string): Promise<unknown> {
  if (url.startsWith('file:')) return JSON.parse(await readFile(fileURLToPath(url), 'utf8'));

  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      // The Apps Script URL redirects to googleusercontent.com; fetch follows it.
      const response = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'follow' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  throw new Error(`could not read the rota sheet (${String(lastError)})`);
}

/** Checks the feed strictly; any problem is an error, never a silent fix. */
export function parseRota(raw: unknown, today = dublinToday()): RotaFeed {
  const errors: string[] = [];
  const feed = raw as {
    ok?: boolean;
    errors?: unknown;
    updated?: unknown;
    spas?: Record<string, { team?: unknown; days?: unknown }>;
  };

  if (!feed || typeof feed !== 'object') throw new Error('the rota feed is not JSON.');
  if (feed.ok === false) {
    const reasons = Array.isArray(feed.errors) ? feed.errors.map(String) : ['unknown error'];
    throw new Error(`the rota sheet has errors:\n  - ${reasons.join('\n  - ')}`);
  }

  const first = addDays(today, -1); // a day back, in case the build and Dublin disagree on "today"
  const last = addDays(today, DAYS_AHEAD);
  const spas = {} as RotaFeed['spas'];

  for (const id of ['d8', 'd2'] as const) {
    const spa = feed.spas?.[id];
    const team = Array.isArray(spa?.team) ? spa.team : null;
    const days = Array.isArray(spa?.days) ? spa.days : null;
    if (!team || !days) {
      errors.push(`${id}: missing team or days.`);
      continue;
    }

    const names = new Set<string>();
    for (const name of team) {
      if (typeof name !== 'string' || !THERAPIST_NAME.test(name)) {
        errors.push(`${id}: "${String(name)}" is not a professional name (letters only, up to 30).`);
      } else if (names.has(name)) {
        errors.push(`${id}: "${name}" is listed twice in the team.`);
      } else {
        names.add(name);
      }
    }

    const seen = new Set<string>();
    const kept: ScheduleDay[] = [];
    for (const day of days as { date?: unknown; therapists?: unknown }[]) {
      const date = typeof day?.date === 'string' ? day.date : '';
      const who = Array.isArray(day?.therapists) ? day.therapists : null;
      if (!ISO_DATE.test(date) || !who) {
        errors.push(`${id}: a rota day is malformed (${JSON.stringify(day)}).`);
        continue;
      }
      if (seen.has(date)) errors.push(`${id}: ${date} appears twice.`);
      seen.add(date);
      // Past days may name someone who has since left: they never reach the site.
      if (date < first || date > last) continue;
      if (who.length > MAX_PER_DAY) errors.push(`${id}: ${date} has more than ${MAX_PER_DAY} therapists.`);
      if (new Set(who).size !== who.length) errors.push(`${id}: ${date} names the same therapist twice.`);
      for (const name of who) {
        if (typeof name !== 'string' || !names.has(name)) {
          errors.push(`${id}: ${date} names "${String(name)}", who is not on this spa's team.`);
        }
      }
      if (who.length) kept.push({ date, therapists: who as string[] });
    }

    spas[id] = { team: [...names], days: kept.sort((a, b) => a.date.localeCompare(b.date)) };
  }

  // Most therapists work at both spas, but one person cannot be in both on the same day.
  if (spas.d8 && spas.d2) {
    const atD2 = new Map(spas.d2.days.map((day) => [day.date, new Set(day.therapists)]));
    for (const day of spas.d8.days) {
      for (const name of day.therapists) {
        if (atD2.get(day.date)?.has(name)) errors.push(`${day.date}: "${name}" is on the rota at both spas.`);
      }
    }
  }

  if (errors.length) throw new Error(`the rota feed is inconsistent:\n  - ${errors.join('\n  - ')}`);
  return { updated: typeof feed.updated === 'string' ? feed.updated : '', spas };
}

let cached: Promise<RotaFeed | null> | undefined;

/**
 * The rota for both spas, or null when no sheet is connected. Read once per build.
 * In a build any failure stops the build; in `astro dev` it only warns.
 */
export function loadRota(): Promise<RotaFeed | null> {
  cached ??= (async () => {
    const url = source();
    if (!url) return null;
    try {
      const feed = parseRota(await download(url));
      const summary = (['d8', 'd2'] as const)
        .map((id) => `${id} ${feed.spas[id].team.length} therapists, ${feed.spas[id].days.length} days`)
        .join('; ');
      console.info(`[kama] rota sheet read (${summary}; updated ${feed.updated || 'unknown'}).`);
      return feed;
    } catch (error) {
      const message = `[kama] Rota: ${(error as Error).message}`;
      if (import.meta.env.DEV) {
        console.warn(`${message}\n[kama] Showing the therapists from locations.ts instead.`);
        return null;
      }
      throw new Error(`${message}\nThe build stops so the site keeps its last good rota.`);
    }
  })();
  return cached;
}

/**
 * This spa with its team and days from the sheet. Without a sheet, or with no one on
 * this spa's team yet, the spa keeps what locations.ts says (placeholders).
 */
export function withRota(location: Location, feed: RotaFeed | null): Location {
  const spa = feed?.spas[location.id];
  if (!spa || spa.team.length === 0) return location;

  const therapists = spa.team.map((name) => ({ name, photo: findTeamPhoto(name) }));
  const missing = therapists.filter((t) => !t.photo).map((t) => t.name);
  const pending = location.pending.filter((item) => !item.startsWith('therapist names'));
  if (missing.length) pending.push(`therapist photos (src/assets/photos/team/): ${missing.join(', ')}`);

  return { ...location, therapists, schedule: spa.days, pending };
}

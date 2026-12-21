## Project rules (Kama Spa)

- Two spas, two separate booking lines, no central number. Phone/WhatsApp numbers live only in
  `src/data/locations.ts`, and each number may appear only on its own spa's page. Never put a
  number on the location picker, the footer or the "other spa" link. `src/lib/validate.ts` fails
  the build if both spas share a number: do not weaken it.
- Live chat is the one exception to that separation: one person answers both spas, so both share
  one Crisp inbox (`KAMA_INBOX` in `locations.ts`, client's decision 2026-12-18). Every
  conversation must say which spa page it came from (name "Maria · D2", segment, `spa` data in
  `LiveChat.astro`): keep that labelling. Crisp loads only when the visitor opens the chat (or
  wrote in the last 7 days); never load it on page view. If it fails, offer that same spa's WhatsApp.
- Spa page URLs (`/dublin-8-portobello`, `/dublin-2-stephens-green`) are linked from each Google
  Business Profile. Do not rename them.
- Site copy is English (en-IE, British spelling). Keep the tone discreet and premium: no explicit
  wording (the menu deliberately avoids describing technique). Therapist photos must stay discreet
  and elegant, never sexualised, and never show faces.
- Brand: use only the palette tokens in `src/styles/global.css` (Midnight Navy, Terracotta,
  Antique Gold, Warm Ivory, Dark Cocoa); WhatsApp green is the one deliberate exception. Titles in
  Cormorant Garamond, text in Montserrat, both self-hosted via Fontsource.
- Photos: originals in `src/assets/photos/<spa>/`, named in `locations.ts`; always through
  `Photo.astro` (Astro makes the sizes). A spa page shows only that spa's own rooms. AI-touched
  photos are allowed only if layout and colours match the real room.
- Therapist rota: the client's Google Sheet (`scripts/rota-sheet/Code.gs`) is the source; the
  site reads it at build time only (`src/lib/rota.ts`), never on page view, and the browser works
  out "today" in Dublin. Both sides refuse names with digits or @ and therapists from the other
  spa; a bad rota fails the build so the last good one stays live. The Vercel deploy hook URL
  never goes into git. Portraits: `src/assets/photos/team/<name>.jpg`.
- Privacy: show the street name only, never a house number or Eircode (the full address is given
  after confirmation). The booking form stores nothing; it only opens the spa's own WhatsApp.
- Keep the site static and light (Google Ads landing pages): no client framework unless needed.
  New below-the-fold sections get the `defer-render` class; no `backdrop-blur` or filters on fixed
  elements. Link preview cards (`public/og/`) never show a phone number.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

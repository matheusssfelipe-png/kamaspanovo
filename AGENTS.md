## Project rules (Kama Spa)

- Two spas, two separate booking lines, no central number. Phone/WhatsApp numbers live only in
  `src/data/locations.ts`, and each number may appear only on its own spa's page. Never put a
  number on the location picker, the footer or the "other spa" link. `src/lib/validate.ts` fails
  the build if both spas share a number: do not weaken it.
- Live chat: on 2026-12-24 Crisp suspended the owner's account and blocked the D02 workspace
  (`blocked_website`), so nobody can answer it (D2's chat button falls back to its WhatsApp; D8
  still opens a chat nobody reads). The user chose to leave it like that for now because the site
  is not promoted yet. Before any ad, Google profile or other link sends visitors here, replace
  the chat or set both `chat.websiteId` to `TODO` (WhatsApp mode, no Crisp request at all), and
  check first that any new provider accepts this kind of business.
  The chat is separated: each spa has its own Crisp workspace ("Kama Spa D08", "Kama Spa
  D02"; `chat.websiteId` in `locations.ts`) because each has its own attendant, who must not see
  the other spa's conversations (client's decision 2026-12-22, replacing the shared inbox of
  2026-12-18). Never point both spas at one workspace: `validate.ts` fails the build if they share
  one. Every conversation still says which spa page it came from (name "Maria · D2", segment,
  `spa` data in `LiveChat.astro`): keep that labelling. Crisp loads only when the visitor opens the chat (or
  wrote in the last 7 days); never load it on page view. If it fails, offer that same spa's WhatsApp.
  The automatic greeting (spa + "which day and time?") uses Crisp `message:show`, which Crisp
  stores in the conversation despite "local" in its name: show it once per Crisp session and spa,
  only after the name/phone form. A pre-filled message (`message:text`) only takes once the chatbox
  is open.
- Spa page URLs (`/dublin-8-portobello`, `/dublin-2-stephens-green`) are linked from each Google
  Business Profile. Do not rename them.
- Site copy is English (en-IE, British spelling). Premium tone. Since 2026-12-22 the client wants
  the site to say plainly what the spas are: "Sensual & Tantric Massage Parlour" (`site.category`,
  under the spa name in the header and on the picker) and her own menu texts with [bracketed]
  notes (smaller, italic, terracotta). One hard rule: never state which sexual or genital acts a
  price includes (Irish law forbids advertising a service as prostitution: Criminal Justice
  (Public Order) Act 1994, s.23); her sentence that did so was removed at the user's request.
  Therapist photos must stay discreet and elegant, never sexualised, and never show faces.
- Brand: use only the palette tokens in `src/styles/global.css` (Midnight Navy, Terracotta,
  Antique Gold, Warm Ivory, Dark Cocoa); WhatsApp green is the one deliberate exception (WhatsApp,
  and the mobile Chat button, client's request).
- Spa page layout (client, 2026-12-22): it opens on Today's Team / This Week (book straight away),
  then treatments, the whole team, about KAMA, the space, visit, booking form, FAQ. Mobile bar:
  Chat (green) and Call us (gold), WhatsApp only as a small icon; the floating gold "Easybook"
  button pulses on every screen (its × only stops the pulse). Titles in
  Cormorant Garamond, text in Montserrat, both self-hosted via Fontsource.
- Photos: originals in `src/assets/photos/<spa>/`, named in `locations.ts`; always through
  `Photo.astro` (Astro makes the sizes). A spa page shows only that spa's own rooms. AI-touched
  photos are allowed only if layout and colours match the real room.
- Therapist rota: the client's Google Sheet (`scripts/rota-sheet/Code.gs`) is the source; the
  site reads it at build time only (`src/lib/rota.ts`), never on page view, and the browser works
  out "today" in Dublin. Both sides refuse names with digits or @ and therapists from the other
  spa; a bad rota fails the build so the last good one stays live. The Vercel deploy hook URL
  never goes into git. Portraits: `src/assets/photos/team/<name>.jpg`.
  The Drive connector can only read the sheet. To fill a fortnight from the client's picture,
  or to add or switch off a therapist, POST it to the Web App (`scripts/rota-sheet/Write.gs`, key `ROTA_WRITE_KEY` in `.env.local`);
  never type it into `locations.ts`. `WRITE_KEY` stays empty in git.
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

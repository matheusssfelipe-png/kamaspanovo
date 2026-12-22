export const site = {
  name: 'KAMA Spa',
  descriptor: 'Boutique Massage Spa',
  /** What the spas are, in the client's words (22 Dec 2026): under each spa's name, always in view. */
  category: 'Sensual & Tantric Massage Parlour',
  tagline: 'The Art of Touch.',
  subline: 'Awaken your senses. Escape the ordinary.',
  city: 'Dublin',
  description:
    "KAMA Spa, a boutique massage spa in Dublin: Portobello (Dublin 8) and St. Stephen's Green (Dublin 2). Choose your spa and book directly with its own team.",
  /** Where "No, leave" on the age gate sends the visitor. */
  ageGateExitUrl: 'https://www.google.com',
  /**
   * Web App URL of the rota sheet's Apps Script (scripts/rota-sheet/Code.gs), ending in /exec.
   * It only serves professional names and dates, which the site shows anyway: not a secret.
   * Empty = no sheet: therapists and rota come from locations.ts.
   */
  rotaFeedUrl:
    'https://script.google.com/macros/s/AKfycbz2WddP2hCUN5vKnjj1iZqcbpDrrPAzKQfsmOnQxI3QfxxJqOg0-SlAa2jggY9UcMuwMA/exec',
};

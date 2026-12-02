/** WCAG contrast, computed from Tailwind's own palette.
 *
 *  Axe checks contrast in a real browser and cannot in jsdom, which has no
 *  layout and no computed styles — it reports the rule *incomplete*, and a
 *  green axe run says nothing about whether the text is readable. That left
 *  the one WCAG criterion this project most obviously owes, on a tool aimed at
 *  people who are not being well served by anything else, resting on nobody
 *  having checked.
 *
 *  The palette is read from `tailwindcss/theme.css` rather than transcribed,
 *  so the numbers are the ones that ship. Tailwind v4 states them in oklch, so
 *  they are converted here.
 */

/** One `oklch(L% C H)` triple as Tailwind writes it. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

const TOKEN = /--color-([a-z]+)-(\d+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/g;

/** Every `--color-<name>-<shade>` in a Tailwind theme stylesheet. */
export function parsePalette(css: string): Record<string, Oklch> {
  const out: Record<string, Oklch> = {};
  for (const m of css.matchAll(TOKEN)) {
    out[`${m[1]}-${m[2]}`] = { l: Number(m[3]) / 100, c: Number(m[4]), h: Number(m[5]) };
  }
  return out;
}

/** oklch to linear sRGB, by the Oklab matrices in the colour spec. */
export function oklchToLinearSrgb({ l, c, h }: Oklch): [number, number, number] {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const L = l_ ** 3;
  const M = m_ ** 3;
  const S = s_ ** 3;

  return [
    +4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

/** WCAG relative luminance. Linear sRGB already, so no gamma step. */
export function luminance(colour: Oklch): number {
  const [r, g, b] = oklchToLinearSrgb(colour).map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG 2.1 contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: Oklch, b: Oklch): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG AA: 4.5 for body text, 3.0 for large text and UI components. */
export const AA_BODY = 4.5;
export const AA_LARGE = 3.0;

/** One `--color-<semantic>: var(--color-<target>)` alias as `index.css` writes
 *  it, e.g. `body` -> `slate-700`.
 *
 *  The theme names colours semantically and resolves every one of them onto a
 *  Tailwind palette entry. Parsing the aliases rather than restating them is
 *  what lets the contrast suite assert on the names the components actually
 *  use: a component says `text-body`, and the pair that gets measured is
 *  whichever shade `--color-body` currently points at. Repointing it to a
 *  lighter shade therefore fails this suite instead of failing a reader.
 */
const ALIAS =
  /--color-([a-z][a-z-]*):\s*(?:var\(--color-([a-z]+(?:-\d+)?)\)|(#[0-9a-fA-F]{6})\b)/g;

/** Aliases resolve to a palette name (`slate-700`) or, for a design token the
 *  palette has no entry for, a `#rrggbb` literal the suite converts itself. */
export function parseSemanticAliases(css: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of css.matchAll(ALIAS)) {
    out[m[1]] = m[2] ?? m[3].toLowerCase();
  }
  return out;
}

/** `#rrggbb` to oklch, by the inverse of the Oklab matrices above. */
export function hexToOklch(hex: string): Oklch {
  const lin = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = lin;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h };
}

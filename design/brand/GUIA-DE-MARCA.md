# Clara: brand guide (v1)

**Lema:** Entiende antes de actuar. · **EN:** Understand before you act.

## Logo: "Mensaje resaltado"

A message bubble with one line marked like a highlighter: Clara reads the message with you and marks the warning sign before you act. The violet line is the only colour in the symbol.

| File | Use |
|---|---|
| `clara-horizontal.svg` | Default lockup (app header, documents) |
| `clara-stacked.svg` | Square spaces (cover slides, social) |
| `clara-symbol.svg` | Symbol alone, 33 px and above (white interior, works on any background) |
| `clara-symbol-small.svg` | 32 px and below: heavier outline, no thin lines |
| `clara-horizontal-reversed.svg` | On violet or ink backgrounds |
| `lockups/*-black / -white / -mono-6d28d9` | One-colour versions |
| `web/` | favicon.ico/svg, PNG icons, apple-touch, maskable, `site.webmanifest`, `head-snippet.html` |

- **Clear space:** the height of the highlighted line on every side.
- **Minimum size:** symbol 16 px using the small cut; horizontal lockup 96 px wide.
- **Do not:** recolour the bubble violet, use signal colours (terracotta, amber, olive) in the logo, add shields or locks, or apply shadows or gradients.
- The wordmark uses Noto Serif Bold Italic, converted to outlines.

## Colour

| Token | HEX | Use | Contrast |
|---|---|---|---|
| Violeta Clara | `#6D28D9` | Primary actions, brand | white text 7.1:1 |
| Violeta noche | `#4C1D95` | Hover, focus, pressed | on lino ~10:1 |
| Lavanda | `#EFE9FB` | Soft backgrounds, help panels | violeta noche 9.2:1 |
| Tinta | `#1C1917` | Main text | on lino 16:1 |
| Lino | `#F8F5EE` | Page background | |
| Papel | `#FFFDF8` | Sheets and cards | |
| Piedra | `#57534E` | Secondary text | on lino 7.0:1 |
| Borde | `#78716C` | Control borders only | 4.4:1, not for small text |

**Signals** (always icon + word + distinct border/fill, never colour alone, using petrol-teal instead of green to avoid red-green colour-vision collision): Peligro `#B91C1C` (triangle), Cuidado `#78350F` on `#FEF3C7` with `#B45309` border (magnifier), Trámite habitual `#0E5A6D` on `#EEF7F8` (check).

**Rule:** violet is reserved for actions and brand; signal colours are reserved for signals. A button is never mistaken for an alert.

## Type

Noto Serif for headings (logo: italic 700) and Noto Sans for body, buttons and labels, with an 18 px base. Controls are at least 48 px.

## High-contrast theme ("Alto contraste", RNF-02)

The theme uses yellow on black, as `PRODUCT.md` specifies, for users who are dazzled by bright screens: background `#000000`, text `#FFFFFF`, and 2–3 px white borders, with no textures or shadows.

- **Buttons:** primary buttons are `#FACC15` with black text; secondary buttons are black with a white border; all button and toolbar labels are underlined.
- **Focus:** a 4 px yellow outline with a 5 px offset.
- **Signals:** light tones over `#000000` with distinct border weights (never solid `#FACC15` fill so alerts are never mistaken for buttons), still icon + word: Peligro `#FCA5A5` (`4px double`), Cuidado `#FDE68A` (`2px solid`), Trámite habitual `#7DD3FC` (`1.5px solid`).
- **Logo:** reversed version (white bubble and lines, `#C4B5FD` highlighted line).

Violet is not used for actions in this mode, because it lacks contrast on black. Mockups live locally in `.impeccable/mocks/decision/v5-hc-*.png` (not versioned).

## Open items

- Near-miss angle warnings on the wordmark come from the italic glyph slant (expected).

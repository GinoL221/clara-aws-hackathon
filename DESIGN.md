---
name: Clara
description: Understand before you act — an accessible, result-first two-screen guide that reads suspicious messages with you.
colors:
  brand: "#6d28d9"
  brand-strong: "#4c1d95"
  on-brand: "#ffffff"
  lavender: "#efe9fb"
  ink: "#1c1917"
  body: "#292524"
  stone: "#57534e"
  linen: "#f8f5ee"
  paper: "#fffdf8"
  surface: "#ffffff"
  bubble: "#f2eee6"
  border: "#78716c"
  hairline: "#e2dacb"
  rule: "#d6cfc1"
  risk-high: "#b91c1c"
  risk-high-soft: "#fef2f2"
  risk-medium: "#78350f"
  risk-medium-border: "#b45309"
  risk-medium-bg: "#fef3c7"
  risk-low: "#0e5a6d"
  risk-low-soft: "#eef7f8"
  hc-background: "#000000"
  hc-text: "#ffffff"
  hc-accent: "#facc15"
  hc-risk-high: "#fca5a5"
  hc-risk-medium: "#fde68a"
  hc-risk-low: "#7dd3fc"
typography:
  headline:
    fontFamily: "Noto Serif, DejaVu Serif, Georgia, serif"
    fontSize: "2.15rem"
    fontWeight: 700
    lineHeight: 1.16
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Noto Sans, Liberation Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Noto Sans, Liberation Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.25
rounded:
  sheet: "0.35rem"
  button: "0.55rem"
  pill: "999px"
spacing:
  control-min: "3rem"
  button-min: "3.15rem"
  sheet-padding: "2rem 2.75rem"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0.75rem 1.35rem"
    height: "3.15rem"
  button-primary-hover:
    backgroundColor: "{colors.brand-strong}"
    textColor: "{colors.on-brand}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0.75rem 1.35rem"
    height: "3.15rem"
  button-secondary-hover:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.ink}"
  toolbar-toggle:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "3rem"
  toolbar-toggle-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.body}"
    rounded: "{rounded.sheet}"
    padding: "2rem 2.75rem"
---

# Design System: Clara

## Overview

**Creative North Star: "The Warm Linen Reading Desk"**

Clara feels like sitting at a kitchen table with someone patient who reads the paper with you. Each screen is a single sheet of warm paper resting on a linen desk: one task, one heading, one clear next action. The violet highlighter is the only saturated voice in the default theme. It marks the thing to act on, the same way the logo's highlighted line marks the warning sign in a message.

The system serves older adults, people with low vision and people with little digital experience, so legibility outranks decoration everywhere. Text starts at an 18px root and grows in three steps. Every control is at least 48px, and focus is always visible. A full black/yellow high-contrast theme replaces, rather than tints, the warm palette (RNF-02).

**Key Characteristics:**
- One sheet per screen, centred on a textured linen background.
- A single violet accent reserved for primary actions and the brand mark.
- Serif headlines for warmth, sans-serif body for reading.
- Risk is always shown with colour, an icon and a word together, never colour alone.
- A complete black/yellow high-contrast theme with shadows and textures removed.

## Colors

A warm, low-glare paper palette with one violet accent and three earthy risk signals.

### Primary
- **Highlighter Violet** (brand): primary buttons and the logo's highlighted line. It is the only saturated colour in the default theme.
- **Deep Ink Violet** (brand-strong): hover state of primary actions, the pressed secondary button and the focus ring.
- **Pale Lavender** (lavender): hover wash on secondary buttons and soft selected backgrounds.

### Neutral
- **Linen Desk** (linen): page background, overlaid with a fine woven texture.
- **Warm Paper** (paper): the reading sheet and toolbar controls.
- **Pure Surface** (surface): inner cards that sit on the sheet.
- **Message Bubble** (bubble): the quoted message being analysed.
- **Walnut Ink** (ink): headings and pressed toggles.
- **Body Umber** (body): running text.
- **Stone Grey** (stone): secondary text, margin kickers and captions.
- **Warm Border** (border): control outlines only.
- **Hairline** (hairline) and **Ruled Line** (rule): sheet edges, dividers and ruled-paper lines.

### Risk signals
- **Crimson Alert** (`risk-high: #b91c1c`, on `risk-high-soft: #fef2f2`): high-risk verdict ("Peligro" / "Danger") and urgent recovery accent.
- **Amber Caution** (`risk-medium: #78350f` text, `risk-medium-border: #b45309` border, on `risk-medium-bg: #fef3c7`): medium-risk verdict ("Cuidado" / "Caution").
- **Petrol Safe** (`risk-low: #0e5a6d`, on `risk-low-soft: #eef7f8`): routine-matter verdict ("Trámite habitual" / "Routine matter"), chosen to avoid red-green colour-vision collision.

### High-contrast theme
- **Night Black** (hc-background) and **Chalk White** (hc-text) replace every neutral.
- **Signal Yellow** (hc-accent) replaces the violet: primary buttons with black text and a 4px focus ring (5px offset).
- **Coral, Butter and Sky** (hc-risk-high, hc-risk-medium, hc-risk-low) replace the three risk signals on `#000000` backgrounds with distinct border weights so non-interactive alerts are never mistaken for primary buttons.

### Named Rules
**The One Highlighter Rule.** Violet marks only the next action or the brand. Never use it for decoration, body text or large fills.

**The Never Colour Alone Rule.** A risk level always pairs its colour with an icon and a written word ("Peligro" / "Danger", "Cuidado" / "Caution", "Trámite habitual" / "Routine matter"), and differs across at least two non-colour channels.

**The Replace, Don't Tint Rule.** High contrast swaps the whole palette to black/yellow. It never just darkens the warm theme.

## Typography

**Display Font:** Noto Serif (with DejaVu Serif, Georgia)
**Body Font:** Noto Sans (with Liberation Sans, system-ui)

**Character:** A bookish serif gives headings the warmth of printed letters. A humanist sans keeps long explanations easy to scan for low-vision readers.

### Hierarchy
- **Headline** (700, 2.15rem, 1.16): the single `h1` of each sheet, which also receives focus when the screen changes. Grows to 2.35rem on wide desk layouts.
- **Body** (400, 1rem, 1.55): explanations, steps and the action plan.
- **Label** (700, 1rem, 1.25): buttons, field labels and toolbar controls.

### Named Rules
**The Three-Step Root Rule.** All sizes are in `rem`. The root is 18px, 20px or 22px (`A−` / `A+`), and the layout must reflow at 360px wide with no horizontal scroll at the largest step.

## Layout

A centred single-column reading sheet (max 58rem) on the linen desk on both Home and Result screens, collapsing padding below 640px without side margin notes or decorative columns. The journey runs in two calm screens along one vertical axis: Home (benefit-first heading, choose/drop photo or paste text, trust notice, and a quiet editorial list of fictional practice examples below) and Result (verdict first, urgent recovery if applicable, practical actions, optional `medium`-only context question, collapsible evidence/help, audio playback, and clean print/copy/share export), anchored by a sober `<footer>` landmark (`max 58rem`).

## Elevation & Depth

Depth is soft and physical: paper resting on a desk, not floating cards. The sheet casts a long, low, warm shadow, inner cards a smaller one, and slips (notes) a slightly lifted one. High contrast removes every shadow and texture.

### Shadow Vocabulary
- **Sheet** (`0 1px 0 #e7e0d2, 0 18px 40px -20px rgba(80, 60, 30, 0.35)`): the main reading sheet.
- **Card** (`0 8px 18px -14px rgba(80, 60, 30, 0.4)`): cards on the sheet.
- **Slip** (`0 10px 24px -18px rgba(60, 40, 20, 0.5)`): margin notes and slips.

## Shapes

Gently softened, never bubbly. The sheet has a barely-there corner (0.35rem). Buttons have a friendly but firm corner (0.55rem). Toolbar toggles and the language switch are full pills (999px). The quoted message uses a speech-bubble corner that is tight on one side.

## Components

### Buttons
- **Shape:** softened rectangle (0.55rem), at least 3.15rem tall, 2px border.
- **Primary:** Highlighter Violet with white bold text. Hover darkens to Deep Ink Violet over 140ms.
- **Secondary:** Warm Paper with an ink border. Hover washes with Pale Lavender. Pressed or active fills with Deep Ink Violet.
- **Subtle:** Warm Paper with a 1.5px warm border, used for low-emphasis actions.
- **Focus:** a 3px Deep Ink Violet outline offset by 3px (4px yellow with 5px offset in high contrast), applied to all controls including `<summary>`.

### Cards / Containers
- **Corner Style:** 0.35rem.
- **Background:** Warm Paper on the linen desk; Pure Surface for nested cards.
- **Shadow Strategy:** Sheet, Card or Slip shadows from Elevation & Depth.
- **Border:** 1px hairline.
- **Internal Padding:** 2rem 2.75rem (2.5rem 3rem on the desk grid).

### Navigation
- **Header toolbar:** pill toggles at least 3rem tall for language (ES / EN), high contrast and `A−` / `A+`. Each group is a labelled `role="group"`, and the selected option uses `aria-pressed` with an ink fill and paper text.
- **Audio speed:** voice speed (`0,8×` / `1×` / `1,25×`) sits directly beside `"Escuchar la guía"` on the Result screen with an explicit label, keeping the top bar focused.
- **Result return:** a top `"Volver al inicio"` button and bottom `"Revisar otro mensaje"` button return to Home cleanly (synced with in-memory browser history).
- **Footer landmark:** a sober `<footer>` below `<main>` (without a multi-link navbar) holds a collapsible 3-step `"Cómo usar Clara"` guide, a factual privacy summary (no AWS retention claims), `footerDisclaimer`, and a `"Volver arriba"` anchor to `#main-heading`.

### Risk bands, practice samples, and recovery guidance
The Home screen keeps practice samples as a single calm editorial list (title, short summary, and `"Abrir ejemplo"` / `"Open sample"` arrow CTA) without pre-result traffic-light badges or competing icon circles.

On the Result screen, the verdict uses a non-interactive band, not a pill or button (`Peligro` / `Cuidado` / `Trámite habitual` in ES, `Danger` / `Caution` / `Routine matter` in EN). Each level differs in colour and at least two non-colour channels: high uses a filled `#b91c1c` band with white text and warning triangle, medium an amber `#fef3c7` tint with `#78350f` text, a `2px` `#b45309` border and magnifier, and low a colorblind-safe ice-teal `#eef7f8` surface with petrol-teal `#0e5a6d` text, a `1px` border and circled check. Each includes a visible signal word and cautious explanation; low risk is not a guarantee of safety.

In the black/yellow high-contrast theme, bands never use the `#facc15` solid button fill: high uses `#000000` background with `#fca5a5` text and a `4px double` border, medium uses `#000000` with `#fde68a` text and a `2px solid` border, and low uses `#000000` with sky `#7dd3fc` text and a `1.5px solid` border. In forced colours, system colours replace fills and the bands retain distinct border weights/styles and icons. Never rely on colour alone, and keep text at least 4.5:1 and essential graphics at least 3:1 against their surfaces.

For high and medium results, a prominent recovery section appears immediately after the verdict and before general steps or export, framed with a risk-matched border/header tint (`#fef2f2`/`#b91c1c` on high, `#fef3c7`/`#b45309` on medium; `#000000` + white/yellow border in high contrast). Its separate paths cover only opening the link, sharing credentials, and paying or sharing card details; recommend bank contact for the last case rather than blanket card blocking. It is static content, not an assertive live alert.

## Do's and Don'ts

### Do:
- **Do** keep exactly one `h1` per screen and move focus to it on every stage change.
- **Do** keep every interactive target at least 48px (3rem) in both dimensions.
- **Do** size type and spacing in `rem` so `A−` / `A+` scales the whole sheet.
- **Do** pair every risk colour with an icon and a written word.
- **Do** honour `prefers-reduced-motion`; transitions stay at 140ms colour or border changes.

### Don't:
- **Don't** use violet for decoration, body text or large background fills.
- **Don't** convey risk, state or selection through colour alone.
- **Don't** keep warm shadows, textures or violet inside the high-contrast theme.
- **Don't** put more than one task or decision on a single screen.
- **Don't** introduce fixed `px` font sizes or controls smaller than 3rem.

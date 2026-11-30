---
name: Sekaidle
description: A daily Project Sekai guessing game with neutral surfaces, semantic accent colors, and first-class light and dark themes.
colors:
  page: "oklch(0.972 0.008 275)"
  surface: "oklch(1 0 0)"
  surface-raised: "oklch(0.952 0.012 275)"
  surface-pressed: "oklch(0.92 0.016 275)"
  hairline: "oklch(0.89 0.014 275)"
  boundary: "oklch(0.64 0.035 275)"
  ink: "oklch(0.235 0.05 275)"
  ink-secondary: "oklch(0.4 0.04 275)"
  ink-tertiary: "oklch(0.49 0.035 275)"
  focus: "oklch(0.5 0.2 270)"
  match: "oklch(0.5 0.13 152)"
  direction: "oklch(0.85 0.15 85)"
  page-dark: "oklch(0.19 0.03 275)"
  surface-dark: "oklch(0.24 0.034 275)"
  ink-dark: "oklch(0.96 0.008 275)"
  attr-cute: "light-dark(oklch(0.56 0.2 355), oklch(0.74 0.17 355))"
  attr-cool: "light-dark(oklch(0.55 0.17 258), oklch(0.72 0.15 258))"
  attr-pure: "light-dark(oklch(0.55 0.16 145), oklch(0.74 0.16 145))"
  attr-happy: "light-dark(oklch(0.56 0.15 68), oklch(0.78 0.15 75))"
  attr-mysterious: "light-dark(oklch(0.54 0.17 305), oklch(0.74 0.15 305))"
  shadow-lift: "oklch(0.2 0.05 275 / 0.18)"
  shadow-dialog: "oklch(0.15 0.05 275 / 0.5)"
  shadow-dialog-edge: "oklch(0.15 0.05 275 / 0.2)"
  unit-leo-need: "#4455dd"
  unit-mmj: "#88dd44"
  unit-vbs: "#ee1166"
  unit-wxs: "#ff9900"
  unit-nightcord: "#884499"
  unit-virtual-singer: "#33ccbb"
typography:
  wordmark:
    fontFamily: "Archivo, Archivo Fallback, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Archivo, Archivo Fallback, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Archivo, Archivo Fallback, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  heading:
    fontFamily: "Archivo, Archivo Fallback, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  small:
    fontFamily: "Archivo, Archivo Fallback, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Archivo, Archivo Fallback, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
  tile:
    fontFamily: "Archivo, Archivo Fallback, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.15
rounded:
  xs: "3px"
  sm: "10px"
  md: "14px"
  lg: "18px"
  xl: "24px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  sm-md: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.page}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "0 20px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "0 20px"
  tile-match:
    backgroundColor: "{colors.match}"
    textColor: "#ffffff"
    typography: "{typography.tile}"
    rounded: "{rounded.md}"
    height: "60px"
  tile-direction:
    backgroundColor: "{colors.direction}"
    textColor: "oklch(0.24 0.05 85)"
    typography: "{typography.tile}"
    rounded: "{rounded.md}"
    height: "60px"
  tile-miss:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.tile}"
    rounded: "{rounded.md}"
    height: "60px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "48px"
---

# Design System: Sekaidle

## Overview

Sekaidle is built for fast, repeatable daily play on both mobile and desktop. The interface prioritizes scanability and clarity over visual flourish: neutral violet-tinted surfaces keep focus on the card artwork and character portraits, while light and dark themes follow the system preference with a manual toggle.

## Color System

- **Neutral base:** Three surface tiers (`page`, `surface`, `surface-raised`) with subtle violet tinting. High-contrast `ink` handles primary actions and active controls; `boundary` provides a 3:1 border for inputs and chips.
- **Semantic colors only:** Saturated colors are reserved for unit accents (top rail, avatar rings, group chips), card attributes, and guess feedback.
- **Feedback states:** Green (`match`) for exact matches, amber (`direction`) for higher/lower or earlier/later hints, and `surface-raised` for misses. Every tile pairs color with an icon (check, arrow up/down, cross) and a screen-reader label.
- **Dark theme:** Uses deep violet-gray surfaces with adjusted secondary ink and contrast-checked feedback/attribute tokens rather than a naive color inversion.

## Typography

- **Font family:** Self-hosted Archivo variable font (weight 100–900, width 62%–125%) plus a static 800 italic cut for the wordmark.
- **Condensed tile text:** Clue tiles use 84%–88% font width so longer names (such as "Miyamasuzaka") stay legible on narrow screens without shrinking the font size.
- **Fixed type scale:** Defined by role (`0.75rem` label, `0.8125rem` small, `0.875rem` tile, `1rem` body, `1.25rem` heading, `1.375rem` title, `1.625rem` wordmark).
- **Tabular figures:** Enabled for the daily countdown, stats, and guess distribution bars.
- **Fallbacks:** A metric-matched local Arial fallback minimizes layout shift; Japanese card titles fall back to system CJK fonts.

## Layout & Spacing

- **Mobile (`< 960px`):** Single column ordered as hero (artwork/mystery plate + guess gauge), compact search picker (expanding inline on demand), and guess history.
- **Desktop (`>= 960px`):** Two columns with hero and guess history on the left and a sticky, always-open picker on the right.
- **Scale:** Content max-width is `64rem`. Spacing follows `4, 8, 12, 16, 24, 40px`.

## Elevation & Shapes

- **Flat layering:** Hierarchy relies on surface contrast and 1px hairlines. Shadows are limited to a subtle lift on active segmented controls and dialog drop shadows (`shadow-lift`, `shadow-dialog`, `shadow-dialog-edge`).
- **Radii:** `10px`, `14px`, `18px`, and `24px` (dialogs and mystery plate), `3px` for gauge bars, and full pills for filter chips and mode toggles. Avatars use a 28% border radius with a unit-colored ring.
- **Slanted accents:** A `-24°` parallelogram skew is used on the top 6-unit rail, guess gauge bars, and group dots as a subtle nod to Project Sekai's UI.

## Components

### Buttons
- **Primary:** `ink` background with `page` text (`48px` height, `14px` radius).
- **Secondary:** `surface` background with a `boundary` border (`48px` height).
- **Quiet:** Text-only action (`36px` height).
- Active buttons shift down `1px`; disabled primary buttons drop to `surface-pressed`.

### Tiles
- `60px` minimum height (`48px` in the compact Help legend), icon stacked above condensed value.
- States: `pending`, `correct`, `higher`/`lower`, `wrong`.
- Reveal animation flips each tile on the X axis (`520ms` duration, `190ms` stagger), switching state at the midpoint.

### Guess Gauge
- Six slanted bars representing guesses used; the winning guess bar highlights in `match` green.

### Inputs & Filter Chips
- `48px` inputs with a 3:1 border and `focus` ring.
- Pill chips for attributes, units, and the collapsible character filter drawer; pressed chips invert to `ink`.

### Art Toggle
- Two-way segmented pill (`Untrained` / `Trained`) directly below the card search field so it remains accessible when the card list is closed.
- List rows show an uncolored outlined badge (`Untrained`, `Trained`, `Untrained only`, or `Trained only`).

### Art Frame
- 16:9 container with container-relative blur (`cqw`) and slight zoom that relaxes as guesses narrow in, preventing soft blurred edges. Displays a loading skeleton and a retry panel on network error.

## Guidelines

### Do
- Pair every feedback color with an icon and accessible text.
- Keep guess rows and tiles readable down to `360px` viewport width.
- Respect `prefers-reduced-motion` by skipping tile flips and blur transitions while keeping state changes intact.
- Style native browser elements consistently (`::selection`, caret, scrollbars, `:focus-visible`).

### Don't
- Add decorative saturation to UI chrome outside units, attributes, and feedback states.
- Use text gradients, frosted glass blur, hard offset shadows, or heavy colored side borders.
- Use emoji as UI icons (emoji are only used in copied share text).
- Trigger unrequested modals. Only Help and Statistics open dialogs on user action.
- Host or proxy official card artwork in the repository.

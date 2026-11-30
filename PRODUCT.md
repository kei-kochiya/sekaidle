# Product Overview

## Platform & Stack

Static web application built with plain HTML, CSS, and ES modules. It has no build step or external runtime dependencies and is deployed directly via GitHub Pages.

## Target Audience

Project Sekai players looking for a quick daily puzzle on mobile or desktop (commuting, between live shows, or sharing daily grids on Discord and social media). The UI is built to be fast for veteran fans while staying self-explanatory for newer players.

## Core Experience

A Wordle-style daily game with two modes and 6 guesses per puzzle:

- **Character:** Compare each guessed character's school, birthday (month/day), and height (cm) against the daily answer.
- **Card:** Identify a 3★ or 4★ card from blurred artwork that becomes clearer after each wrong guess. Players pick both the card and its art version (Untrained or Trained), receiving feedback on attribute, group, character, and art version.

## Operating Context & Constraints

- **Daily & Random modes:** Daily puzzles reset at the player's local midnight and are identical for everyone on the same calendar date. Random mode is unlimited and does not affect statistics.
- **Client-side storage:** All game state, preferences, and daily stats are stored in browser `localStorage`.
- **Card pool:** Includes 3★ and 4★ cards (excluding birthday and lower-rarity cards). Cards without an official English title display their Japanese title with `lang="ja"`.
- **Group & school rules:** Group corresponds to unit; Virtual Singers always count as Virtual Singer regardless of which unit a card represents, and have no school.
- **External assets:** Character and card metadata come from the community-run Sekai-World master database. Card artwork is hot-linked from a community mirror (`assets.unipjsk.com`) and never hosted in this repository. If images fail to load, the UI falls back to character initials or a retry prompt.

## Product Principles

1. **Content first:** Keep UI chrome neutral so card artwork and character portraits stand out.
2. **Accessible feedback:** Never rely on color alone. Always pair feedback states with icons, clear labels, and screen-reader announcements.
3. **Zero-friction onboarding:** Empty states, column headers, and the optional Help dialog teach the rules without blocking players with a startup modal.
4. **Fair and deterministic:** Daily puzzles do not repeat until the active cycle finishes, and weekly data refreshes never shift past or upcoming daily answers.
5. **Respectful fan project:** Credit community data sources clearly, include an unofficial fan-project disclaimer, and never redistribute official art files.

## Accessibility

- Meets WCAG 2.2 AA contrast ratios across both light and dark themes.
- Full keyboard support (type to filter, arrow keys to navigate, Enter to select and submit) and polite ARIA live-region announcements for guess outcomes.
- Respects `prefers-reduced-motion` and `prefers-color-scheme`.
- Minimum 44px touch targets on coarse-pointer devices and 48px primary controls across viewports.
- Marks untranslated Japanese card titles with `lang="ja"` for proper screen-reader pronunciation and font fallback.

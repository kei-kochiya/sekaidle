# Sekaidle

A daily Wordle-style guessing game for **Project Sekai** fans.

**[Play Sekaidle →](https://kei-kochiya.github.io/sekaidle/)**

## Game Modes

Two modes, 6 guesses each:

- **Character:** Guess the mystery character. After each guess, tiles show whether the **school** matches, whether the answer's **birthday** is earlier or later in the year, and whether the answer is **taller, shorter, or the same height**. Character portraits are randomized from each character's 3★ and 4★ card thumbnails.
- **Card:** Identify a 3★ or 4★ card from heavily blurred artwork. Each wrong guess makes the image clearer. Filter cards by **attribute**, **group**, or **character**, and choose **Untrained** or **Trained** art. Tiles show whether the **attribute**, **group**, **character**, and **art version** match.

A new daily puzzle unlocks at midnight (local time). You can also switch to **Random** mode anytime for unlimited practice without affecting your stats. Progress and stats are stored locally in your browser.

> Unofficial fan project. Not affiliated with SEGA, Colorful Palette, or Crypton Future Media. Project Sekai, its characters, and its artwork belong to their respective owners.

## Local Development

No build step or runtime dependencies are required, just Node.js 20+ for the local static server:

```bash
npm run dev
```

Open <http://127.0.0.1:4173/> in your browser (any static file server works as well).

## Data Source & Updates

`data/characters.json` and `data/cards.json` are generated from the community-maintained [Sekai-World master database](https://github.com/Sekai-World/sekai-master-db-diff) (the same data source used by [IchikaBot](https://github.com/kei-kochiya/IchikaBot)). The build combines the JP card catalog with English character profiles and localized EN card titles where available.

### Automated Weekly Refresh

A GitHub Actions workflow ([`refresh-data.yml`](.github/workflows/refresh-data.yml)) runs every Monday, commits updates only when data changes, and triggers a GitHub Pages rebuild. You can also trigger it manually from the **Actions** tab (*Run workflow*).

### Manual Refresh

```bash
npm run build:data:verify
```

The script fetches master data (~70 MB) and atomically writes ~100 KB of normalized JSON. Builds are incremental: existing entries in `data/cards.json` are preserved, and `--verify-images` only checks artwork for newly added cards. Cards that only have one art version (`t: 1` for trained-only, `nt: 1` for untrained-only) are tracked during verification so the app never requests missing variants; cards that hit transient CDN errors are deferred to the next run.

## Card Artwork

Card artwork and thumbnails are loaded directly in the browser from the community mirror at `assets.unipjsk.com` and are **not stored in this repository**. If the asset host changes, update `IMAGE_HOST` in `js/data.js`.

## Game Mechanics

- **Deterministic daily puzzles:** Daily puzzles step through a seeded shuffle of the pool (one per day), so everyone gets the same puzzle on a given local date and nothing repeats until a cycle completes.
- **Stable card cycles:** Cards join the daily pool 14 days after their JP release. Newly eligible batches are shuffled independently and appended to the end of the active cycle rather than reshuffling earlier days, keeping past and upcoming daily answers stable across weekly data refreshes. New cards appear in Random mode immediately.
- **Birthdays:** Compared by month and day only, since Project Sekai does not assign birth years.
- **Schools:** Ena's night classes count as Kamiyama High School; Kanade attends Correspondence School; Virtual Singers have no school and match one another.
- **Groups:** Group refers to a character's unit. All Virtual Singers count as Virtual Singer regardless of which unit a card belongs to.
- **Card art matching:** Each card puzzle randomly picks either Untrained or Trained art (automatically using the only available version for single-art cards). Picker thumbnails follow the player's **Art** toggle, not the answer. After your first guess, the toggle switches to match the puzzle's art.
- **Exact win condition:** Winning Card mode requires both the exact card and the exact art version. Guessing the right card with the wrong art version counts as a miss (with a hint noting it).
- **Saved session compatibility:** Card guesses store the art choice in `session.arts[i]` (`true` for trained). Older saved sessions without `arts` fall back to the puzzle's art variant.

## Project Structure

```text
index.html            Page shell, SVG icon sprite, dialogs
css/styles.css        Design tokens (OKLCH, light/dark) and component styles
js/app.js             Tabs, daily/random modes, theme, help, stats, lifecycle
js/character-game.js  Character mode view and guess flow
js/card-game.js       Card mode view and blurred artwork reveal flow
js/card-filters.js    Attribute, group, and character filter controls
js/picker.js          Shared accessible combobox + listbox controller
js/game-common.js     Shared session logic, gauge, tiles, avatars, results, countdown
js/logic.js           Pure comparison, filtering, portrait selection, share text
js/store.js           Schema-validated localStorage persistence and daily stats
js/rng.js             Seeded daily RNG, append-only card deck, date utilities
js/data.js            Data loader, normalized models, asset URLs
js/dom.js             DOM helpers, SVG icons, live announcements, clipboard
scripts/              Data build script and local dev server
PRODUCT.md            Product overview and feature constraints
DESIGN.md             Visual design system and component guidelines
```

## License

Source code is licensed under the MIT License (see [`LICENSE`](LICENSE)). The Archivo font is licensed under the SIL Open Font License 1.1. Game data, character names, and artwork belong to their respective owners and are not covered by this license.

# Web app

The website for the greenhouse platform. One responsive, touch-friendly UI serves desktop, phone, and the Pi
touchscreen. Product concepts and architecture are in the [project CLAUDE.md](../CLAUDE.md).

## Design

**Use Material 3 as much as possible.** It is the default for every UI decision: components, layout, color,
typography, shape, motion, and interaction states.

- Use an m3-svelte component whenever one fits.
- If none fits, build it to the Material 3 spec using the theme tokens (`--m3c-*` colors, `@apply --m3-*` type styles,
  and the shape and easing variables).
- Where Material 3 doesn't cover something, follow common modern web conventions.

The aim is an intuitive interface. Hover can't be the only way to get information.

### Rules

These apply on top of Material 3.

- **No pills.** No pill or badge styling for statuses or counts. Use plain text, with color only when something needs
  attention.
- **No repeated icons.** Don't put the same generic icon on every row, and don't add trailing arrows to clickable rows.
- **No cards with lists.** Don't wrap lists or table-like data in a card or tinted container.

Home and Devices still break these rules. Fix them when already working on that part.

### Current patterns

How things are built today. Good starting points, not rules. The Experiments page is the latest reference.

- **Theme:** tokens are in `src/app.css`. Green/teal palette with automatic dark mode.
- **Page title:** `--m3-display-small`.
- **Lists:** full-row links with thin dividers. Columns when wide, stacked when narrow, based on the content width so the
  open nav rail is accounted for.
- **Create actions:** a button in the page header, replaced by an FAB below 600px. The dialog is full-screen at that
  size, marks optional fields "(optional)", and disables submit until required fields are filled.
- **Interaction states:** 8% on-surface layer on hover, 12% on focus and press, plus a visible focus outline.

## Navigation

A global `NavigationRail` in `src/routes/+layout.svelte`, which expands to show the organization name and actions.

- Order: Home, Experiments, Recipes, Devices, with Account at the bottom.
- Rail items and icon-only buttons have hover text. Icon-only buttons also need an accessible name (`aria-label`).
- Recipes are managed on their own page, not shown on Home.

URLs: `/experiments/:experimentId`, `/experiments/:experimentId/trials/:trialId`, `/devices/:deviceId`,
`/recipes/:recipeId`.

## Code

- SvelteKit, Svelte 5, and TypeScript on Node, with pnpm. Run `pnpm dev`, and `pnpm check` for types.
- UI: m3-svelte, with `@ktibow/iconset-material-symbols` icons and the Google Sans Flex font.
  `vite-plugin-functions-mixins` must come before `sveltekit()` in the Vite plugins.
- Runes mode is enforced. Use `page` from `$app/state`, not `$app/stores`.
- Import from `src/lib` with `#lib/...`, including the file extension (`#lib/mock.ts`).
- **Never set `class` on m3-svelte components.** Wrap them in a `<div>` for sizing and spacing. To style a component's
  own element, pass a `data-*` attribute and target it with `:global(...)`. Not every element accepts extra attributes,
  so check the component source.
- The UI currently runs on sample data from `src/lib/mock.ts`.

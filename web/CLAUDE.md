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
  Icon buttons that do something, such as each setpoint's graph button, are fine.
- **No explanatory subtext.** Don't add lines that describe how a control or page works. Use labels, placeholders (such
  as "Off") and error messages.
- **No cards with lists.** Don't wrap lists or table-like data in a card or tinted container.

Home still breaks these rules. Fix them when already working on that part.

### Current patterns

How things are built today. Good starting points, not rules. The Experiments pages are the latest reference.

- **Theme:** tokens are in `src/app.css`. Green/teal palette with automatic dark mode.
- **Page title:** `--m3-display-small`.
- **Lists:** full-row links with thin dividers. Columns when wide, stacked when narrow, based on the content width so the
  open nav rail is accounted for. Use `LinkTable.svelte` (Experiments, Recipes). Its `compact` option gives one-line
  rows with the description in its own column.
- **Create actions:** use `CreateAction.svelte`: a button in the page header, replaced by an FAB below 600px. Its
  dialog is `FormDialog.svelte`, which is full-screen at that size. Use `FormDialog` directly for edit dialogs, and
  `CreateButton.svelte` for an add action without a form. Mark optional fields "(optional)", and disable submit until
  required fields are filled.
- **Cards:** `TrialCard.svelte` (Home, experiment pages) and `DeviceCard.svelte` (Devices) share `MediaCard.svelte`.
  Both show a running trial through `LiveConditions.svelte`, so a device always matches its trial. An experiment's
  current trials end with a dashed placeholder card that opens the New trial dialog.
- **Recipe builder:** a draft at `/recipes/new` (model in `src/lib/recipe.ts`). The database schema can't hold its
  curves yet, so saving only lists the recipe's summary until a reload.
  - A phase starts with temperature and four light channels (white, blue, red, far red). Fan can be added; pH is
    planned. Phases are numbered by position and can be reordered.
  - Blank or 0 means off. A temperature can't ramp to or from off, so only a lone temperature point can be 0.
  - `DayCurveEditor.svelte` edits a curve: tap to add a point, drag to move it, and tap the value under it to type an
    exact one. Values stay on one line, side by side when points are close.
- **Charts:** ECharts, through `TimeSeriesChart.svelte`. Series colors are `--series-1` to `--series-8`.
- **Interaction states:** 8% on-surface layer on hover, 12% on focus and press, plus a visible focus outline.

## Navigation

A global `NavigationRail` in `src/routes/+layout.svelte`, which expands to show the organization name and actions.

- Order: Home, Experiments, Recipes, Devices, with Account at the bottom.
- Rail items and icon-only buttons have hover text. Icon-only buttons also need an accessible name (`aria-label`).
- Recipes are managed on their own page, not shown on Home.

URLs: `/experiments/:experimentId`, `/experiments/:experimentId/trials/:trialId`, `/devices/:deviceId`,
`/recipes/new`, `/recipes/:recipeId`. The trial, device and single-recipe pages aren't built, so links to them 404.

## Code

- SvelteKit, Svelte 5, and TypeScript on Node, with pnpm. Run `pnpm dev`, and `pnpm check` for types.
  `pnpm build` needs `BETTER_AUTH_SECRET` set (any value works locally) because of the leftover starter auth.
- UI: m3-svelte, with `@ktibow/iconset-material-symbols` icons and the Google Sans Flex font.
  `vite-plugin-functions-mixins` must come before `sveltekit()` in the Vite plugins.
- Runes mode is enforced. Use `page` from `$app/state`, not `$app/stores`.
- Import from `src/lib` with `#lib/...`, including the file extension (`#lib/mock.ts`).
- **Never set `class` on m3-svelte components.** Wrap them in a `<div>` for sizing and spacing. To style a component's
  own element, pass a `data-*` attribute and target it with `:global(...)`. Not every element accepts extra attributes,
  so check the component source.
- The UI currently runs on sample data from `src/lib/mock.ts` and `src/lib/mock-readings.ts`. Creating and editing
  isn't saved. Sample "now" is `MOCK_NOW`, not the real time.

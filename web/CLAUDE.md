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
- **No interpuncts.** Don't join facts with "·", anywhere. Give each its own line or a labelled stat. In a one-line
  summary, use commas.
- **No explanatory subtext.** Don't add lines that describe how a control or page works. Use labels, placeholders (such
  as "Off") and error messages.
- **No cards with lists.** Don't wrap lists or table-like data in a card or tinted container.

Home's device list still breaks some of these rules. Fix them when already working on that part.

### Current patterns

How things are built today. Good starting points, not rules. The Experiments pages are the latest reference.

- **Theme:** tokens are in `src/app.css`. Green/teal palette with automatic dark mode.
- **Page title:** `--m3-display-small`. Home shows none.
- **Lists:** full-row links with thin dividers. Columns when wide, stacked when narrow, based on the content width so the
  open nav rail is accounted for. Use `LinkTable.svelte` (Experiments, Recipes). Its `compact` option gives one-line
  rows with the description in its own column.
- **Create actions:** use `CreateAction.svelte`: a button in the page header, replaced by an FAB below 600px. Its
  dialog is `FormDialog.svelte`, which is full-screen at that size. Use `FormDialog` directly for edit dialogs, and
  `CreateButton.svelte` for an add action without a form. Mark optional fields "(optional)", and disable submit until
  required fields are filled.
- **Home:** recent trials, experiments, then devices. In kiosk mode, this device's current trial across the full width
  (`ActiveTrial.svelte`, camera beside names and readings, stacked when narrow) replaces recent trials, and there's no
  device list. Both modes use `ExperimentList.svelte`, shared with the Experiments page. "This device" is a sample,
  `thisDevice` in `mock.ts`.
- **Trial page:** the photo beside the trial's facts and current measurements (a wide `MediaCard` without a link), an edit
  dialog for the name and recipe, then the experiment page's graphs (`CompareData.svelte` with `single`). A completed
  trial shows its length instead of measurements.
- **Cards:** `TrialCard.svelte` (Home, experiment pages), `DeviceCard.svelte` (Devices) and `ActiveTrial.svelte` share
  `MediaCard.svelte`. Home and device cards show a running trial's day and readings through `LiveConditions.svelte`, so
  a device always matches its trial. Experiment cards, and completed trials, show days, start time and last update
  instead. An experiment's current trials end with a dashed placeholder card that opens the New trial dialog.
  - A card has its name, any attention lines (`TrialStatus.svelte`), labelled facts (`CardDetails.svelte`), then
    called-out values (`CardStats.svelte`). Timestamps show in the viewer's time zone.
- **Trial times:** New trial asks for a planting date, which sets day 0, and a start time. Both are entered in the
  viewer's local time, and the start is stored as a UTC timestamp (`startedAt`). The migrations have no trials yet.
- **Recipe builder:** a draft at `/recipes/new` (model in `src/lib/recipe.ts`). The database schema can't hold its
  curves yet, so saving only lists the recipe's summary until a reload.
  - A phase starts with temperature and four light channels (white, blue, red, far red). Fan can be added; pH is
    planned. Phases are numbered by position and can be reordered.
  - Blank or 0 means off. A temperature can't ramp to or from off, so only a lone temperature point can be 0.
  - `DayCurveEditor.svelte` edits a curve: tap to add a point, drag to move it, and tap the value under it to type an
    exact one. Values stay on one line, side by side when points are close.
- **Charts:** ECharts, through `TimeSeriesChart.svelte`. Series colors are `--series-1` to `--series-8`.
  - Graphs should look like figures in a paper, not a dashboard: a closed frame, inward ticks with minor ticks, thin
    lines, and a titled axis on each side ("Trial day" or "Date" below). They keep horizontal grid lines and the app's
    font. The x-axis numbers as many days as fit.
  - In kiosk mode each graph is nearly the screen's height and reaches into the side padding.
  - A chart can hold two measurements, with a y-axis on each side. Color is the trial, solid is the left axis and
    dashed the right, shown after each axis title.
  - `chart-image.ts` saves the charts as one light PNG with a title and trial legend.
  - Reset zoom, Save and the advanced options button sit above the graphs, so the page ends on them. Save offers
    "Download graph" and "Download CSV": in a dropdown menu, or in kiosk mode a full-screen dialog. Both download in
    the browser. In kiosk mode they do nothing yet: they will save to a flash drive, from `save` in
    `CompareData.svelte`.
  - In Compare data, the selected trial chips show the line colors and serve as the legend. Current and completed
    trials are on separate lines. On wide screens Measurements sits beside them, and the trial chips wrap to make room.
  - Align by, range and layout sit behind the advanced options button, in a row below. Non-default settings are listed
    while it's closed. Two per graph is the default layout.
- **Interaction states:** 8% on-surface layer on hover, 12% on focus and press, plus a visible focus outline.

## Navigation

A global `NavigationRail` in `src/routes/+layout.svelte`, which expands to show the organization name and actions. Below
840px wide, including the touchscreen, the expanded rail is modal: it covers the page, and closes on navigation, Escape or
a tap outside it.

- Order: Home, Experiments, Recipes, Devices, with Account at the bottom.
- **Kiosk mode is for a single device**, the one whose touchscreen it runs on. No screen may suggest that any other
  device exists: no other devices, their trials or data, device pickers, device counts or "Device" labels.
  - Filter trials and experiments with `src/lib/scope.ts`. An experiment shows if it has a trial on this device, or no
    trials at all, and its counts and comparisons only cover this device.
  - New trial runs on this device. `/devices` and experiments out of scope show as not found.
- Kiosk mode hides the organization panel, Devices and Account, and puts device Settings (`/settings`, sample data) at
  the bottom. The other items are centered vertically. `?kiosk` turns it on and `?kiosk=0` off, and a cookie remembers it.
  Kiosk mode must be decided in one place, `src/routes/+layout.server.ts`. The only exception is the dev-only `?frame`
  preview below. A compile-time environment variable will replace the query parameter and cookie. Pages and components
  read it with `getKiosk` from `src/lib/kiosk.ts`.
- In dev builds only, `?frame` shows the app in an 800x480 iframe (`ScreenFrame.svelte`). The page inside is always in
  kiosk mode, without setting the cookie.
- In kiosk mode, tapping a text field opens `OnscreenKeyboard.svelte` over the whole screen, with one line at the top
  for the text. It types printable ASCII only, with no new line key, and shows a number pad for numeric and time fields.
  Date fields keep their date picker. It sets `inputmode="none"` on every field to keep the device's own keyboard hidden.
- Rail items and icon-only buttons have hover text. Icon-only buttons also need an accessible name (`aria-label`).
- Recipes are managed on their own page, not shown on Home.

URLs: `/experiments/:experimentId`, `/experiments/:experimentId/trials/:trialId`, `/devices/:deviceId`,
`/recipes/new`, `/recipes/:recipeId`. The device and single-recipe pages aren't built, so links to them 404. So do links
to trials created in the UI.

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

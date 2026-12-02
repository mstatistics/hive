# Web app

The website for the greenhouse platform. One app serves desktop, phone, and the Pi touchscreen. Desktop and phone share
a responsive website. The touchscreen has its own views in kiosk mode (see [Touchscreen](#touchscreen-kiosk-mode)).
Product concepts and architecture are in the [project CLAUDE.md](../CLAUDE.md).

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

How the website (desktop and phone) is built today. Good starting points, not rules. The Experiments pages are the latest reference.

- **Theme:** tokens are in `src/app.css`. Green/teal palette with automatic dark mode.
- **Page title:** `--m3-display-small`. Home shows none.
- **Lists:** full-row links with thin dividers. Columns when wide, stacked when narrow, based on the content width so the
  open nav rail is accounted for. Use `LinkTable.svelte` (Experiments, Recipes). Its `compact` option gives one-line
  rows with the description in its own column.
- **Create actions:** use `CreateAction.svelte`: a button in the page header, replaced by an FAB below 600px. Its
  dialog is `FormDialog.svelte`, which is full-screen at that size. Use `FormDialog` directly for edit dialogs, and
  `CreateButton.svelte` for an add action without a form. Mark optional fields "(optional)", and disable submit until
  required fields are filled.
- **Home:** recent trials, experiments, then devices. The experiment list is `ExperimentList.svelte`, shared with the
  Experiments page.
- **Trial page:** the photo beside the trial's facts and current measurements (a wide `MediaCard` without a link), an edit
  dialog for the name and recipe, then the experiment page's graphs (`CompareData.svelte` with `single`). A completed
  trial shows its length instead of measurements.
- **Cards:** `TrialCard.svelte` (Home, experiment pages) and `DeviceCard.svelte` (Devices) share `MediaCard.svelte`.
  Home and device cards show a running trial's day and readings through `LiveConditions.svelte`, so
  a device always matches its trial. Experiment cards, and completed trials, show days, start time and last update
  instead. An experiment's current trials end with a dashed placeholder card that opens the New trial dialog.
  - A card has its name, any attention lines (`TrialStatus.svelte`), labelled facts (`CardDetails.svelte`), then
    called-out values (`CardStats.svelte`). Timestamps show in the viewer's time zone.
- **Trial times:** a trial is planted when it's started, so New trial asks for no date or time. The start is stored as a
  UTC timestamp (`startedAt`), and its UTC date is day 0 (`dayZero` in `trials.ts`). The migrations have no trials yet.
- **Recipe phases:** every phase but the last has a length in days. The last lasts until the trial is ended. Where a
  trial is in its recipe comes from `recipe-schedule.ts`.
- **Recipe builder:** `RecipeEditor.svelte`, on `/recipes/new` and each recipe's page (model in `src/lib/recipe.ts`,
  draft in `recipe-draft.svelte.ts`). The database schema can't hold its curves yet, so saving keeps the recipe in the
  sample data until a reload. Names must be unique, as sample trials refer to their recipe by name.
- **Recipe page:** Usage history above the builder's fields: every trial that runs the recipe or changed away from it
  (`recipe-usage.ts`). A save bar with Discard and Save changes shows only with unsaved changes, naming any running
  trials, and `leave-guard.svelte.ts` asks before leaving them. New trial picks the experiment, name and device, and
  uses the saved recipe. Saving also applies to trials already running the recipe; that isn't a design decision yet.
  - A phase starts with temperature and four light channels (white, blue, red, far red). Fan can be added; pH is
    planned. Phases are numbered by position and can be reordered.
  - Blank or 0 means off. A temperature can't ramp to or from off, so only a lone temperature point can be 0.
  - `DayCurveEditor.svelte` edits a curve: tap to add a point, drag to move it, and tap the value under it to type an
    exact one. Values stay on one line, side by side when points are close.
- **Measurements:** `src/lib/metrics.ts` lists them all, with each one's short name, unit and graph color. Build every
  list, graph and set of readings from it. Water temperature, pH, EC and DO will be added.
  - Call relative humidity "RH".
- **Setpoints:** `channelTypes` in `src/lib/recipe.ts` holds each one's unit, range, step, starting value and graph ticks,
  and `setpointGroups` how they're laid out on the touchscreen. More will be added, such as pH.
- **Times:** use `src/lib/time-format.ts`. The touchscreen has a 24-hour setting (a `clock` cookie, read through
  `getClock`), and follows the browser's locale until it's set. It doesn't change the operating system's clock. The
  website still shows 24-hour times in places; fix those when working on them.
- **Charts:** ECharts, through `TimeSeriesChart.svelte`. Series colors are `--series-1` to `--series-8`.
  - Graphs should look like figures in a paper, not a dashboard: a closed frame, inward ticks with minor ticks, thin
    lines, and a titled axis on each side ("Trial day" or "Date" below). They keep horizontal grid lines and the app's
    font. The x-axis numbers as many days as fit.
  - A chart can hold two measurements, with a y-axis on each side. Color is the trial, solid is the left axis and
    dashed the right, shown after each axis title.
  - `chart-image.ts` saves the charts as one light PNG with a title and trial legend.
  - Reset zoom, Save and the advanced options button sit above the graphs, so the page ends on them. Save is a menu with
    "Download graph" and "Download CSV".
  - In Compare data, the selected trial chips show the line colors and serve as the legend. Current and completed
    trials are on separate lines. On wide screens Measurements sits beside them, and the trial chips wrap to make room.
  - Align by, range and layout sit behind the advanced options button, in a row below. Non-default settings are listed
    while it's closed. Two per graph is the default layout.
- **Interaction states:** 8% on-surface layer on hover, 12% on focus and press, plus a visible focus outline.

## Navigation

On the website, a global `NavigationRail` in `src/routes/+layout.svelte` expands to show the organization name and
actions. Below 840px wide the expanded rail is modal: it covers the page, and closes on navigation, Escape or a tap
outside it. The touchscreen has its own rail (see below).

- Order: Home, Experiments, Recipes, Devices, with Account at the bottom.
- Rail items and icon-only buttons have hover text. Icon-only buttons also need an accessible name (`aria-label`).
- Recipes are managed on their own page, not shown on Home.

URLs: `/experiments/:experimentId`, `/experiments/:experimentId/trials/:trialId`, `/devices/:deviceId`,
`/recipes/new`, `/recipes/:recipeId`, and on the touchscreen `/settings` and a `/graph` page under an experiment or trial.
The device page isn't built, so links to it 404. Trials and recipes created in the UI exist only until a reload, so
loading their URLs directly 404s.

## Touchscreen (kiosk mode)

The UI on the device's own touchscreen, designed for 800x480. It should feel like the website (same theme, Material 3,
names and URLs) but be built for touch. **Where these rules differ from the website patterns above, these win in kiosk
mode.** The Design rules above still apply.

### Rules

- **Kiosk mode is for a single device**, the one whose touchscreen it runs on. No screen may suggest that any other
  device exists: no other devices, their trials or data, device pickers, device counts or "Device" labels.
  - Filter trials and experiments with `src/lib/scope.ts`. An experiment shows if it has a trial on this device, or no
    trials at all, and its counts and comparisons only cover this device. New trials run on this device.
  - "This device" is a sample, `thisDevice` in `mock.ts`.
- **Nothing scrolls.** Every screen fits. Page long lists (`PagedList.svelte`) and long text (`TouchTextBox.svelte`),
  and split big tasks into more screens. Clamp user text with an ellipsis.
- **Targets are at least 64px** each way, with large text. Nothing depends on hover.
- **No dropdowns, menus or small dialogs.** Forms and pickers cover the screen (`FullScreen.svelte`).

### Structure

- Kiosk mode must be decided in one place, `src/routes/+layout.server.ts`. The only exception is the dev-only `?frame`
  preview below. `?kiosk` turns it on and `?kiosk=0` off, and a cookie remembers it. A compile-time environment variable
  will replace the query parameter and cookie. Pages and components read it with `getKiosk` from `src/lib/kiosk.ts`.
- In dev builds only, `?frame` shows the app in an 800x480 iframe (`ScreenFrame.svelte`). The page inside is always in
  kiosk mode, without setting the cookie.
- **Separate views, shared logic.** Each page branches once on `getKiosk` to a view in `src/lib/touch/`. Don't add kiosk
  conditions inside website components. Data and rules both need go in `src/lib`: `experiments.ts`, `conditions.ts`,
  `compare.svelte.ts`, `trial-form.svelte.ts`, `lifecycle.svelte.ts`, `recipe-schedule.ts`, `recipe-draft.svelte.ts`,
  `recipe-usage.ts`, `leave-guard.svelte.ts` and `recipe.ts`.
- Changes to what the device is doing go through `lifecycle.svelte.ts`. They edit the sample data until a reload, and
  note each change in the trial's history. Pages redraw their touch view when `changes.count` goes up.
- **A new or changed screen usually needs both views.**

### Building blocks (`src/lib/touch/`)

- `Screen` (header with Back and actions, and a body), `TouchButton` (use it instead of m3-svelte buttons, which have no
  64px size), `PagedList`, `FullScreen`.
- `TouchField` for a line of text, `TouchTextBox` for longer text (a plain filled box that pages), `PickerField` to open
  a picker, `ChoicePicker` (in place of a dropdown), `TimePicker` (a number pad, with AM and PM for 12-hour
  users; don't use the browser's time inputs), `Stepper` (minus and plus, only on the daily curve; don't add it to value
  fields), `SetpointLine` (a setpoint's value, Off and graph buttons on one line).
- `OnscreenKeyboard.svelte` opens on a tap on any text field, covering the screen with one line at the top for the text.
  It types printable ASCII only, with no new line key, and shows a number pad for numeric fields. It sets
  `inputmode="none"` on every field to keep the device's own keyboard hidden.

### Screens

- **Navigation:** `TouchNav`, four tiles that are always there: Home, Experiments, Recipes, Settings. There's no Devices
  or Account, and `/devices` shows as not found.
- **Home:** only the active trial: camera, its phase, large readings, and Graph, Open trial and Change. With none, it says
  what the device was told to do afterwards and offers Start a trial.
- **Change** (`ChangeTrial.svelte`, also on the running trial's page):
  - Start next trial: one screen filled in from the running trial, saying what it ends. Experiments' New trial opens the
    same screen.
  - Change recipe: the same trial carries on, from a chosen phase of the new recipe.
  - Change phase: move to a phase today, or set how many days the current one lasts in this trial.
  - End trial: asks whether to keep conditions (preselected) or turn everything off.
- **Experiments and recipes:** paged rows. A recipe's row has its name over its description, with the owner beside them.
  Uploading a recipe is left out until flash drive support exists.
- **Experiment:** paged trials with Graph and New trial under them. Details, in the header, is one screen for both reading
  and editing the name, owner and description.
- **Trial:** camera, facts and large readings, with Edit, Change (while running) and Graph. Edit renames a running trial;
  its recipe is changed under Change. A completed trial's recipe can be corrected in Edit. Past four readings they take two columns, which fits
  the day and seven measurements.
- **Graph:** its own page, one graph with up to two measurements (picking a third drops the oldest) and zoom buttons. The
  measurement toggles use short names once there are more than four, and fit seven.
  - With one trial, each measurement has its own color, on its toggle, line and axis title. When comparing trials, color
    says which trial. The right axis's line is dashed either way. CO₂'s color (`--measure-co2`) was checked against
    temperature's and RH's for colorblind separation; check new ones too.
  - With one trial, its history is marked on the graph. Changes made at the same moment share a marker.
  - Graph options (full screen) holds alignment, range, trials, "Download graph" and "Download CSV". There's no layout
    option. The downloads do nothing yet: they will write to a flash drive, from `saveToDrive` in `compare.svelte.ts`.
- **Recipe:** the New recipe steps, opening on its phases, with Details, History, Add phase and Start trial under them.
  Unsaved changes put Discard and Save in the header and disable Start trial. Start trial opens Start next trial with
  the recipe filled in and the experiment left to pick, which suggests a name. History pages this device's trials.
- **New recipe:** steps for details, phases, one phase, its light channels, one setpoint and its curve, all on one route
  so the draft lasts.
  - A recipe needs a name before moving on to its phases.
  - A phase shows temperature, Light and fan, with room for three more tiles without paging. The last phase has no length.
  - Light shows all four channels on one screen, each a `SetpointLine`.
  - A setpoint the phase doesn't have reads "Off", like one turned off. Don't distinguish them in the UI. Only changing
    it adds it.
  - Back from a setpoint or any curve goes to the phase.
  - The curve uses `DayCurveEditor.svelte` without its own value row, plus buttons to pick, add, remove and adjust
    points.
- **Settings:** the device name and the 24-hour time switch.
- **Not found:** `TouchNotFound`, also used by `+error.svelte`.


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

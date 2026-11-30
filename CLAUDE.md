# Project: smart greenhouse controller platform

A greenhouse controller, mainly targeting the Raspberry Pi 5: time-lapse photos and continuous sensor logging with
recipe-driven control. The goal is one step above a prototype: open-sourceable, not market-ready. Development speed
matters; avoid over-engineering.

Much of this is not built yet. Statements about unbuilt parts are decisions to follow, not descriptions of the code.

Website code and UI design are covered in [web/CLAUDE.md](web/CLAUDE.md).

## Architecture

- **Local-first.** The Pi is the source of truth for everything it produces and must work fully with no internet. The
  cloud is a replica, a remote UI, and a remote control surface.
- **Outbound-only networking.** The device only makes HTTPS calls to the cloud. No port forwarding.
- **One web codebase.** The same SvelteKit app runs on the device (LAN and touchscreen) and in the cloud
  (multi-tenant). Only the `Store` implementation and the auth/tenancy layer differ.
- **Independent control loop.** It never depends on the UI, API, network, or cloud. It has defined fail-safe states
  (e.g. fan on if the temperature reading goes stale) and keeps schedules locally.
- **SQLite is the boundary** between the web process and the hardware daemon. No HTTP between them.
- **No ORM.** Hand-written SQL behind a `Store` interface, with SQLite (device) and Postgres (cloud) implementations
  (not built yet). Routes never touch a database directly. The Drizzle code still in `web/` is leftover starter code:
  don't build on it.

## Repo layout

```
daemon/       Python hardware daemon (see daemon/README.md)
web/          SvelteKit app
migrations/   Plain SQL schemas: device/ (SQLite) and cloud/ (Postgres)
```

The schema detail lives in the migrations. They don't include experiments or trials yet.

## Daemon

- Python 3.14, managed with uv. Uses plain `sqlite3`.
- Sensors implement a common `Sensor` class. Native C drivers are wrapped with `cffi`, and can be built against mocks
  to run without hardware.
- The current sensor is the SCD30 (CO2, temperature, humidity).
- **More measurements and actuators will be added.** Water temperature, pH, EC and dissolved oxygen (DO) measurements
  are expected, and more things to set, such as pH. Don't write code or layouts that assume today's set.

## Domain model

Hierarchy: `Experiment → Trial → Recipe + Device`

### Experiment

A named study that groups one or more trials, mainly to compare and graph them. Trials in one experiment can use
different recipes (e.g. two lighting schedules).

- It has a name, an optional description, and an optional owner.
- The owner is free text for display and search (a person, group, or class, e.g. "Period 4 Group 5" or "John Doe"). Linking it to a
  user account (foreign key) is not planned.

### Trial

One specific grow run: a recipe assigned to a device.

- **A trial is planted when it's started.** There's no separate planting date or start time to enter.
- Status is `active`, `paused`, or `completed`.
- The daemon drives the device according to the trial's recipe.
- **A recipe never ends a trial.** Its last stage lasts until the user ends the trial. Ending at any time is a normal
  path that's likely the main one, so don't call it an "override" in the UI.
- The touchscreen UI can start the next trial (ending the running one), change the running trial's recipe or phase, and
  end it, choosing whether the device then keeps its conditions or turns everything off. Only the UI does this so far, on
  sample data; the daemon and schema don't yet.
- **Direction, not designed yet:** trials and experiments should be a way to organize runs, not the only way to use a
  device. The main way to change what a device runs will likely start from a recipe. Graphs should later cover more than
  sensor readings, including a record of setpoint history.
- A trial produces readings, photos, and events.
- Its thumbnail is the most recent photo from its device during the trial window.

### Recipe

A named grow plan. It has a name, an optional description, and an optional owner (free text, the same as an
experiment's). It is structured as:

- **Stages**, defined by day ranges (day 0 is the day the trial started). The last stage has no end.
- Each stage has **schedule windows** by time of day (`HH:MM`). Overnight windows wrap past midnight.
- Each window has **setpoints**, each giving an actuator a target value.

The web recipe builder is trying a different model: phases (stages) with a length in days, where each setpoint is a
24-hour curve of points joined by straight ramps. The migrations don't match it yet, including the recipe owner. The
schema will be updated later, so don't change the builder to fit the current one.

Actuator types (light, fan, heater, etc.) come from a catalog that defines each one's unit and value range. Each
control cycle, the daemon drives the actuators to the current setpoints, using fail-safe defaults when no window
applies. The active recipe and trial start are stored on the device, so the full schedule runs offline.

### Editing

Recipes and experiments can be created and edited in both the cloud and device UIs.

## Time and retention

- Store UTC only.
- Show clock times in the user's preferred format, 12- or 24-hour. Don't assume 24-hour.
- Flag readings taken while the clock wasn't synchronized.
- Keep raw readings on the device for 30-90 days, and summaries much longer.

## Cloud (planned)

- The same SvelteKit app with Better Auth, Postgres, and S3-compatible storage for photos. Keep Better Auth's tables
  out of our migrations.
- Multi-tenant, isolated with Postgres row-level security. **The app must never connect as the database owner.**
- A signed-in user adds a device with a short-lived claim code, which the device exchanges for its own token. Codes and
  tokens are stored as hashes.

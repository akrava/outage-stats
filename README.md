# Kyiv Power Outage Heatmap

A web dashboard that visualizes scheduled power outages across Kyiv. It fetches live data from the Yasno API and the DTEK-KEM schedule (via an unofficial mirror), presents it through multiple interactive visualizations, and keeps a local history so you can track how schedules change over time.

## Dashboard Overview

<p align="center">
  <img src="screenshots/dashboard-banner.png" alt="Dashboard header, schedule status, group lookup, and summary" width="100%">
</p>

<details>
<summary>View the full dashboard</summary>

<img src="screenshots/dashboard-overview.png" alt="Full Kyiv Power Outage Heatmap dashboard" width="100%">
</details>

<p><em>These captures show a no-outages schedule; the dashboard reflects live Yasno data.</em></p>

## Sections

### Summary Bar

A top-level overview showing total groups, max/min/average outage duration, and average power-on time for the selected day.

<img src="screenshots/summary-stats.png" alt="Summary metrics and best/worst outage statistics" width="100%">

### Find Your Group

Address lookup by street and building number. Once you find your outage group, it's saved to local storage so you see your schedule immediately on future visits. Shows your group number, outage windows, and a percentile ranking compared to other groups.

On mobile, the saved group card sits above the address fields with space around it. Its schedule area and ranking badge keep their space when no schedule is available; long lists of outage windows scroll inside the card.

<img src="screenshots/find-your-group.png" alt="Find a Kyiv outage group by street and building" width="100%">

### Outage Intensity Heatmap

A color-coded 48-slot grid (one slot per 30 minutes) showing what percentage of groups are without power at each time of day. Ranges from green (0-20%) to red (80-100%). On mobile, the grid splits into two rows for readability.

<img src="screenshots/outage-intensity.png" alt="Outage intensity across all 48 half-hour periods" width="100%">

### Outages Over Time

An SVG area chart plotting the number of affected groups across the day. Hover or tap on data points to see exact group counts per time slot.

<img src="screenshots/outage-trend.png" alt="Outages over time chart" width="100%">

### Power Status

A stacked bar chart showing the ON/OFF split for every 30-minute slot. Gives a quick visual of how much of the city has power at any given moment.

<img src="screenshots/power-status.png" alt="Power on and off status by half-hour period" width="100%">

### Detailed Grid

A per-group, per-slot matrix where each row is an outage group and each column is a 30-minute slot. Red cells mean power off, green means power on. On screens up to 853px wide, the overview fits the screen; tap a group to expand its schedule into two half-day strips.

<img src="screenshots/detailed-grid.png" alt="Detailed half-hour outage grid by group" width="100%">

### Group Ranking

Horizontal bar chart ranking all groups by total outage duration. Groups with the most downtime appear at the top. Supports an "Overall" toggle that aggregates across all stored history days.

<img src="screenshots/group-ranking.png" alt="Group ranking by outage duration" width="100%">

### Power Loss Leaderboard

A compact chip-based view of the same ranking data, showing each group's outage duration at a glance. Also supports the overall/today toggle.

<img src="screenshots/power-loss-leaderboard.png" alt="Power loss leaderboard for outage groups" width="100%">

## History & Snapshots

Each time fresh YASNO data is loaded (including the five-minute background refresh), a snapshot is automatically stored in the browser's local storage (up to 4 snapshots per day, 30 days max). A history selector in the control bar lets you browse past snapshots to see how the schedule looked at different times; the ◀/▶ buttons beside it (also in the floating toolbar on mobile) step to older or newer snapshots. On desktop the control bar (day, history, source, refresh) stays pinned to the top of the page while you scroll. A selected snapshot stays on screen until you choose "Latest (live)" or press refresh, and is restored if the browser reloads the tab. Background refresh never replaces a selected snapshot. Snapshots store Yasno data only. The "Overall" mode in ranking sections aggregates outage minutes only across days with a usable schedule; emergency and waiting-for-schedule days are excluded, while no-outage days count as zero.

The latest usable schedule for each date is also retained per source, separately from snapshot history. If Yasno reports an emergency shutdown, has not published a schedule, or cannot be reached, the dashboard keeps showing the newest published plan for that date with a clear warning; if no plan is available, it shows a "No schedule for this date" placeholder in each section instead of presenting missing data as a zero-outage day. Sections keep the same size in every state, so switching days, sources, or snapshots doesn't shift the page.

## Schedule Sources

The **Source** selector chooses which schedule is charted, and the choice is remembered:

- **Auto** (default) — whichever of Yasno and DTEK published the newer schedule for the selected date.
- **Yasno** / **DTEK** — always that source, with a notice when it has no schedule for the date.

A status panel below the controls is always visible and shows which source is on screen (labelled "YASNO snapshot" when browsing history), when it was published, whether it is a saved copy, and the current state of each source. When both sources have a schedule for the same date, it reports whether they match or how many groups differ (only definite outages are compared), with a button to view the other one. The source badge in the floating toolbar shows the same at a glance. DTEK's own notices, such as emergency announcements during which schedules do not apply, are shown in the same panel, trimmed to two lines with a "More" button so a long notice doesn't push the rest of the page down. Partial DTEK data is labelled with its group coverage. Possible outage periods are shown separately and are not counted as definite outages.

## Data Source

Schedule data is fetched live from the [Yasno API](https://yasno.com.ua) via CORS proxies (with a fallback chain). The dashboard also handles special states like emergency shutdowns and no-outage days in the status panel. If every proxy fails, it shows DTEK or saved schedules instead of an error page when any are available.

As a second source, the dashboard reads the DTEK-KEM schedule from [`uapowerguardkit/outage-data-ua`](https://github.com/uapowerguardkit/outage-data-ua), an unofficial mirror that publishes DTEK's page data as JSON (fetched directly, no proxy needed). DTEK's hourly codes are converted to the dashboard's slots; "possible outage" hours are not counted as outages. The mirror is provided as-is and may lag behind DTEK; the dashboard flags when the mirror's own last check of DTEK failed; see its [disclaimer](https://github.com/uapowerguardkit/outage-data-ua/blob/main/DISCLAIMER.md).

## Usage

Open `index.html` in a browser. No build tools, no dependencies, no server required — it's a single self-contained HTML file.

To run the DTEK coverage regression checks, use `node --test tests/dtek-coverage.test.cjs` (requires Node.js).

## GitHub Pages Deployment

The repository workflow publishes the static pages when changes are pushed to `master`. In repository settings, set **Pages > Build and deployment > Source** to **GitHub Actions**. Add a rotated corsproxy.dev key as the `CORSPROXY_KEY` Actions secret under **Secrets and variables > Actions**. The workflow injects it into the published HTML; local source keeps the key empty and falls back to the public proxies.

The key is still visible in the deployed page and browser requests. Keep its corsproxy.dev restrictions limited to this site's origin and the Yasno API host/path.

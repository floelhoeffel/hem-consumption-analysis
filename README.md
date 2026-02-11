# HEM Energy Dashboard

A single-page dashboard that visualizes home energy management (HEM) data, showing how consumption is covered by solar generation, battery storage, and grid import.

**Live demo:** https://floelhoeffel.github.io/hem-consumption-analysis/

## Usage

Open `index.html` in a browser or visit the live demo above. Select a date from the dropdown to view the energy breakdown for that day.

The dashboard shows:
- **Self-powered percentage** — how much of the day's consumption was covered without grid import
- **Stacked bar chart** — 15-minute interval breakdown of solar, battery, and grid contributions

## Files

- `index.html` — self-contained dashboard (data is embedded, no server needed)
- `hem_statistics_2026-02-08.csv` / `hem_statistics_2026-02-09.csv` — raw 15-minute interval data
- `analyze_balance.js` — Node.js script that verifies energy balance (supply = demand) across the CSV files. Run with `node analyze_balance.js`

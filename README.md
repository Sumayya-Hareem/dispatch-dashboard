# Dispatch

A courier operations console built with plain HTML, CSS and JavaScript. There is no build step, no framework and no backend. Serve the folder with any static web server (for example `python3 -m http.server`) and open `index.html`.

The company, riders, customers and every number are made up. It is a portfolio project: nothing is real and no orders are taken. The sample day is generated with a seeded random number generator, so the same figures appear on every visit.

## Pages

| Page | What it does |
|---|---|
| `index.html` | Sign in with validation, or open the demo console. Any email address and a password of six or more characters works |
| `overview.html` | Five headline numbers compared with the same time yesterday, orders per hour, delivery status mix, late share by zone and a short list of orders that need attention |
| `deliveries.html` | 248 deliveries with search, status chips, zone and priority filters, sortable columns, paging, bulk assign, a detail drawer with a timeline, mark delivered or failed, and CSV export. `?status=` and `?open=` links work |
| `map.html` | A simplified map of ten Lahore zones shaded by open orders, with riders shown as shapes (circle, triangle, square, hollow circle) so status is never colour alone. Riders drift slowly; movement can be paused and is off when the system asks for reduced motion |
| `riders.html` | Rider table with filters and sorting, a rider panel with a seven-day chart, status and zone changes, and an add-rider form with phone number validation |
| `zones.html` | Capacity by zone (a working rider carries about five open orders), with a "move a rider here" action |
| `reports.html` | 7, 14 or 30 day ranges: deliveries per day, on-time rate, average time by zone and failure reasons. Every chart has a table view, and the range can be exported as CSV |
| `settings.html` | Profile, service days and hours, notification switches, theme (system, light, dark) and a reset for the sample data |

## How it is organised

```
assets/css/console.css   design tokens (light and dark), shell, tables, forms, drawer, dialog, charts
assets/css/pages.css     styles that belong to one page
assets/js/data.js        seeded sample data and every number derived from it
assets/js/app.js         sidebar, top bar, theme, sign-in check, icons, toast, drawer, CSV helper
assets/js/charts.js      small SVG chart set: columns, line, horizontal bars, stacked bar, sparkline
assets/js/<page>.js      one script per page
assets/js/photos.js      the one photograph used (Pexels id and alt text)
tests/                   Playwright tests (see below)
tools/                   fetch_photos.py, make_credits.py
```

Changes you make in the console (assigning a rider, marking a delivery, adding a rider) are kept in `localStorage` on top of the generated data. Settings, theme and the sign-in are stored there too. Nothing leaves the browser.

## Design notes

- One signal colour (cobalt) on slate surfaces. Light and dark use the same tokens; dark is its own set of steps, not an inversion.
- Chart colours were checked with a colour-blind simulation. Status colours are reserved (good, warning, serious, critical) and always come with an icon and a word.
- Charts use one axis, thin marks, quiet gridlines, tooltips on hover and focus, arrow-key reading on the line chart, and a Table switch.
- The layout works from a phone to a wide desktop: the sidebar becomes a menu, tables scroll sideways inside their frame, and the drawer fills the screen.
- Keyboard: every control is reachable, dialogs and the drawer close with Escape and return focus.

## Tests

The tests need Playwright and a Chrome binary. Start a server in this folder, then run them:

```
python3 -m http.server 8803
node tests/deliveries.test.js
node tests/overview.test.js
node tests/console.test.js
```

Set `PLAYWRIGHT_PATH`, `CHROME` or `BASE` if your setup differs.

## Photo

`tools/fetch_photos.py` downloads the sign-in photograph from Pexels into `assets/img/`. Until it is downloaded, the sign-in page shows a plain gradient. See `CREDITS.md`.

## Things worth asking about in an interview

- Why the sample data is seeded rather than random, and how that helps testing.
- How the map avoids relying on colour alone, and how it respects reduced motion.
- Why the on-time chart is its own chart instead of a second axis on the volume chart.
- What would change with a real backend: `data.js` becomes an API client, and the `dsp:change` event becomes a subscription.

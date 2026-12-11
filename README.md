# Dispatch

A courier operations dashboard built with plain JavaScript and SVG, with no chart library. All the data is **sample data** generated in the browser from a fixed seed, so it looks the same on every visit. It is not real delivery data.

## What it shows

- A one-sentence summary at the top, written from the numbers for the chosen range and zone.
- Four headline figures: deliveries, on-time rate, time per delivery and failed attempts. Each compares with the previous period and has a small trend line.
- A daily deliveries line with the previous period drawn behind it. Hover or use the arrow keys to read any day.
- Zones ranked as bars. Select a bar to filter the whole board to that zone.
- A heatmap of average orders per hour by weekday.
- A sortable rider table with a flag for riders below 88% on time.
- Every chart has a Table view with the same numbers.
- Light and dark themes follow the system setting.

## How to run it

Open `index.html` in a browser.

## How the code is organised

1. **Sample data**: a seeded random number generator builds 180 days of rows, one per rider per day. Weekday patterns, rain days and a slowdown in three zones over the last 40 days are built in so the dashboard has something to find.
2. **Aggregation**: `sum(firstDay, lastDay, zone)` returns deliveries, on-time %, failed % and average minutes. Every number on the page comes from this one function, so the charts and tiles always agree.
3. **State** `S` holds the range, the zone, the chart views and the table sort. `render()` redraws everything from it.
4. **Charts** are drawn by small functions that build SVG elements: `renderLine`, `renderHeat`, and HTML bars in `renderZones`. Text is added with `textContent`, never as HTML.
5. **Colour** follows a few rules: one blue for the series being read, grey for context, and a single blue ramp for magnitude on the heatmap. Status colours appear only with an icon and a word.

## Design notes worth being able to explain

- One axis per chart. Two measures with different scales get two charts, not a second y-axis.
- Tooltips never carry information alone: the table view and the table of riders have every number.
- The previous period is a thin grey line behind the current one, so the reader compares without a second colour.
- The heatmap uses five steps of one hue. Light means few orders, dark means many, and the scale is printed under it.

## Questions to be ready for

- *Where would real data come from?* Replace the generated `rows` with a fetch from a deliveries API that returns the same fields: day, rider, zone, deliveries, on time, failed, and average minutes.
- *Why no chart library?* To show how the charts work, and to keep the page one file. For a bigger product a library is the sensible choice.

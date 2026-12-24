# Traffic Hotspots

A small library that draws a week of street speeds as a map you can play, and the Playground page that shows it. The example data is Manhattan, from New York City's open data.

| File | What it is |
| --- | --- |
| `lib/traffic-hotspots.js`, `lib/traffic-hotspots.css` | The library. It has no dependencies and knows nothing about Playground or New York. The options and the data format are listed at the top of the script. |
| `manhattan-week.js` | A typical week, made from Nov 30 to Dec 20, 2026 |
| `build-data.mjs` | Makes that file again, for any weeks: `node build-data.mjs 2026-11-30 3` |
| `traffic.js`, `traffic.css` | The Playground page |

## What the numbers mean

- **Speed** is the middle value of three weeks for each hour, from [E-ZPass readers](https://data.cityofnewyork.us/d/6a2s-2t65) on local streets and [DOT Traffic Speeds](https://data.cityofnewyork.us/d/i4gi-tjb9) on the FDR Drive and two crossings. The DOT feed stops on Dec 11, so those use 12 days.
- **Delay** compares a street with itself: how much slower it is than in its clearest tenth of hours.
- **A hotspot** is one of the worst delays at that time. Streets close to a worse one are counted as part of it.
- **311 calls** are illegal parking, blocked driveways, traffic, traffic signals, vehicle noise, abandoned vehicles, and taxis and for-hire vehicles. The map adds up the calls of all three weeks at that hour. A call near a jam is not shown to be its cause.

## What is missing

- Most sensors are between 14th and 57th Street. A street without color has no sensor, which does not mean it has no traffic.
- A sensor writes 0 when no car passed. Those readings are left out, and so are hours with fewer than three cars at a time.
- 74 of the City's 186 street sections are left out because they were silent, had too few hours, or never reached 8 mph even at night. Those last ones mostly time cars that park or turn off on the way.

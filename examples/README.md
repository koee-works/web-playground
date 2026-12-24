# Examples

Each folder is one library's page, built on the same Playground.

| Example | Kind of library | What to look at | Built with |
| --- | --- | --- | --- |
| [Dither Shadow](dither-shadow) | CSS and JavaScript effect | A custom tool: hover and focus states, a board of components, and exported CSS. It has its own look, the `pixel` style. | `Playground.mount()` and `Playground.settings()` |
| [Geist Pixel](geist-pixel) | Font | Four previews, scrolling layouts, presets you can reorder, several code snippets, and a glyph browser made as a custom preview. | `Playground.page()` |
| [Traffic Hotspots](traffic-hotspots) | Data visualization | A map that animates between two times, settings grouped by category, a week grid and a table of the same data, and a CSV export. The library is in its `lib/` folder. | `Playground.page()` |
| [Box Shadow](box-shadow) | A single CSS property | The least a page needs. Copy this one to start your own. | `Playground.page()` |

## Run them

From the repository's root:

```sh
npm install
```

Then open an example's `index.html` in a browser. There is no build step or server. Only Dither Shadow needs the install, because it loads the library from `node_modules`.

To get one folder you can host, run `npm run bundle -- examples/geist-pixel`. It writes `out/geist-pixel/`.

## Add one

Make a folder here with an `index.html`, following [Add a library](../README.md#add-a-library) or giving [the instructions](../docs/showcase-a-library.md) to an AI assistant, and add a row to the table above. Tests named `*.test.mjs` beside it run with `npm test`.

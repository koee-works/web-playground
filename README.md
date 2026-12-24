# Web Playground

**Playground turns a library into something you can try.** Describe your library's settings and previews, and Playground gives you an interactive page where people can explore it, adjust it and take the result with them.

Playground supplies the structure: settings, previews, presets, undo, saving, share links, the code drawer and the phone layout. Each library has its own page, which says what goes in them. It is plain JavaScript and CSS with no build step and no dependencies.

**[Try it live](https://koee-works.github.io/web-playground/)**

![The Traffic Hotspots page playing a Wednesday evening of Manhattan traffic on a map, with its settings and code beside it](docs/images/playing.gif)

## Examples

| | |
| --- | --- |
| [![Dither Shadow's page](docs/images/dither-shadow.webp)](https://koee-works.github.io/web-playground/dither-shadow/) | **Dither Shadow**<br>A full design tool for a [CSS shadow library](https://github.com/koee-works/dither-shadow).<br>[Try it live](https://koee-works.github.io/web-playground/dither-shadow/) or [see the code](examples/dither-shadow) |
| [![Geist Pixel's page](docs/images/geist-pixel.webp)](https://koee-works.github.io/web-playground/geist-pixel/) | **Geist Pixel**<br>A font showcase: scrolling previews, presets and a glyph browser.<br>[Try it live](https://koee-works.github.io/web-playground/geist-pixel/) or [see the code](examples/geist-pixel) |
| [![Traffic Hotspots' page](docs/images/traffic-hotspots.webp)](https://koee-works.github.io/web-playground/traffic-hotspots/) | **Traffic Hotspots**<br>A data library: a week of Manhattan traffic delays and 311 calls, played on a map.<br>[Try it live](https://koee-works.github.io/web-playground/traffic-hotspots/) or [see the code](examples/traffic-hotspots) |

[Box Shadow](examples/box-shadow) is the smallest useful page, to copy when adding your own. [How to run the examples, and what to look at in each](examples/README.md).

## Add a library

### With an AI assistant

Give your assistant this, with your own library and purpose filled in:

> Read https://raw.githubusercontent.com/koee-works/web-playground/main/docs/showcase-a-library.md and follow it to show **[your library]** in Playground. It's for **[who will use it]**, so they can **[what they want to find out or make]**.

[The instructions](docs/showcase-a-library.md) cover choosing the settings, loading the library, building the page and checking it.

### By hand

Make a folder in `examples/`, load the three scripts and the stylesheet, and describe the page:

```html
<link rel="stylesheet" href="../../src/playground.css">
<script src="../../src/playground.js"></script>
<script src="../../src/settings.js"></script>
<script src="../../src/page.js"></script>
<script>
Playground.page({
  id: 'my-library',
  about: { name: 'My library', summary: 'What it does.', install: 'npm install my-library' },
  settings: [
    { id: 'size', type: 'slider', label: 'Size', min: 1, max: 20, unit: 'px', default: 4 }
  ],
  previews: [{ name: 'Card', render: function (el) {
    var card = document.createElement('div');
    el.appendChild(card);
    return function (ctx) { card.style.padding = ctx.values.size + 'px'; };
  } }],
  code: function (v) {
    return [{ name: 'CSS', text: '.card { padding: ' + v.size + 'px; }' }];
  }
});
</script>
```

Only `about.name`, one preview and `code` are required. A part you leave out is not drawn.

- **Settings** can be sliders, numbers, choices, switches, colors or text. Mark one `previewOnly` when it changes what is shown but not the code. Panels that share a `category` are grouped under one heading. The person can fold the whole column away; its icons stay, and any of them brings it back.
- **Icons** are [Iconoir](https://iconoir.com) unless the library has its own, filled where there is a filled version. Paste any of its SVG files into `icons: { name: '<svg …>' }` and give a panel `icon: 'name'`. Other sets work the same way, in the theme's color when they draw with `currentColor`.
- **Previews** are laid out as `center`, `board` (several things at their own sizes) or `page` (full width, scrolls).
- **Presets** give each named set of values its own tab.
- **Code** can return several snippets, such as CSS and HTML.

Every option is listed at the top of [`src/page.js`](src/page.js) and [`src/settings.js`](src/settings.js).

### When a description isn't enough

`Playground.mount()` in [`src/playground.js`](src/playground.js) is the layer underneath. It draws the frame and leaves its contents to you. The Dither Shadow Studio uses it with `Playground.settings()`, because it edits hover and focus states and works out which CSS to ship.

## Styles

The default look uses system fonts. `style: 'pixel'` with [`src/styles/pixel.css`](src/styles/pixel.css) gives the pixel look the Studio uses. A style only sets CSS custom properties, so a new one is a copy of that file with other values.

## Bundle a page

```sh
npm run bundle -- examples/dither-shadow
```

This writes `out/dither-shadow/`, one HTML file with its fonts beside it, ready to host anywhere.

## The demo site

Every change to `main` publishes [the site](https://koee-works.github.io/web-playground/) again. It has a home page, from `site/`, and every folder in `examples/`. To see it before that, run `npm run site` and open `out/site/index.html`. A new example is published on its own, but the home page and the table above need a line for it.

`npm run pictures` takes the pictures in `docs/images/` again. It needs `ffmpeg`.

## Test

```sh
npm install
npx playwright install chromium
npm test
```

## License

[MIT](LICENSE). Icons and fonts have their own licenses, listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

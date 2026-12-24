# Showcase a library in Playground

*Instructions for an AI coding assistant.*

Playground turns a library into something you can try. Someone has given you a library and wants to try it, or let others try it, in Playground. You will build one page where a person can change the library's settings, see the result and take it with them.

The person gives you two things:

- **The library:** a package name, a repository, a folder or a file. It can be CSS, JavaScript, a font, a set of components or a data set.
- **The use case:** who will use the page and what they want to find out or make.

If the use case is missing, ask for it once, in one question. Find everything else in the library's own README, types and source. If you can't get an answer, assume developers deciding whether to adopt the library, and say that you assumed it.

## 1. Set up

Work in a copy of the Playground repository:

```sh
git clone https://github.com/koee-works/web-playground
cd web-playground
```

The page goes in `examples/<library-id>/`. Do not edit `src/`: every page shares it. If the page seems to need a change there, use a custom preview or panel instead, and tell the person what was missing.

Read these before you write anything:

- The comment at the top of `src/page.js`, which lists everything a page can have.
- The comment at the top of `src/settings.js`, which lists every control.
- `examples/box-shadow/index.html`, the smallest page.
- `examples/geist-pixel/font.js`, a full page with presets, several previews and several snippets.

If those comments disagree with this document, they are right.

## 2. Plan the page around the use case

Read the library first: its README, its public API or custom properties, its defaults and its license. Use only options you have seen in its source or documentation. Then settle these five things:

| Decide | How |
| --- | --- |
| **Settings** | The 4 to 10 options that matter for this use case, not every option there is. Start each one at the library's own default. |
| **Previews** | One for judging the library alone, and one that shows it in the person's situation, with realistic content. |
| **Presets** | 2 to 4 good starting points, if the library has recognizably different looks or modes. Otherwise none. |
| **What people take away** | What `code` returns: the CSS, the JavaScript call, the HTML, or for data, the filtered rows. |
| **Preview-only settings** | Controls that only help with looking, such as sample text. They get `previewOnly: true`. |

For example, a chart library shown to analysts needs their kind of data and a way to take the numbers away. The same library shown to developers needs the options object and an install command.

Tell the person the plan in a few lines, then carry on. Don't wait for approval unless they asked you to.

## 3. Load the library

A page is opened straight from disk, without a server or build step. **That rules out `import`, `<script type="module">` and `fetch()` of local files**, which browsers block there. Put what the page needs in its own folder, and don't load it from a CDN.

| The library is | Do this |
| --- | --- |
| A script that sets a global (UMD or IIFE) | Copy the file into the page's folder and load it with `<script src="…">`. |
| ES modules, CommonJS, TypeScript or framework components | Bundle it into a script that sets a global. See below. |
| CSS that only styles its own classes | Copy it in and link it after `playground.css`. |
| CSS that styles `html`, `body`, `:root` or bare elements such as `button` | Show it inside a frame. See below. Linked directly, it would restyle Playground too. |
| A font | Copy the font file and its license, and write an `@font-face` rule. See `examples/geist-pixel/font.css`. |
| Data | Save it as a script that sets a global: `window.MY_DATA = […];`. Trim it to what the page shows, and note its source and date. |

Install packages in a folder outside the repository, so the page doesn't add a dependency to Playground. The commands below call that folder `$LIB`:

```sh
export LIB=$(mktemp -d)
npm install --prefix "$LIB" <package>
```

Copy the library's license into the page's folder as `LICENSE-<library>.txt`, and name the version you copied in a comment. If the license doesn't allow copying, or there is none and the person doesn't own the library, tell them before you publish or push anything.

### Bundle a module

```sh
npx esbuild "$LIB/node_modules/<package>/<entry file>" --bundle --format=iife \
  --global-name=MyLibrary --outfile=examples/<library-id>/library.js
```

The library's exports are then on `MyLibrary`. For framework components, write a small entry file that exports a `mount(el)` function returning `update(props)`, and bundle that with the framework.

### Frame a global stylesheet

Turn the stylesheet into a script, so the page also works from disk and when bundled:

```sh
node -e 'const fs = require("fs"); const [from, to] = process.argv.slice(1);
fs.writeFileSync(to, "window.LIBRARY_CSS = " + JSON.stringify(fs.readFileSync(from, "utf8")).replace(/<\//g, "<\\/") + ";\n")' \
  "$LIB/node_modules/<package>/<file>.css" examples/<library-id>/library.css.js
```

Then draw the preview in a frame:

```js
function framed(el) {
  var frame = document.createElement('iframe');
  frame.title = 'Preview';
  frame.style.cssText = 'display: block; width: 100%; height: 640px; border: 0';
  frame.srcdoc = '<!DOCTYPE html><html lang="en"><head>' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>' + LIBRARY_CSS + '</style><style id="own"></style></head>' +
    '<body><main class="container"><button>Save</button></main></body></html>';
  var last = null;
  function draw() {
    // The frame loads after the first update, so keep the latest one.
    var own = frame.contentDocument && frame.contentDocument.getElementById('own');
    if (own && last) own.textContent = css(last.values);
  }
  frame.addEventListener('load', draw);
  el.appendChild(frame);
  return function (ctx) { last = ctx; draw(); };
}
```

Use `layout: 'page'` for a framed preview.

## 4. Write the page

Start from this. Move the script to its own file once it passes about 100 lines.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>My Library</title>
<link rel="stylesheet" href="../../src/playground.css">
<style>
.demo { padding: 24px; background: var(--panel); color: var(--ink); border: 1px solid var(--line-soft); }
</style>
</head>
<body>
<script src="../../src/playground.js"></script>
<script src="../../src/settings.js"></script>
<script src="../../src/page.js"></script>
<script src="library.js"></script>
<script>
// The one place that turns settings into what the library takes.
function options(v) {
  return { size: v.size, tone: v.tone };
}
Playground.page({
  id: 'my-library',
  about: {
    name: 'My Library',
    summary: 'What it does, in one sentence.',
    install: 'npm install my-library',
    links: [{ label: 'Source on GitHub', url: 'https://github.com/…' }],
    license: 'Made by … MIT License.'
  },
  settings: [
    { id: 'size', type: 'slider', label: 'Size', min: 1, max: 20, unit: 'px', default: 4 },
    { id: 'tone', type: 'choice', as: 'segment', label: 'Tone', default: 'soft',
      options: [{ value: 'soft', label: 'Soft' }, { value: 'hard', label: 'Hard' }] },
    { id: 'words', type: 'text', label: 'Sample Text', default: 'Hello', previewOnly: true }
  ],
  previews: [{ name: 'Card', render: function (el) {
    var card = document.createElement('div');
    card.className = 'demo';
    el.appendChild(card);
    return function (ctx) {                       // runs now and after every change
      card.textContent = ctx.values.words;
      MyLibrary.apply(card, options(ctx.values));
    };
  } }],
  code: function (v) {
    return [{ name: 'JavaScript', filename: 'my-library.js', type: 'text/javascript',
      text: "import { apply } from 'my-library';\n\n" +
            'apply(element, ' + JSON.stringify(options(v), null, 2) + ');\n' }];
  }
});
</script>
</body>
</html>
```

Rules that keep a page honest and working:

- **The preview runs the real library.** Never imitate its output.
- **The copied code gives what the preview shows.** Build both from one function, like `options()` above, and check that the code runs on its own.
- **Return an update function from `render`,** and create elements once, outside it. Without one, the preview is rebuilt on every change. If the library can't update in place, clear what it drew before drawing again.
- **Playground redraws when a setting or theme changes, not when the window is resized.** If a canvas or chart depends on its size, watch its element with a `ResizeObserver`.
- **An update function only runs while its preview is showing.** If you start an animation, stop it when the element is no longer visible (`el.offsetParent === null`).
- **Follow the theme.** Use Playground's CSS variables (`--ink`, `--page`, `--panel`, `--line-soft`, `--accent`) for anything around the library, and `currentColor` in icons. For a color setting, `auto: 'Follow Theme', default: 'auto'` follows the ink. Pass its value through `ctx.color(value)` before giving it to the library, and leave the color out of the code while it is `'auto'`. A canvas can read colors from `ctx.api.pairing()`.
- **Set `step` on any slider with decimals.** It is 1 otherwise, and values are rounded.
- **A choice's `default` must equal one of its option values,** including its type: `4` is not `'4'`.
- **A setting hidden by `when` still reaches `code`.** Leave it out there if it doesn't apply.
- **Prefix your own class names,** so they don't meet Playground's, such as `.btn`, `.text`, `.tab` and `.preview`.
- **Write labels in Title Case,** and hints and summaries as sentences.

If the page needs settings in several panels, use `groups`, each with an icon.

### Icons

**Use [Iconoir](https://iconoir.com) for every icon, unless the person or the library specifies another set.** Use the solid version where there is one, and the regular version otherwise. Don't draw your own. Dither Shadow is an exception with its own icons, so don't copy them from there.

The `iconoir` package on npm has the solid icons as `icons/solid/<name>.svg` and all of them as `icons/regular/<name>.svg`. Only about one in five has a solid version, so when several icons would suit a panel, pick one that does. Install the package in `$LIB`, copy what is inside the `<svg>` tag, and wrap it in a `<g>`:

```js
icons: {
  size: '<g fill="none" stroke-width="1.5"><path d="…" fill="currentColor"/></g>'
},
iconGrid: { size: 24 },
groups: [{ id: 'size', name: 'Size', icon: 'size' }],
```

The `<g>` replaces attributes that were on the `<svg>` tag. Without it, regular icons turn into blobs and some solid ones lose detail. A few solid icons, such as `planet`, have details in `white`, which don't follow the theme. Use the regular version of those. `iconGrid` is needed because Iconoir is drawn on 24 units and Playground assumes 32. Iconoir's license is MIT, so add a row for the page to `THIRD-PARTY-NOTICES.md`, or for another set, follow its license.

### Pages that don't fit

If the page needs an editor with its own states or workflow, look at `examples/dither-shadow`, which uses `Playground.mount()`. Try `Playground.page()` first, since most libraries fit it.

## 5. Check it

Look at the page as well as testing it. The tests need the repository's own packages:

```sh
npm install
npx playwright install chromium
```

Save this as `examples/<library-id>/page.test.mjs` and add what matters for the library:

```js
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, open, settle, code } from '../../test/util.mjs';

const PAGE = 'examples/<library-id>/index.html';
const SHOTS = process.env.SHOTS;       // a folder, to save screenshots
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

for (const [size, width, height] of [['desktop', 1400, 900], ['phone', 390, 844]]) {
  test(`every preview draws and fits: ${size}`, async () => {
    const p = await open(browser, PAGE, { width, height });
    const views = await p.locator('#pg-views [data-view]').count();
    for (let i = 0; i < Math.max(views, 1); i++) {
      if (views) await p.locator('#pg-views [data-view]').nth(i).click();
      await settle(p);
      assert.ok(await p.locator('#canvas').evaluate(e => e.scrollWidth <= e.clientWidth), 'preview ' + i);
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/${size}-${i}.png` });
    }
    assert.deepEqual(p.errors, []);
  });
}

test('a setting changes both the preview and the code', async () => {
  const p = await open(browser, PAGE);
  const look = () => p.locator('#canvas').screenshot();
  const before = [await look(), await code(p)];
  await p.locator('[data-setting="<setting id>"] input[type=range]').fill('<another value>');
  await settle(p);
  assert.notDeepEqual(await look(), before[0]);
  assert.notEqual(await code(p), before[1]);
});
```

```sh
mkdir -p /tmp/shots && SHOTS=/tmp/shots node --test examples/<library-id>/page.test.mjs
```

Then open the screenshots, since a page can pass these tests and still look wrong, and go through this list. Fix what fails before you hand over.

- [ ] Every setting visibly changes the preview, the code or both.
- [ ] No preview-only value appears in the code.
- [ ] The copied code works in an empty page or project with the library installed.
- [ ] Each preview is readable in a light theme and a dark one.
- [ ] Nothing is cut off on a phone.
- [ ] The smallest and largest values don't break the page.
- [ ] The person's use case can be finished on this page. Go through it once, start to end.

## 6. Hand it over

Bundle the page into a folder that can be hosted anywhere, and open the result once, because this is what other people will get:

```sh
npm run bundle -- examples/<library-id>
```

It writes `out/<library-id>/index.html`. The bundler only picks up scripts and stylesheets written exactly as `<script src="…"></script>` and `<link rel="stylesheet" href="…">`, and files that a stylesheet names as `url("…")` with double quotes. Rewrite anything else in those forms.

Then tell the person, briefly:

- Where the page is and how to open it.
- What it lets them do, in terms of their use case.
- Which of the library's options you left out, and anything you assumed.
- What you checked, and anything that doesn't work.

Don't publish the page, push it or open a pull request unless the person asks. Playground's repository is public, so a page for a private library belongs in a private copy.

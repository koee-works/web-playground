/* Geist Pixel — a font showcase built with Playground.page().

   Everything here is about one font: its settings, what the four previews
   draw, and the CSS that comes out. */

(function () {
  'use strict';

  var FAMILY = '"Geist Pixel", ui-monospace, monospace';

  // The font's one axis and its own named positions on it.
  var SHAPES = [
    { value: 0, label: 'Regular' }, { value: 1, label: 'Square' }, { value: 20, label: 'Circle' },
    { value: 40, label: 'Grid' }, { value: 60, label: 'Triangle' }, { value: 80, label: 'Line' }
  ];

  /* The declarations for a style, once: the previews use them and the code
     prints them, so what is shown is what is copied. The font has one weight,
     and naming it stops a heading from being thickened by the browser. */
  function declarations(v, color) {
    var d = [['font-family', FAMILY], ['font-weight', '400'],
             ['font-size', v.size + 'px'], ['line-height', String(v.leading)]];
    if (v.tracking) d.push(['letter-spacing', v.tracking + 'em']);
    if (v.shape) d.push(['font-variation-settings', '"ELSH" ' + v.shape]);
    if (!v.ligatures) d.push(['font-variant-ligatures', 'none']);
    if (v.fractions) d.push(['font-variant-numeric', 'diagonal-fractions']);
    if (v.color !== 'auto') d.push(['color', color || v.color]);
    return d;
  }

  function dress(el, v, over) {
    el.style.cssText = '';
    declarations(v).forEach(function (d) { el.style.setProperty(d[0], d[1]); });
    Object.keys(over || {}).forEach(function (k) { el.style.setProperty(k, over[k]); });
  }

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------------- previews ---------------- */

  function specimen(el) {
    var p = el.appendChild(make('p', 'type specimen'));
    return function (ctx) {
      p.textContent = ctx.values.sample || 'Type something above';
      dress(p, ctx.values);
    };
  }

  function sizes(el) {
    var lines = [10, 12, 14, 16, 20, 24, 32, 48, 64, 96, 128].map(function (px) {
      var row = make('div', 'size-line');
      row.appendChild(make('span', 'meta', px + ' px'));
      var p = row.appendChild(make('p', 'type'));
      return { px: px, p: p, row: row };
    });
    var box = make('div', 'sizes');
    lines.forEach(function (l) { box.appendChild(l.row); });
    el.appendChild(box);
    return function (ctx) {
      lines.forEach(function (l) {
        l.p.textContent = (ctx.values.sample || 'Type something above').replace(/\s+/g, ' ');
        dress(l.p, ctx.values, { 'font-size': l.px + 'px' });
      });
    };
  }

  // The first three styles together, on something people would read.
  function inUse(el) {
    var box = el.appendChild(make('div', 'in-use'));
    var head = box.appendChild(make('h2', 'type', 'Drawn on a grid, read as a line'));
    var paras = [
      'A pixel typeface starts from a constraint. Every curve has to be told in steps, so the ' +
      'shape of a single step matters as much as the outline of the letter.',
      'Geist Pixel makes that step adjustable. The same letters can be built from squares, ' +
      'circles, triangles or lines, and the spacing stays where it was.'
    ].map(function (t) { return box.appendChild(make('p', 'type', t)); });
    var code = box.appendChild(make('pre', 'type',
      '.title {\n  font-variation-settings: "ELSH" 20;\n}'));
    box.appendChild(make('p', 'hint',
      'The heading, paragraphs and code use your first three styles, in that order.'));
    return function (ctx) {
      var s = ctx.items.map(function (x) { return x.values; });
      dress(head, s[0]);
      paras.forEach(function (p) { dress(p, s[1] || s[0]); });
      dress(code, s[2] || s[1] || s[0]);
    };
  }

  function hex(cp) { return cp.toString(16).toUpperCase().padStart(4, '0'); }
  // A combining mark needs something to sit on.
  function shown(g) { return (g[2] === 'marks' ? '\u00a0' : '') + String.fromCodePoint(g[0]); }

  function glyphs(el, ctx) {
    var KINDS = ['all', 'letters', 'numbers', 'punctuation', 'symbols', 'marks'];
    var kind = 'all', query = '', list = [], picked = GLYPHS.filter(function (g) { return g[0] === 65; })[0];
    var api = ctx.api;

    var box = el.appendChild(make('div', 'glyphs'));
    var tools = box.appendChild(make('div', 'glyph-tools'));
    var search = tools.appendChild(make('input', 'text'));
    search.type = 'search';
    search.id = 'glyph-search';
    search.placeholder = 'Name, character or code';
    search.setAttribute('aria-label', 'Search glyphs');
    var seg = tools.appendChild(make('div', 'seg'));
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Kind of glyph');
    KINDS.forEach(function (k) {
      var b = seg.appendChild(make('button', '', k.charAt(0).toUpperCase() + k.slice(1)));
      b.type = 'button';
      b.addEventListener('click', function () { kind = k; fill(); });
    });
    var count = tools.appendChild(make('span', 'meta'));
    count.setAttribute('aria-live', 'polite');

    var grid = box.appendChild(make('div', 'glyph-grid'));
    var none = box.appendChild(make('p', 'hint glyph-none'));
    none.textContent = 'No glyph matches. Try a name such as \u201carrow\u201d, or a code such as 20AC.';
    var one = box.appendChild(make('div', 'glyph-one'));
    var big = one.appendChild(make('div', 'glyph-big'));
    var name = one.appendChild(make('p', 'glyph-name'));
    var codes = one.appendChild(make('dl', 'glyph-codes'));
    var copy = one.appendChild(make('button', 'btn', 'Copy Character'));
    copy.type = 'button';
    copy.addEventListener('click', function () {
      api.copy(String.fromCodePoint(picked[0]), 'Copied ' + picked[1]);
    });

    function fill() {
      var q = query.trim().toLowerCase();
      var code = q.replace(/^(u\+|&#x|\\)/, '').replace(/;$/, '');
      list = GLYPHS.filter(function (g) {
        if (kind !== 'all' && g[2] !== kind) return false;
        if (!q) return true;
        if (Array.from(query.trim()).length === 1) return String.fromCodePoint(g[0]) === query.trim();
        return g[1].indexOf(q) !== -1 || hex(g[0]).toLowerCase() === code.padStart(4, '0');
      });
      Array.prototype.forEach.call(seg.children, function (b) {
        b.setAttribute('aria-pressed', b.textContent === kind ? 'true' : 'false');
      });
      count.textContent = list.length + (list.length === 1 ? ' glyph' : ' glyphs');
      none.hidden = list.length > 0;
      grid.hidden = !list.length;
      grid.textContent = '';
      list.forEach(function (g) {
        var b = grid.appendChild(make('button', '', shown(g)));
        b.type = 'button';
        b._glyph = g;
        b.setAttribute('aria-label', g[1]);
        b.title = g[1];
      });
      if (list.length && list.indexOf(picked) === -1) picked = list[0];
      mark();
    }

    // One tab stop for the whole grid; the arrow keys move inside it.
    function mark() {
      Array.prototype.forEach.call(grid.children, function (b) {
        var on = b._glyph === picked;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      big.textContent = shown(picked);
      name.textContent = picked[1];
      codes.textContent = '';
      [['Unicode', 'U+' + hex(picked[0])], ['HTML', '&#x' + hex(picked[0]) + ';'],
       ['CSS', '\\' + hex(picked[0])]].forEach(function (r) {
        codes.appendChild(make('dt', '', r[0]));
        codes.appendChild(make('dd', '')).appendChild(make('code', '', r[1]));
      });
    }

    grid.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) { picked = b._glyph; mark(); }
    });
    grid.addEventListener('keydown', function (e) {
      var at = list.indexOf(picked);
      var cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      var to = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - cols, ArrowDown: at + cols,
                 Home: 0, End: list.length - 1 }[e.key];
      if (to == null) return;
      e.preventDefault();
      if (!list[to]) return;
      picked = list[to];
      mark();
      grid.children[to].focus();
    });
    search.addEventListener('input', function () { query = search.value; fill(); });
    fill();

    return function (ctx) {
      var axes = ctx.values.shape ? '"ELSH" ' + ctx.values.shape : 'normal';
      grid.style.fontVariationSettings = big.style.fontVariationSettings = axes;
    };
  }

  /* ---------------- code ---------------- */

  function classNames(items) {
    var used = {};
    return items.map(function (x) {
      var c = x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'style';
      if (/^\d/.test(c)) c = 'style-' + c;
      var n = c, i = 2;
      while (used[n]) n = c + '-' + i++;
      used[n] = true;
      return n;
    });
  }

  function rule(name, v) {
    return '.' + name + ' {\n' + declarations(v).map(function (d) {
      return '  ' + d[0] + ': ' + d[1] + ';\n';
    }).join('') + '}\n';
  }

  var FACE =
    '/* Copy GeistPixelVF.woff2 from\n' +
    '   node_modules/geist/dist/fonts/geist-pixel/ to your fonts folder. */\n' +
    '@font-face {\n' +
    '  font-family: "Geist Pixel";\n' +
    '  src: url("/fonts/GeistPixelVF.woff2") format("woff2");\n' +
    '  font-weight: 400;\n' +
    '  font-style: normal;\n' +
    '  font-display: swap;\n' +
    '}\n';

  Playground.page({
    id: 'geist-pixel',
    about: {
      name: 'Geist Pixel',
      summary: 'A pixel typeface with one variable axis, which changes the shape each pixel is drawn with.',
      install: 'npm install geist',
      note: 'Then add the font face and your styles from the Code drawer.',
      links: [
        { label: 'Source on GitHub', url: 'https://github.com/vercel/geist-font' },
        { label: 'Package on npm', url: 'https://www.npmjs.com/package/geist' }
      ],
      license: 'Made by Vercel with basement.studio. SIL Open Font License 1.1.'
    },
    facts: [GLYPHS.length + ' glyphs', '1 axis', '38 kB WOFF2', 'OFL 1.1'],
    // From Iconoir (iconoir.com, MIT).
    icons: {
      shape: '<svg viewBox="0 0 24 24" fill="none"><path d="M5.21186 15.1113L2.52485 12.4243C2.29054 12.1899 2.29054 11.8101 2.52485 11.5757L5.21186 8.88873C5.44617 8.65442 5.82607 8.65442 6.06038 8.88873L8.74739 11.5757C8.9817 11.8101 8.9817 12.1899 8.74739 12.4243L6.06038 15.1113C5.82607 15.3456 5.44617 15.3456 5.21186 15.1113Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M11.5756 21.4755L8.88862 18.7885C8.6543 18.5542 8.6543 18.1743 8.88862 17.94L11.5756 15.253C11.8099 15.0187 12.1898 15.0187 12.4242 15.253L15.1112 17.94C15.3455 18.1743 15.3455 18.5542 15.1112 18.7885L12.4242 21.4755C12.1898 21.7098 11.8099 21.7098 11.5756 21.4755Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M11.5756 8.74701L8.88862 6.06001C8.6543 5.82569 8.6543 5.44579 8.88862 5.21148L11.5756 2.52447C11.8099 2.29016 12.1898 2.29016 12.4242 2.52447L15.1112 5.21148C15.3455 5.44579 15.3455 5.82569 15.1112 6.06001L12.4242 8.74701C12.1898 8.98133 11.8099 8.98133 11.5756 8.74701Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M17.9396 15.1113L15.2526 12.4243C15.0183 12.1899 15.0183 11.8101 15.2526 11.5757L17.9396 8.88873C18.174 8.65442 18.5539 8.65442 18.7882 8.88873L21.4752 11.5757C21.7095 11.8101 21.7095 12.1899 21.4752 12.4243L18.7882 15.1113C18.5539 15.3456 18.174 15.3456 17.9396 15.1113Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/></svg>',
      text: '<svg viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M2.25 3.6C2.25 2.85441 2.85442 2.25 3.6 2.25H20.4C21.1456 2.25 21.75 2.85442 21.75 3.6V20.4C21.75 21.1456 21.1456 21.75 20.4 21.75H3.6C2.85441 21.75 2.25 21.1456 2.25 20.4V3.6ZM6.25 7C6.25 6.58579 6.58579 6.25 7 6.25H12H17C17.1989 6.25 17.3897 6.32902 17.5303 6.46967C17.671 6.61032 17.75 6.80109 17.75 7V9C17.75 9.41421 17.4142 9.75 17 9.75C16.5858 9.75 16.25 9.41421 16.25 9V7.75H12.75V16.25H14C14.4142 16.25 14.75 16.5858 14.75 17C14.75 17.4142 14.4142 17.75 14 17.75H12H10C9.58579 17.75 9.25 17.4142 9.25 17C9.25 16.5858 9.58579 16.25 10 16.25H11.25V7.75H7.75V9C7.75 9.41421 7.41421 9.75 7 9.75C6.58579 9.75 6.25 9.41421 6.25 9V7Z" fill="currentColor"/></svg>'
    },
    groups: [
      { id: 'shape', name: 'Shape', icon: 'shape' },
      { id: 'text', name: 'Text', icon: 'text' }
    ],
    settings: [
      { id: 'sample', group: 'bar', type: 'text', label: 'Sample', name: 'Sample text', maxLength: 300,
        default: 'Small steps', previewOnly: true },
      { id: 'shape', group: 'shape', type: 'slider', label: 'Pixel Shape', min: 0, max: 100, step: 1,
        default: 0, stops: SHAPES },
      { id: 'size', group: 'text', type: 'slider', label: 'Size', min: 8, max: 200, unit: 'px', default: 48 },
      { id: 'leading', group: 'text', type: 'slider', label: 'Line Height', min: 0.8, max: 2, step: 0.05, default: 1.2 },
      { id: 'tracking', group: 'text', type: 'slider', label: 'Letter Spacing', min: -0.1, max: 0.3, step: 0.01,
        unit: 'em', default: 0 },
      { id: 'ligatures', group: 'text', type: 'switch', label: 'Ligatures', default: true },
      { id: 'fractions', group: 'text', type: 'switch', label: 'Fractions (1/2)', default: false },
      { id: 'color', group: 'text', type: 'color', label: 'Color', auto: 'Follow Theme', default: 'auto' }
    ],
    presets: { noun: 'style', items: [
      { name: 'Heading', values: { sample: 'Every letter is a small machine', shape: 0, size: 64, leading: 1.05, tracking: -0.02 } },
      { name: 'Body', values: { sample: 'The quick brown fox jumps over the lazy dog, one pixel at a time.', shape: 20, size: 18, leading: 1.6 } },
      { name: 'Code', values: { sample: 'const half = 1/2; // 0123456789', shape: 80, size: 16, leading: 1.6 } }
    ] },
    previews: [
      { name: 'Specimen', surfaces: false, zoom: false, render: specimen,
        hint: 'Type your own words in Sample, above.' },
      { name: 'Sizes', layout: 'page', render: sizes,
        hint: 'This style from 10 to 128 px. Line height and letter spacing scale with it.' },
      { name: 'In Use', layout: 'page', render: inUse,
        hint: 'Drag the tabs to choose which styles are the heading, body and code.' },
      { name: 'Glyphs', layout: 'page', render: glyphs,
        hint: 'Pick a glyph to see its codes. The arrow keys move between them.' }
    ],
    code: function (values, ctx) {
      var names = classNames(ctx.items);
      var at = ctx.items.map(function (x) { return x.name; }).indexOf(ctx.name);
      return [
        { name: 'This Style', filename: names[at] + '.css', type: 'text/css', text: rule(names[at], values) },
        { name: 'All Styles', filename: 'geist-pixel-styles.css', type: 'text/css',
          text: ctx.items.map(function (x, i) { return rule(names[i], x.values); }).join('\n') },
        { name: 'Font Face', filename: 'geist-pixel.css', type: 'text/css', text: FACE },
        { name: 'Next.js', filename: 'layout.js', type: 'text/javascript', text:
          "import { GeistPixel } from 'geist/font/pixel/variable';\n\n" +
          'export default function RootLayout({ children }) {\n' +
          '  return (\n    <html lang="en" className={GeistPixel.className}>\n' +
          '      <body>{children}</body>\n    </html>\n  );\n}\n' }
      ];
    }
  });
})();

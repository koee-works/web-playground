/* Playground — a shell for demoing renderers.

   Playground owns the window: menu bar, colour pairings, document tabs, a
   control bar, a tool rail, the canvas with its surface and scale controls,
   an output drawer, a resizable panel dock and a status bar. A tool owns
   what goes in them and what any of it means.

     Playground.mount(tool)

   The tool is a plain object. Every field is optional except `name`.

     id          root element id (default 'playground')
     name        shown in the menu bar and the document title
     style       which look the window takes: 'default', or a style whose
                 stylesheet is linked (styles/pixel.css gives 'pixel'). A
                 tool picks the style that suits what it renders.
     storage     { pairing, shell, drawer } localStorage keys, so two tools
                 on one origin keep separate arrangements
     icons       { name: '<svg …>' } whole SVG files, such as Iconoir's, or
                 '<path …>' bodies drawn on 32 units, with iconGrid
                 { name: 24 } for any on another grid
     intro       { html } a screen shown instead of the shell until the
                 tool calls api.showShell()
     menus       function (api) → [{ name, items: [item | null] }], asked
                 for after start(), so items can call what start() built
                 item: { label, run(), on() → checked, off() → disabled }
     badge       html placed at the right of the menu bar
     tabs        true to show the document tab row (the tool fills #tabs)
     controlbar  html for the bar above the canvas
     rail        html for the top of the tool rail
     canvas      { surfaces: true, zoom: true, stage, html, bar, float }
                 stage goes inside the scaled #zoomer; html goes beside it
                 in the #canvas; bar is a notch above the
                 canvas that content never scrolls under; float is a strip
                 floating over the canvas
     drawer      { title, head, body, open, icon, short } the output drawer
     panels      [{ id, icon, name, short, note, noteId, html }] dock groups;
                 `short` labels the panel's tab on a phone
                 a panel may also name a `category`. Panels that share one
                 are kept together under its heading, and their icons
                 stand together too, in the same order: in a notch of
                 their own, or between rules in the strip
     panelIcons  where the icons that fold the panels sit: 'side', a strip
                 down the dock (default), or 'notch', only as tall as they
                 are and laid over the top of the resize handle
     status      html for the status bar, after the ready light
     quietStatus true to show the ready light only while setBusy() is on
     start(api)  called once, with everything above in the document
     onPairing(pairing, api)  called after the person picks a pairing
     pairings    which color pairings to offer: a list of built-in ids, of
                 { id, name, page, panel, well, ink, accent } objects, or
                 both. Default: all six built-in ones.
     accent      a color for the accent, or { light, dark }. Default: the ink.

   This is the low-level contract, where a tool fills regions with HTML it
   wires up itself. Most library pages should use Playground.page() instead,
   in page.js, which builds settings, previews, presets and code from a
   description.

   The api handed to the tool:

     root, byId(id), icon(name, px), toast(msg)
     segment(id, attr, onPick), setSeg(id, attr, value)
     offerFile({ text, type, localName, hostedName, hostedToast })
     setBusy(busy, label), showIntro(), showShell(), isShellShown()
     openPanel(id), togglePanel(id), setPanel(id, open)
     setDock(open), dockOpen()   the column of panels; its icons always show
     setDrawer(open), drawerOpen(), setDrawerTitle(text)
     setZoomVisible(visible), setSurfacesVisible(visible), pairing(), copy(text, msg)

   Playground has no dependencies and knows nothing about what is rendered. */

(function (global) {
  'use strict';

  var PAIRINGS = [
    { id: 'paper',     name: 'Paper — off-white on black',
      page: '#f2f1ec', panel: '#fbfaf7', well: '#e8e6dd', ink: '#0d0d0c' },
    { id: 'sepia',     name: 'Sepia — cream on umber',
      page: '#efe6d4', panel: '#f8f1e2', well: '#e1d5bd', ink: '#2c2013' },
    { id: 'gameboy',   name: 'Handheld — olive on deep green',
      page: '#c3d0a2', panel: '#d0dbb2', well: '#aeba8c', ink: '#1e2a13' },
    { id: 'ink',       name: 'Ink — off-white on near-black',
      page: '#121211', panel: '#1d1d1a', well: '#0a0a09', ink: '#ece9e1' },
    { id: 'phosphor',  name: 'Phosphor — green on black',
      page: '#0b1310', panel: '#121f18', well: '#060c09', ink: '#79efab' },
    { id: 'amber',     name: 'Amber — amber on black',
      page: '#140f08', panel: '#1f1810', well: '#0c0804', ink: '#ffb648' }
  ];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function store(key, value) {
    if (!key) return null;
    try {
      if (arguments.length > 1) { localStorage.setItem(key, value); return value; }
      return localStorage.getItem(key);
    } catch (e) { return null; }
  }

  /* The same panels with each category's together, where its first one was. */
  function byCategory(panels) {
    var order = [];
    panels.forEach(function (p) {
      if (order.indexOf(p.category || '') === -1) order.push(p.category || '');
    });
    return order.reduce(function (all, c) {
      return all.concat(panels.filter(function (p) { return (p.category || '') === c; }));
    }, []);
  }

  function mount(tool) {
    var id = tool.id || 'playground';
    var keys = tool.storage || {};
    keys = {
      pairing: keys.pairing || 'playground/pairing',
      shell:   keys.shell   || 'playground/shell',
      drawer:  keys.drawer  || 'playground/drawer-h'
    };
    var canvasOpts = tool.canvas || {};
    var drawerOpts = tool.drawer || null;
    var notched = tool.panelIcons === 'notch';
    var panels = byCategory(tool.panels || []);
    var pairings = (tool.pairings || PAIRINGS).map(function (p) {
      return typeof p === 'string'
        ? PAIRINGS.filter(function (b) { return b.id === p; })[0] : p;
    }).filter(Boolean);
    if (!pairings.length) pairings = PAIRINGS;

    if (tool.name) document.title = tool.name;
    document.documentElement.setAttribute('data-style', tool.style || 'default');

    /* ---------------- icons ---------------- */

    // Iconoir (iconoir.com, MIT) is the icon set wherever a tool gives none of
    // its own: the filled version of an icon, or the outlined one where there
    // is no other. They are drawn on 24 units.
    var LINE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
               'stroke-linecap="round" stroke-linejoin="round">';
    var ICONS = {
      // code-brackets, settings, nav-arrow-right, info-circle
      'pg-output': LINE + '<path d="M9.00001 21L8.00001 21C6.89544 21 6.00001 20.1057 6.00001 19.0011C6.00001 17.4501 6.00001 15.3443 6 14C6 13 4.5 12 4.5 12C4.5 12 6.00001 11 6.00001 10C6.00001 8.827 6.00001 6.62207 6.00001 4.99914C6.00001 3.89457 6.89544 3 8.00001 3L9.00001 3" /><path d="M15 21L16 21C17.1046 21 18 20.1057 18 19.0011C18 17.4501 18 15.3443 18 14C18 13 19.5 12 19.5 12C19.5 12 18 11 18 10C18 8.827 18 6.62207 18 4.99914C18 3.89457 17.1046 3 16 3L15 3" /></svg>',
      'pg-settings': LINE + '<path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z"/><path d="M19.6224 10.3954L18.5247 7.7448L20 6L18 4L16.2647 5.48295L13.5578 4.36974L12.9353 2H10.981L10.3491 4.40113L7.70441 5.51596L6 4L4 6L5.45337 7.78885L4.3725 10.4463L2 11V13L4.40111 13.6555L5.51575 16.2997L4 18L6 20L7.79116 18.5403L10.397 19.6123L11 22H13L13.6045 19.6132L16.2551 18.5155C16.6969 18.8313 18 20 18 20L20 18L18.5159 16.2494L19.6139 13.598L21.9999 12.9772L22 11L19.6224 10.3954Z"/></svg>',
      'pg-fold': '<svg viewBox="0 0 24 24" stroke-width="1.5" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.71299 18.6929C8.43273 18.5768 8.25 18.3033 8.25 18V5.99998C8.25 5.69663 8.43273 5.42315 8.71299 5.30707C8.99324 5.19098 9.31583 5.25515 9.53033 5.46965L15.5303 11.4696C15.8232 11.7625 15.8232 12.2374 15.5303 12.5303L9.53033 18.5303C9.31583 18.7448 8.99324 18.809 8.71299 18.6929Z" fill="currentColor"/></svg>',
      'pg-about': '<svg viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M1.25 12C1.25 6.06294 6.06294 1.25 12 1.25C17.9371 1.25 22.75 6.06294 22.75 12C22.75 17.9371 17.9371 22.75 12 22.75C6.06294 22.75 1.25 17.9371 1.25 12ZM12 10.75C12.4142 10.75 12.75 11.0858 12.75 11.5V16.5C12.75 16.9142 12.4142 17.25 12 17.25C11.5858 17.25 11.25 16.9142 11.25 16.5V11.5C11.25 11.0858 11.5858 10.75 12 10.75ZM12.5675 8.00075C12.8446 7.69287 12.8196 7.21865 12.5117 6.94156C12.2038 6.66446 11.7296 6.68942 11.4525 6.99731L11.4425 7.00842C11.1654 7.3163 11.1904 7.79052 11.4983 8.06761C11.8062 8.34471 12.2804 8.31975 12.5575 8.01186L12.5675 8.00075Z" fill="currentColor"/></svg>'
    },
        GRID = {};
    Object.keys(tool.icons || {}).forEach(function (k) { ICONS[k] = tool.icons[k]; });
    Object.keys(tool.iconGrid || {}).forEach(function (k) { GRID[k] = tool.iconGrid[k]; });

    function icon(name, px) {
      var g = GRID[name] || 32, art = ICONS[name] || '';
      var drawn = 'viewBox="0 0 ' + g + ' ' + g + '" fill="currentColor"';
      // A whole <svg> keeps how it says to be drawn, at the size asked for.
      var file = /<svg\b([^>]*)>([\s\S]*)<\/svg>/.exec(art);
      if (file) {
        drawn = file[1].replace(/\s(width|height|class|xmlns)="[^"]*"/g, '');
        art = file[2];
      }
      return '<svg class="ico" width="' + px + '" height="' + px + '" aria-hidden="true" focusable="false" ' +
             drawn + '>' + art + '</svg>';
    }

    /* ---------------- the document ---------------- */

    var intro = null;
    if (tool.intro) {
      intro = document.createElement('div');
      intro.className = 'playground-intro';
      intro.id = id + '-intro';
      intro.hidden = true;
      intro.innerHTML = tool.intro.html || '';
      document.body.appendChild(intro);
    }

    var root = document.createElement('div');
    root.className = 'playground';
    root.id = id;
    root.setAttribute('data-tabs', tool.tabs ? 'on' : 'off');
    root.hidden = true;

    var rail = '';
    if (tool.rail) rail += tool.rail;
    if (canvasOpts.surfaces !== false) {
      rail += (rail ? '<div class="rail-sep" id="bg-sep"></div>' : '') +
        '<div class="rail-head" id="bg-head">Surface</div>' +
        '<div class="rail-seg" id="bg-seg">' +
          '<button data-bg="paper" aria-pressed="true">Paper</button>' +
          '<button data-bg="mid">Mid</button>' +
          '<button data-bg="ink">Ink</button>' +
        '</div>';
    }
    if (canvasOpts.zoom !== false) {
      rail += (rail ? '<div class="rail-sep" id="zoom-sep"></div>' : '') +
        '<div class="rail-head" id="zoom-head">Scale</div>' +
        '<div class="rail-seg" id="zoom-seg">' +
          '<button data-zoom="1" aria-pressed="true">1&times;</button>' +
          '<button data-zoom="2">2&times;</button>' +
          '<button data-zoom="4">4&times;</button>' +
        '</div>';
    }

    var drawerHTML = '';
    if (drawerOpts) {
      var open = drawerOpts.open !== false;
      drawerHTML =
        '<div class="drawer" id="drawer" data-open="' + open + '">' +
          '<div class="drawer-grip" id="drawer-grip" role="separator" ' +
               'aria-label="Resize the ' + esc((drawerOpts.title || 'output').toLowerCase()) +
               ' drawer" title="Drag to resize, double-click to reset" tabindex="0"></div>' +
          '<div class="drawer-head">' +
            '<button class="drawer-toggle" id="drawer-toggle" aria-expanded="' + open + '">' +
              '<span class="caret"></span><span id="drawer-title">' +
              esc(drawerOpts.title || 'Output') + '</span>' +
            '</button>' +
            (drawerOpts.head || '') +
          '</div>' +
          '<div class="drawer-body">' + (drawerOpts.body || '') + '</div>' +
        '</div>';
    }

    function startsCategory(i) {
      return (panels[i].category || '') !== (i ? panels[i - 1].category || '' : '');
    }
    var groups = panels.map(function (p, i) {
      return (startsCategory(i) && p.category
        ? '<h2 class="pg-cat">' + esc(p.category) + '</h2>' : '') +
        '<section class="pg" id="' + p.id + '" data-open="true">' +
        '<div class="pg-head">' +
          '<button class="pg-toggle" aria-expanded="true">' +
            '<span class="caret"></span>' + esc(p.name) +
          '</button>' +
          (p.note != null || p.noteId
            ? '<span class="pg-note"' + (p.noteId ? ' id="' + p.noteId + '"' : '') + '>' +
              (p.note || '') + '</span>'
            : '') +
        '</div>' +
        '<div class="pg-body">' + (p.html || '') + '</div>' +
        '<button class="pg-grip" aria-label="Resize this panel"></button>' +
      '</section>';
    }).join('');

    root.innerHTML =
      '<div class="menubar">' +
        '<nav class="menus" id="menus" aria-label="Main"></nav>' +
        '<div class="menubar-right">' +
          '<div class="pairing" id="pairing"' + (pairings.length < 2 ? ' hidden' : '') + ' role="group" aria-label="Colour pairing">' +
            '<span class="pairing-label">Pairing</span>' +
          '</div>' +
          (tool.badge || '') +
        '</div>' +
      '</div>' +
      (tool.tabs
        ? '<div class="tabsbar"><div class="tabs" id="tabs" role="tablist"></div></div>'
        : '') +
      (tool.controlbar
        ? '<div class="controlbar" id="controlbar">' + tool.controlbar + '</div>'
        : '') +
      '<div class="shell-main">' +
        '<div class="rail" id="rail"' + (rail ? '' : ' hidden') + '>' + rail + '</div>' +
        '<div class="stage">' +
          '<div class="canvas-wrap">' +
            (canvasOpts.bar ? '<div class="canvas-bar"><div class="notch">' + canvasOpts.bar + '</div></div>' : '') +
            '<div class="canvas" id="canvas" data-bg="paper">' +
              '<div class="zoomer" id="zoomer">' + (canvasOpts.stage || '') + '</div>' +
              (canvasOpts.html || '') +
            '</div>' +
            (canvasOpts.float ? '<div class="canvas-float">' + canvasOpts.float + '</div>' : '') +
          '</div>' +
          drawerHTML +
        '</div>' +
        (panels.length
          ? '<button class="dock-grip" id="dock-grip" aria-label="Resize the panel dock" title="Drag to resize, double-click to reset"></button>' +
            '<div class="dock" id="dock">' +
              (notched ? '<div class="dock-bar">' : '') +
              '<div class="dockrail" id="dockrail" role="tablist" aria-label="Panel groups"></div>' +
              (notched ? '</div>' : '') +
              '<div class="dockbody" id="dockbody">' + groups + '</div>' +
            '</div>'
          : '') +
      '</div>' +
      '<div class="statusbar shape-light"' + (tool.quietStatus ? ' data-quiet' : '') + '>' +
        '<span class="status-dot"></span>' +
        '<span id="st-ready">Ready</span>' +
        (tool.status ? '<span class="st-sep"></span>' + tool.status : '') +
      '</div>' +
      // On a phone the dock and the drawer become sheets over the canvas,
      // opened from this bar; on anything wider it is not shown.
      '<nav class="sheetbar" id="sheetbar" aria-label="Panels"></nav>';

    document.body.appendChild(root);

    var toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.id = 'toast';
    document.body.appendChild(toastEl);

    function byId(x) { return document.getElementById(x); }

    /* ---------------- small services ---------------- */

    var toastTimer = null;
    function toast(msg) {
      toastEl.textContent = msg;
      toastEl.setAttribute('data-show', 'true');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.setAttribute('data-show', 'false');
      }, 1700);
    }

    function segment(segId, attr, onPick) {
      var el = byId(segId);
      el.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || !el.contains(b)) return;
        Array.prototype.forEach.call(el.children, function (c) {
          c.setAttribute('aria-pressed', c === b ? 'true' : 'false');
        });
        onPick(b.getAttribute(attr));
      });
    }

    // Keep a segmented control in step when something else changes it.
    function setSeg(segId, attr, value) {
      Array.prototype.forEach.call(byId(segId).children, function (c) {
        if (!c.getAttribute) return;
        c.setAttribute('aria-pressed', c.getAttribute(attr) === value ? 'true' : 'false');
      });
    }

    // Two ways out, depending on where the page is running.
    //
    // Opened as a local file, an <a download> works and keeps the real name.
    // Published as an artifact, the frame cannot download directly — saving
    // goes through the downloads capability, whose allowlist may not take
    // the real extension, so the tool supplies a hosted name for that case.
    var downloadsReady = (global.claude && global.claude.use)
      ? global.claude.use('downloads').catch(function () { return null; })
      : Promise.resolve(null);

    function blobSave(name, text, type) {
      var url = URL.createObjectURL(new Blob([text], { type: type }));
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function offerFile(o) {
      downloadsReady.then(function (d) {
        if (!d) {
          blobSave(o.localName, o.text, o.type);
          toast('Downloaded ' + o.localName);
          return;
        }
        d.save({ filename: o.hostedName || o.localName, data: o.text }).then(
          function () { toast(o.hostedToast || ('Saved ' + (o.hostedName || o.localName))); },
          function (err) {
            var code = (err && err.code) || 'unavailable';
            if (code === 'declined') return;
            if (code === 'rate_limited') { toast('Too many saves — try again in a moment'); return; }
            toast('Could not save here — use Copy instead');
          }
        );
      });
    }

    // The ready light: filled when idle, hollow while the tool is working.
    function setBusy(busy, label) {
      byId('st-ready').textContent = busy ? (label || 'Working…') : 'Ready';
      root.setAttribute('data-busy', busy ? 'true' : 'false');
    }

    function copy(text, msg) {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        toast('Copying is not available here');
        return Promise.resolve(false);
      }
      return navigator.clipboard.writeText(text).then(
        function () { toast(msg || 'Copied'); return true; },
        function () { toast('Copying was blocked'); return false; });
    }

    /* ---------------- screens ---------------- */

    function showIntro() {
      if (!intro) return;
      root.hidden = true;
      intro.hidden = false;
    }
    function showShell() {
      if (intro) intro.hidden = true;
      root.hidden = false;
    }

    /* ---------------- canvas ---------------- */

    if (byId('bg-seg')) {
      segment('bg-seg', 'data-bg', function (v) { byId('canvas').setAttribute('data-bg', v); });
    }
    if (byId('zoom-seg')) {
      segment('zoom-seg', 'data-zoom', function (v) {
        // The wrapper is scaled, never what the tool put in it: a transform
        // on a rendered element would make it a stacking context and pull
        // anything it paints behind itself in front.
        byId('zoomer').style.transform = 'scale(' + v + ')';
      });
    }

    // The rail leaves with its last visible section rather than standing empty.
    function showSections(ids, v) {
      ids.forEach(function (x) { if (byId(x)) byId(x).hidden = !v; });
      byId('rail').hidden = !Array.prototype.some.call(byId('rail').children, function (c) {
        return !c.hidden;
      });
      // Nothing above it to be separated from.
      if (!tool.rail && byId('zoom-sep') && byId('bg-seg') && byId('bg-seg').hidden) {
        byId('zoom-sep').hidden = true;
      }
    }
    // Zoom is for inspecting one thing; a tool can hide it when it shows many.
    function setZoomVisible(v) { showSections(['zoom-sep', 'zoom-head', 'zoom-seg'], v); }
    function setSurfacesVisible(v) { showSections(['bg-sep', 'bg-head', 'bg-seg'], v); }

    /* ---------------- colour pairing ----------------
       Paper and ink. Three paper tones for page / panel / well, one ink;
       every other token is interpolated between page and ink, so a dark
       pairing needs no special casing. */

    function isDark(p) {
      var c = p.page.slice(1);
      var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 128;
    }

    var pairing = pairings.filter(function (p) { return p.id === store(keys.pairing); })[0] ||
                  pairings[0];

    function applyPairing(p, persist) {
      pairing = p;
      var r = document.documentElement.style;
      r.setProperty('--page', p.page);
      r.setProperty('--panel', p.panel);
      r.setProperty('--well', p.well);
      r.setProperty('--ink', p.ink);
      // Native controls need to know which way round this pairing is.
      var dark = isDark(p);
      var accent = p.accent || (tool.accent && typeof tool.accent === 'object'
        ? (dark ? tool.accent.dark : tool.accent.light) : tool.accent);
      if (accent) r.setProperty('--accent', accent);
      else r.removeProperty('--accent');
      r.colorScheme = dark ? 'dark' : 'light';
      document.documentElement.setAttribute('data-tone', dark ? 'dark' : 'light');
      Array.prototype.forEach.call(document.querySelectorAll('.sw'), function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-id') === p.id ? 'true' : 'false');
      });
      if (persist) store(keys.pairing, p.id);
    }

    pairings.forEach(function (p) {
      var b = document.createElement('button');
      b.className = 'sw';
      b.type = 'button';
      b.setAttribute('data-id', p.id);
      b.setAttribute('aria-pressed', p.id === pairing.id ? 'true' : 'false');
      b.title = p.name;
      b.setAttribute('aria-label', p.name);
      b.style.setProperty('--sw-paper', p.panel);
      b.style.setProperty('--sw-ink', p.ink);
      b.addEventListener('click', function () {
        applyPairing(p, true);
        if (tool.onPairing) tool.onPairing(p, api);
      });
      byId('pairing').appendChild(b);
    });
    applyPairing(pairing, false);

    /* ---------------- panel dock ---------------- */

    function setPanel(pid, isOpen) {
      var g = byId(pid);
      g.setAttribute('data-open', isOpen ? 'true' : 'false');
      g.querySelector('.pg-toggle').setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      syncDockRail();
    }
    function openPanel(pid) {
      if (isPhone()) { setSheet(pid); return; }
      setDock(true);
      setPanel(pid, true);
      byId(pid).scrollIntoView({ block: 'nearest' });
    }
    // The rail's own gesture: closed opens and scrolls to it, open closes it.
    // With the column folded away it brings the column back at that panel.
    // On a phone the same gesture opens and closes the panel's sheet.
    function togglePanel(pid) {
      if (isPhone()) { setSheet(sheet === pid ? '' : pid); return; }
      if (dockIsOpen() && byId(pid).getAttribute('data-open') === 'true') setPanel(pid, false);
      else openPanel(pid);
    }
    function syncDockRail() {
      Array.prototype.forEach.call(document.querySelectorAll('.dockrail [data-pg]'), function (b) {
        var g = byId(b.getAttribute('data-pg'));
        b.setAttribute('aria-selected', g && dockIsOpen() && g.getAttribute('data-open') === 'true' ? 'true' : 'false');
      });
    }

    /* The whole column folds away to give the canvas its width. The icons
       stay, against the edge of the window. A phone has sheets instead. */
    function dockIsOpen() { return root.getAttribute('data-dock') !== 'closed'; }
    function showDock(isOpen) {
      root.setAttribute('data-dock', isOpen ? 'open' : 'closed');
      var b = byId('dock-fold');
      b.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      b.title = (isOpen ? 'Collapse' : 'Expand') + ' Settings Column';
      b.setAttribute('aria-label', 'Settings Column');
      syncDockRail();
    }
    function setDock(isOpen) {
      if (!panels.length || isOpen === dockIsOpen()) return;
      showDock(isOpen);
      shell.dockClosed = !isOpen;
      saveShell();
    }

    // Notched, each category's icons get a notch of their own; in the strip a
    // rule divides them.
    var iconRail = byId('dockrail'), cluster = iconRail, clusters = 0;
    if (panels.length) {
      var fold = document.createElement('button');
      fold.type = 'button';
      fold.id = 'dock-fold';
      fold.innerHTML = icon('pg-fold', 16);
      fold.setAttribute('aria-controls', 'dockbody');
      fold.addEventListener('click', function () { setDock(!dockIsOpen()); });
      if (notched) {
        clusters++;
        cluster = iconRail.appendChild(document.createElement('div'));
        cluster.className = 'notch';
        cluster.setAttribute('role', 'presentation');
        cluster.appendChild(fold);
      } else {
        iconRail.appendChild(fold);
        iconRail.appendChild(document.createElement('span')).className = 'dockrail-sep';
      }
    }
    panels.forEach(function (p, i) {
      if (notched && (!i || startsCategory(i))) {
        clusters++;
        cluster = iconRail.appendChild(document.createElement('div'));
        cluster.className = 'notch';
        cluster.setAttribute('role', 'presentation');
      } else if (i && startsCategory(i)) {
        iconRail.appendChild(document.createElement('span')).className = 'dockrail-sep';
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = p.icon ? icon(p.icon, 16) : esc(p.name.charAt(0));
      b.title = (p.category ? p.category + ': ' : '') + p.name + ' — show or hide';
      b.setAttribute('aria-label', p.name);
      b.setAttribute('data-pg', p.id);
      b.addEventListener('click', function () { togglePanel(p.id); });
      cluster.appendChild(b);
      byId(p.id).querySelector('.pg-toggle').addEventListener('click', function () {
        // A sheet's heading closes the sheet; folding a lone panel would
        // leave an empty sheet behind.
        if (isPhone()) { setSheet(''); return; }
        setPanel(p.id, byId(p.id).getAttribute('data-open') !== 'true');
      });
    });
    syncDockRail();
    // The drawer is kept clear of the notch, which grows with the icons.
    if (notched) {
      root.style.setProperty('--dock-notch-h', 'calc(' + (panels.length + 1) + ' * (24px + var(--sp-4)) + ' +
        clusters + ' * (2 * var(--sp-5) + var(--sp-6)))');
    }

    if (tool.tabs) {
      var tabRow = byId('tabs');
      var markMore = function () {
        var left = tabRow.scrollLeft, past = tabRow.scrollWidth - tabRow.clientWidth - left;
        tabRow.toggleAttribute('data-more-left', left > 1);
        tabRow.toggleAttribute('data-more-right', past > 1);
      };
      tabRow.addEventListener('scroll', markMore, { passive: true });
      new ResizeObserver(markMore).observe(tabRow);
      new MutationObserver(markMore).observe(tabRow, { childList: true, subtree: true, characterData: true });
    }

    /* Sizes the person has set by dragging. Kept apart from the tool's own
       data: this is how the window is arranged, not what it shows. */
    var shell = { dockW: 0, dockClosed: false, pgH: {} };
    try {
      var got = JSON.parse(store(keys.shell) || 'null');
      if (got && typeof got === 'object') {
        shell.dockW = +got.dockW || 0;
        shell.dockClosed = got.dockClosed === true;
        shell.pgH = (got.pgH && typeof got.pgH === 'object') ? got.pgH : {};
      }
    } catch (e) {}
    function saveShell() { store(keys.shell, JSON.stringify(shell)); }

    /* One drag handler for every grip: a pointer press captures the pointer
       so the drag survives leaving the narrow target, and the arrow keys do the
       same job for anyone not using a mouse. */
    function grip(el, o) {
      var dragging = false;
      function set(v) { o.apply(Math.max(o.min, Math.min(o.max(), v))); }
      el.addEventListener('pointerdown', function (e) {
        dragging = true;
        el.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      el.addEventListener('pointermove', function (e) { if (dragging) set(o.from(e)); });
      el.addEventListener('pointerup', function () {
        if (dragging) { dragging = false; o.save(); }
      });
      el.addEventListener('keydown', function (e) {
        var d = e.key === o.less ? -24 : e.key === o.more ? 24 : 0;
        if (!d) return;
        e.preventDefault();
        set(o.now() + d);
        o.save();
      });
      // Back to the size it chooses for itself.
      if (o.reset) el.addEventListener('dblclick', function () { o.reset(); o.save(); });
    }

    if (panels.length) {
      var dock = byId('dock');
      showDock(!shell.dockClosed);
      if (shell.dockW) dock.style.setProperty('--dock-w', shell.dockW + 'px');
      grip(byId('dock-grip'), {
        min: 232,
        max: function () { return Math.max(232, root.clientWidth - 420); },
        now: function () { return dock.getBoundingClientRect().width; },
        from: function (e) { return dock.getBoundingClientRect().right - e.clientX; },
        apply: function (v) {
          dock.style.setProperty('--dock-w', Math.round(v) + 'px');
          shell.dockW = Math.round(v);
        },
        reset: function () { dock.style.removeProperty('--dock-w'); shell.dockW = 0; },
        save: saveShell,
        less: 'ArrowRight', more: 'ArrowLeft'
      });

      Array.prototype.forEach.call(document.querySelectorAll('.pg'), function (g) {
        var body = g.querySelector('.pg-body');
        var h = shell.pgH[g.id];
        if (h) { g.style.setProperty('--pg-h', h + 'px'); g.setAttribute('data-h', 'true'); }
        grip(g.querySelector('.pg-grip'), {
          min: 56,
          max: function () { return Math.max(56, byId('dockbody').clientHeight - 60); },
          now: function () { return body.getBoundingClientRect().height; },
          from: function (e) { return e.clientY - body.getBoundingClientRect().top; },
          apply: function (v) {
            g.style.setProperty('--pg-h', Math.round(v) + 'px');
            g.setAttribute('data-h', 'true');
            shell.pgH[g.id] = Math.round(v);
          },
          reset: function () {
            g.style.removeProperty('--pg-h');
            g.removeAttribute('data-h');
            delete shell.pgH[g.id];
          },
          save: saveShell,
          less: 'ArrowUp', more: 'ArrowDown'
        });
      });
    }

    /* ---------------- output drawer ---------------- */

    var drawerOpen = !!drawerOpts && drawerOpts.open !== false;

    function setDrawer(isOpen) {
      if (!drawerOpts) return;
      if (isPhone()) {
        if (isOpen) setSheet('drawer');
        else if (sheet === 'drawer') setSheet('');
        return;
      }
      drawerOpen = isOpen;
      byId('drawer').setAttribute('data-open', isOpen ? 'true' : 'false');
      byId('drawer-toggle').setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    if (drawerOpts) {
      byId('drawer-toggle').addEventListener('click', function () { setDrawer(!isDrawerOpen()); });
      var dh = parseInt(store(keys.drawer), 10) || 0;
      if (dh) byId('drawer').style.setProperty('--drawer-h', dh + 'px');
      var drawerEl = byId('drawer');
      grip(byId('drawer-grip'), {
        min: 96,
        max: function () { return root.clientHeight - 220; },
        now: function () { return drawerEl.getBoundingClientRect().height; },
        from: function (e) { return drawerEl.getBoundingClientRect().bottom - e.clientY; },
        apply: function (v) {
          drawerEl.style.setProperty('--drawer-h', Math.round(v) + 'px');
          dh = Math.round(v);
        },
        reset: function () { drawerEl.style.removeProperty('--drawer-h'); dh = 0; },
        save: function () { store(keys.drawer, dh ? String(dh) : ''); },
        less: 'ArrowDown', more: 'ArrowUp'
      });
    }

    /* ---------------- phone ----------------
       Below 640px there is no room for a canvas, a rail, a dock and a
       drawer side by side or stacked. The rail becomes a strip under the
       control bar, the canvas takes the rest, and the dock's panels and the
       drawer become sheets that rise over the bottom of the canvas, one at
       a time, from a bar of tabs at the foot of the window. The status bar
       gives its row to that bar. Wider than that, none of this applies. */

    var phoneMQ = global.matchMedia ? global.matchMedia('(max-width: 640px)') : null;
    function isPhone() { return !!(phoneMQ && phoneMQ.matches); }
    var sheet = '';

    function isDrawerOpen() { return isPhone() ? sheet === 'drawer' : drawerOpen; }

    function setSheet(x) {
      sheet = x || '';
      root.setAttribute('data-sheet', sheet);
      panels.forEach(function (p) {
        var g = byId(p.id);
        if (p.id === sheet) { g.setAttribute('data-sheet-on', ''); setPanel(p.id, true); }
        else g.removeAttribute('data-sheet-on');
      });
      if (sheet === 'drawer') byId('drawer').setAttribute('data-open', 'true');
      Array.prototype.forEach.call(byId('sheetbar').children, function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-sheet') === sheet ? 'true' : 'false');
      });
      // The sheet scrolls on its own; start each one at its top.
      var body = sheet === 'drawer' ? root.querySelector('.drawer-body')
               : sheet ? byId('dockbody') : null;
      if (body) body.scrollTop = 0;
    }

    var tabs = panels.map(function (p) {
      return { id: p.id, icon: p.icon, label: p.short || p.name };
    });
    if (drawerOpts) {
      tabs.push({ id: 'drawer', icon: drawerOpts.icon || 'pg-output',
                  label: drawerOpts.short || (drawerOpts.title || 'Output').replace(/\s*—.*$/, '') });
    }
    tabs.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-sheet', t.id);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = (t.icon ? icon(t.icon, 18) : '') + '<span></span>';
      b.querySelector('span').textContent = t.label;
      b.addEventListener('click', function () {
        if (t.id === 'drawer') setDrawer(sheet !== 'drawer');
        else togglePanel(t.id);
      });
      byId('sheetbar').appendChild(b);
    });

    // Crossing the line either way starts from no sheet, and the drawer
    // goes back to however it was left on the wide layout.
    function onPhoneChange() {
      setSheet('');
      if (drawerOpts) byId('drawer').setAttribute('data-open', drawerOpen ? 'true' : 'false');
    }
    if (phoneMQ) {
      if (phoneMQ.addEventListener) phoneMQ.addEventListener('change', onPhoneChange);
      else if (phoneMQ.addListener) phoneMQ.addListener(onPhoneChange);
    }
    setSheet('');

    /* ---------------- menus ---------------- */

    function closeMenus() {
      Array.prototype.forEach.call(document.querySelectorAll('.menu'), function (w) {
        w.removeAttribute('data-open');
        w.querySelector('button').setAttribute('aria-expanded', 'false');
      });
    }

    function openMenu(wrap) {
      wrap.setAttribute('data-open', 'true');
      wrap.querySelector('button').setAttribute('aria-expanded', 'true');
      // Placed against the viewport — the bar scrolls sideways, and a
      // scrolling box would clip a popup positioned inside it — and pulled
      // back in if it would hang off the right edge.
      var btn = wrap.querySelector('button').getBoundingClientRect();
      var pop = wrap.querySelector('.menu-pop');
      pop.style.top = Math.round(btn.bottom) + 'px';
      pop.style.left = '0px';
      var w = pop.getBoundingClientRect().width;
      pop.style.left = Math.round(
        Math.max(4, Math.min(btn.left, document.documentElement.clientWidth - w - 4))) + 'px';
      // Ticks and disabled items depend on the tool's state, so ask on open.
      Array.prototype.forEach.call(wrap.querySelectorAll('.menu-pop button'), function (mb) {
        var it = mb._item;
        if (!it) return;
        if (it.off) mb.disabled = !!it.off();
        if (it.on) mb.setAttribute('aria-checked', it.on() ? 'true' : 'false');
      });
    }

    function buildMenus(list) {
      // The drawer and the pairings are the shell's, so the shell puts them
      // in View, making the menu if the tool has none.
      var view = list.filter(function (m) { return m.name === 'View'; })[0];
      if (!view) {
        view = { name: 'View', items: [] };
        var help = list.map(function (m) { return m.name; }).indexOf('Help');
        list.splice(help === -1 ? list.length : help, 0, view);
      }
      if (view.items.length && (panels.length || drawerOpts)) view.items.push(null);
      if (panels.length) {
        view.items.push({
          label: 'Settings Column',
          wideOnly: true,
          on: dockIsOpen,
          run: function () { setDock(!dockIsOpen()); }
        });
      }
      if (drawerOpts) {
        view.items.push({
          label: (drawerOpts.menuLabel || ((drawerOpts.title || 'Output').replace(/\s*—.*$/, '') + ' Drawer')),
          on: function () { return isDrawerOpen(); },
          run: function () { setDrawer(!isDrawerOpen()); }
        });
      }
      // On a phone the swatches leave the menu bar, so the pairings are
      // listed here instead. Wider, the swatches are right there.
      if (view.items.length && pairings.length > 1) view.items.push({ rule: true, phoneOnly: true });
      if (pairings.length > 1) pairings.forEach(function (p) {
        view.items.push({
          label: p.name.replace(/\s*—.*$/, ''),
          phoneOnly: true,
          on: function () { return pairing.id === p.id; },
          run: function () {
            applyPairing(p, true);
            if (tool.onPairing) tool.onPairing(p, api);
          }
        });
      });

      var bar = byId('menus');
      bar.innerHTML = '';
      list.forEach(function (m) {
        var wrap = document.createElement('div');
        wrap.className = 'menu';
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = m.name;
        b.setAttribute('aria-haspopup', 'true');
        b.setAttribute('aria-expanded', 'false');
        var pop = document.createElement('div');
        pop.className = 'menu-pop';
        pop.setAttribute('role', 'menu');

        m.items.forEach(function (it) {
          if (!it || it.rule) {
            var r = document.createElement('div');
            r.className = 'menu-rule' + (it && it.phoneOnly ? ' phone-only' : '');
            pop.appendChild(r);
            return;
          }
          var mb = document.createElement('button');
          mb.type = 'button';
          mb.setAttribute('role', 'menuitem');
          mb.textContent = it.label;
          var mk = document.createElement('span');
          mk.className = 'mk';
          mb.appendChild(mk);
          mb._item = it;
          if (it.phoneOnly) mb.classList.add('phone-only');
          if (it.wideOnly) mb.classList.add('wide-only');
          if (!it.run) mb.disabled = true;
          mb.addEventListener('click', function () {
            closeMenus();
            if (it.run) it.run();
          });
          pop.appendChild(mb);
        });

        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var isOpen = wrap.getAttribute('data-open') === 'true';
          closeMenus();
          if (!isOpen) openMenu(wrap);
        });
        // Once one menu is open, sliding across the bar opens the next, the
        // way a desktop menu bar behaves.
        b.addEventListener('mouseenter', function () {
          if (document.querySelector('.menu[data-open="true"]')) {
            closeMenus();
            openMenu(wrap);
          }
        });

        wrap.appendChild(b);
        wrap.appendChild(pop);
        bar.appendChild(wrap);
      });
    }

    document.addEventListener('click', closeMenus);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (document.querySelector('.menu[data-open="true"]')) closeMenus();
      else if (sheet) setSheet('');
    });

    /* ---------------- hand over ---------------- */

    var api = {
      root: root,
      byId: byId,
      icon: icon,
      toast: toast,
      segment: segment,
      setSeg: setSeg,
      offerFile: offerFile,
      setBusy: setBusy,
      showIntro: showIntro,
      showShell: showShell,
      isShellShown: function () { return !root.hidden; },
      openPanel: openPanel,
      togglePanel: togglePanel,
      setPanel: setPanel,
      setDock: setDock,
      dockOpen: dockIsOpen,
      setDrawer: setDrawer,
      drawerOpen: function () { return isDrawerOpen(); },
      isPhone: isPhone,
      setSheet: function (x) { setSheet(x); },
      setDrawerTitle: function (t) { if (byId('drawer-title')) byId('drawer-title').textContent = t; },
      setZoomVisible: setZoomVisible,
      setSurfacesVisible: setSurfacesVisible,
      copy: copy,
      pairing: function () { return pairing; }
    };

    // The tool starts first, so its menus can call into what it built.
    if (tool.start) tool.start(api);
    buildMenus(tool.menus ? tool.menus(api) : []);
    if (!intro) showShell();
    return api;
  }

  global.Playground = { mount: mount, PAIRINGS: PAIRINGS };
})(typeof window !== 'undefined' ? window : this);


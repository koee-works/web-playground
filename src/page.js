/* Playground.page(def) — a library page from a description.

   Playground supplies the settings, preview switcher, presets, undo, saving,
   code drawer, share link and about section. The page says what goes in
   them. Only `about.name`, one preview and `code` are required; a part that
   is left out is not drawn.

     id         used for storage; keep it stable
     style, icons, iconGrid, pairings, accent     as in Playground.mount()
     panelIcons 'notch' (default) or 'side', as in Playground.mount()
     about      { name, summary, install, note, license,
                  links: [{ label, url }] }
     facts      [text] short facts about the library, for the status bar
     groups     [{ id, name, note, icon, short, category }] the panels settings
                go in. Panels that share a category are kept together under
                its heading, and so are their icons
     settings   the list Playground.settings() takes, plus
                  default       its starting value
                  previewOnly   true when it changes only what is shown.
                                code() never sees it.
                  group         a group's id, or 'bar' for the control bar.
                                Default: the first group.
     previews   [{ id, name, layout, surfaces, zoom, render(el, ctx) }]
                  layout    'center'  one thing in the middle (default)
                            'board'   several, each at its own size
                            'page'    full width, scrolls
                  hint      a line for the status bar while it is showing
                  surfaces  offer paper / mid / ink. Default: not for 'page'
                  zoom      offer 1x / 2x / 4x. Default: only for 'center'
                  render    draws into el. Return a function (ctx) to be
                            called now and on each change; return nothing to have el
                            emptied and render called again.
     presets    { noun, items: [{ name, values }] } a tab for each, which
                the person can rename, reorder, duplicate, delete, save and load
     code       function (values, ctx) → [{ name, text, filename, type }]
     panels     extra dock panels: [{ id, name, note, icon, category, render(el, ctx) }].
                render may return an update function, as a preview's does.
     start(ctx) called once, after everything above exists

   ctx: { values, name, items: [{ name, values }],
          set(id, value), or set({ id: value, … }) to change several as one
          thing to undo,
          color(value) → a CSS color ('auto' becomes the ink), api } */

(function (Playground) {
  'use strict';

  // Labels capitalize each word; sentences are written as sentences.

  var LINK = 's-';              // marks a shared link's hash

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  // A published page's address only carries letters, digits and hyphens.
  function toHex(text) {
    return Array.prototype.map.call(new TextEncoder().encode(text), function (b) {
      return (b < 16 ? '0' : '') + b.toString(16);
    }).join('');
  }
  function fromHex(hex) {
    var bytes = (hex.match(/../g) || []).map(function (h) { return parseInt(h, 16); });
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* Lets the .tab-box children of `row` be dragged into another order.
     moved(from, to) is called once, on dropping. A mouse picks a tab up by
     moving; a finger holds it first, because moving scrolls the row. The
     others make room as it passes. The order itself only changes on the drop,
     so Escape can put everything back. */
  function sortable(row, moved) {
    var d = null;               // the drag under way
    function at() { return d.x - row.getBoundingClientRect().left + row.scrollLeft; }

    function lift() {
      d.lifted = true;
      d.grab = at();
      d.spots = d.boxes.map(function (b) { return { left: b.offsetLeft, width: b.offsetWidth }; });
      d.gap = d.spots[1].left - d.spots[0].left - d.spots[0].width;
      d.box.setAttribute('data-lifted', '');
      row.setAttribute('data-sorting', '');
      d.timer = requestAnimationFrame(edge);
    }
    function place() {
      var me = d.spots[d.from], last = d.spots[d.spots.length - 1];
      var by = Math.max(d.spots[0].left - me.left,
        Math.min(last.left + last.width - me.left - me.width, at() - d.grab));
      var left = me.left + by, right = left + me.width;
      // A neighbor gives way once the tab covers its middle.
      d.to = d.from;
      d.spots.forEach(function (s, i) {
        var mid = s.left + s.width / 2;
        if (i < d.from && left < mid) d.to = Math.min(d.to, i);
        if (i > d.from && right > mid) d.to = i;
      });
      d.boxes.forEach(function (b, i) {
        var shift = i === d.from ? by
          : i > d.from && i <= d.to ? -(me.width + d.gap)
          : i < d.from && i >= d.to ? me.width + d.gap : 0;
        b.style.transform = shift ? 'translateX(' + shift + 'px)' : '';
      });
    }
    // Held near either end, a long row scrolls along.
    function edge() {
      var r = row.getBoundingClientRect();
      var by = d.x < r.left + 28 ? -6 : d.x > r.right - 28 ? 6 : 0;
      if (by) { row.scrollLeft += by; place(); }
      d.timer = requestAnimationFrame(edge);
    }
    function end(drop) {
      if (!d) return;
      var was = d;
      d = null;
      clearTimeout(was.hold);
      cancelAnimationFrame(was.timer);
      if (!was.lifted) return;
      was.boxes.forEach(function (b) { b.style.transform = ''; });
      was.box.removeAttribute('data-lifted');
      row.removeAttribute('data-sorting');
      // Letting go of a drag is not a click on the tab.
      var stop = function (e) { e.stopPropagation(); e.preventDefault(); };
      window.addEventListener('click', stop, true);
      setTimeout(function () { window.removeEventListener('click', stop, true); }, 0);
      if (drop && was.to !== was.from) moved(was.from, was.to);
    }

    row.addEventListener('pointerdown', function (e) {
      var box = e.target.closest('.tab-box');
      if (d || e.button || !box || e.target.closest('.tab-close')) return;
      var boxes = Array.prototype.slice.call(row.querySelectorAll('.tab-box'));
      if (boxes.length < 2) return;
      d = { id: e.pointerId, x: e.clientX, startX: e.clientX, box: box, boxes: boxes,
            from: boxes.indexOf(box), to: boxes.indexOf(box), touch: e.pointerType === 'touch' };
      if (d.touch) d.hold = setTimeout(lift, 350);
    });
    window.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      d.x = e.clientX;
      if (!d.lifted) {
        if (Math.abs(d.x - d.startX) < 5) return;
        if (d.touch) { end(false); return; }
        d.x = d.startX; lift(); d.x = e.clientX;
      }
      place();
    });
    window.addEventListener('pointerup', function (e) { if (d && e.pointerId === d.id) end(true); });
    window.addEventListener('pointercancel', function (e) { if (d && e.pointerId === d.id) end(false); });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && d && d.lifted) { e.stopPropagation(); end(false); }
    }, true);
    // Once a finger has picked a tab up, moving it must not scroll the row.
    row.addEventListener('touchmove', function (e) { if (d && d.lifted) e.preventDefault(); }, { passive: false });
    row.addEventListener('contextmenu', function (e) { if (d && d.touch) e.preventDefault(); });
  }

  function page(def) {
    if (!def.about || !def.about.name) throw new Error('Playground.page: about.name is required');
    if (!def.previews || !def.previews.length) throw new Error('Playground.page: at least one preview is required');
    if (!def.code) throw new Error('Playground.page: code is required');

    var about = def.about;
    var id = def.id || about.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    var noun = (def.presets && def.presets.noun) || 'preset';
    var Noun = noun.charAt(0).toUpperCase() + noun.slice(1);
    var settings = def.settings || [];
    var groups = def.groups || [{ id: 'settings', name: 'Settings' }];
    settings.forEach(function (d) { if (!d.group) d.group = groups[0].id; });
    var bar = settings.filter(function (d) { return d.group === 'bar'; });
    var STORE = 'playground/' + id + '/v1';

    /* ---------------- the values ---------------- */

    function startValues(own) {
      var v = {};
      settings.forEach(function (d) {
        v[d.id] = Playground.cleanValue(d, own && own[d.id], d.default);
      });
      return v;
    }
    // `start` is what Reset goes back to, so a preset resets to itself.
    function item(name, values, start) {
      return { name: String(name || Noun).slice(0, 60), values: startValues(values),
               start: startValues(start || values) };
    }
    function firstItems() {
      return def.presets && def.presets.items && def.presets.items.length
        ? def.presets.items.map(function (p) { return item(p.name, p.values); })
        : [item(def.presets ? Noun : about.name)];
    }
    function readItems(list) {
      if (!Array.isArray(list)) return null;
      list = list.filter(function (x) { return x && typeof x === 'object' && x.values; });
      if (!list.length) return null;
      return list.slice(0, def.presets ? 100 : 1)
        .map(function (x) { return item(x.name, x.values, x.start); });
    }

    var state = { items: null, active: 0 };
    try {
      var kept = JSON.parse(localStorage.getItem(STORE) || 'null');
      state.items = kept && readItems(kept.items);
      state.active = (kept && kept.active) || 0;
    } catch (e) {}
    if (!state.items) state.items = firstItems();
    if (!state.items[state.active]) state.active = 0;

    function current() { return state.items[state.active]; }

    /* ---------------- undo ----------------
       A drag is many small changes and one thing to undo, so changes to the
       same setting that follow closely share an entry. */

    var past = [], future = [], lastKey = '', lastAt = 0;
    function remember(key) {
      var at = Date.now();
      if (!key || key !== lastKey || at - lastAt > 800) {
        past.push(JSON.stringify(state));
        if (past.length > 100) past.shift();
      }
      future = [];
      lastKey = key || '';
      lastAt = at;
    }
    function travel(from, to) {
      if (!from.length) return;
      to.push(JSON.stringify(state));
      state = JSON.parse(from.pop());
      lastKey = '';
      redraw();
    }
    function undo() { travel(past, future); }
    function redo() { travel(future, past); }

    function set(key, value) {
      var next = {};
      if (typeof key === 'object') next = key; else next[key] = value;
      var keys = Object.keys(next).filter(function (k) { return current().values[k] !== next[k]; });
      if (!keys.length) return;
      remember(state.active + '/' + Object.keys(next).join());
      keys.forEach(function (k) { current().values[k] = next[k]; });
      redraw();
    }

    var same = function (a, b) {
      return settings.every(function (d) { return a[d.id] === b[d.id]; });
    };
    function changedIn(group) {
      return settings.some(function (d) {
        return (!group || d.group === group) && current().values[d.id] !== current().start[d.id];
      });
    }
    function reset(group) {
      if (!changedIn(group)) return;
      remember();
      settings.forEach(function (d) {
        if (!group || d.group === group) current().values[d.id] = current().start[d.id];
      });
      redraw();
    }

    /* ---------------- presets ---------------- */

    function freeName(base) {
      var taken = state.items.map(function (x) { return x.name; }), n = 2;
      base = base.replace(/ \d+$/, '');
      while (taken.indexOf(base + ' ' + n) !== -1) n++;
      return base + ' ' + n;
    }
    function addItem(x) {
      remember();
      state.items.splice(state.active + 1, 0, x);
      state.active += 1;
      redraw();
    }
    function duplicate() {
      addItem(item(freeName(current().name), current().values));
    }
    function removeItem(i) {
      if (state.items.length < 2) return;
      var gone = state.items[i].name;
      remember();
      state.items.splice(i, 1);
      // Deleting another tab leaves the one being edited in front.
      if (i <= state.active) state.active = Math.max(0, state.active - 1);
      lastKey = '';
      redraw();
      api.toast('Deleted ' + gone + '. Undo is in the Edit menu.');
    }
    var focusOn = null;           // a preset whose tab takes the focus
    function moveItem(from, to) {
      if (to < 0 || to >= state.items.length || to === from) return;
      remember();
      var front = current();
      state.items.splice(to, 0, state.items.splice(from, 1)[0]);
      state.active = state.items.indexOf(front);
      lastKey = '';
      redraw();
    }
    function saveFile() {
      api.offerFile({
        text: JSON.stringify({ playground: id, items: state.items }, null, 2),
        type: 'application/json', localName: id + '-' + noun + 's.json'
      });
    }
    function loadFile(file) {
      if (!file) return;
      var r = new FileReader();
      r.onload = function () {
        var got = null;
        try {
          var v = JSON.parse(r.result);
          if (v && v.playground === id) got = readItems(v.items);
        } catch (e) {}
        if (!got) { api.toast('That file has no ' + about.name + ' ' + noun + 's'); return; }
        remember();
        state.items = got;
        state.active = 0;
        redraw();
        api.toast('Loaded ' + got.length + ' ' + noun + (got.length === 1 ? '' : 's'));
      };
      r.readAsText(file);
    }

    /* ---------------- share link ----------------
       The current settings, in the page's own address. What arrives is
       cleaned like any other outside value, and opens beside the person's
       own presets rather than over them. */

    function share() {
      var c = current(), v = {};
      settings.forEach(function (d) { if (c.values[d.id] !== d.default) v[d.id] = c.values[d.id]; });
      var hash = LINK + toHex(JSON.stringify({ n: c.name, p: view.id, v: v }));
      ownHash = hash;
      location.hash = hash;
      // Inside a frame the page cannot know the address people see.
      if (window.top !== window) {
        api.toast('Added to this page\u2019s address. Copy it from the address bar.');
        return;
      }
      api.copy(location.href, 'Link copied');
    }
    var ownHash = '';
    function openShared() {
      var h = location.hash.replace(/^#/, '');
      if (h.indexOf(LINK) !== 0 || h === ownHash) return;
      ownHash = h;
      var got;
      try { got = JSON.parse(fromHex(h.slice(LINK.length))); } catch (e) { return; }
      if (!got || typeof got !== 'object') return;
      var x = item(got.n, got.v);
      var at = state.items.map(function (i) { return same(i.values, x.values); }).indexOf(true);
      if (at !== -1) state.active = at;
      else if (def.presets) { remember(); state.items.push(x); state.active = state.items.length - 1; }
      else { remember(); state.items[0].values = x.values; }
      var p = previews.filter(function (y) { return y.id === got.p; })[0];
      if (p) view = p;
    }

    /* ---------------- the regions ---------------- */

    var previews = def.previews.map(function (p) {
      var layout = p.layout || 'center';
      return {
        def: p, id: p.id || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: p.name,
        layout: layout,
        surfaces: p.surfaces != null ? p.surfaces : layout !== 'page',
        zoom: p.zoom != null ? p.zoom : layout === 'center',
        el: null, update: null, built: false
      };
    });
    var view = previews[0];
    var api, form, barForm, snippets = [], snip = 0, custom = [];

    var panels = groups.map(function (g) {
      return { id: 'panel-' + g.id, name: g.name, note: g.note, short: g.short, category: g.category,
               icon: g.icon || 'pg-settings',
               html: '<div data-group="' + g.id + '"></div>' +
                     '<button class="btn pg-reset" type="button" data-reset="' + g.id + '">Reset</button>' };
    });
    (def.panels || []).forEach(function (p) {
      panels.push({ id: 'panel-' + p.id, name: p.name, note: p.note, short: p.short, category: p.category,
                    icon: p.icon, html: '<div data-custom="' + p.id + '"></div>' });
    });
    panels.push({ id: 'panel-about', name: 'About', icon: 'pg-about', html: '<div class="about"></div>' });

    Playground.mount({
      id: id, name: about.name, style: def.style, icons: def.icons, iconGrid: def.iconGrid,
      pairings: def.pairings, accent: def.accent,
      storage: { pairing: 'playground/' + id + '/pairing', shell: 'playground/' + id + '/shell',
                 drawer: 'playground/' + id + '/drawer-h' },
      badge: (about.install ? '<button class="btn" id="pg-install" type="button">Install</button>' : '') +
             '<button class="btn" id="pg-share" type="button">Share Link</button>',
      tabs: !!def.presets,
      panelIcons: def.panelIcons || 'notch',
      controlbar: def.presets || bar.length
        ? (def.presets
            ? '<label class="cb-lbl" for="pg-item-name">' + Noun + '</label>' +
              '<input class="text cb-item" id="pg-item-name" maxlength="60" autocomplete="off">' : '') +
          (def.presets && bar.length ? '<span class="cb-sep"></span>' : '') +
          (bar.length ? '<div id="pg-bar" style="display:contents"></div>' : '')
        : '',
      canvas: {
        bar: previews.length > 1 ? '<div class="seg" id="pg-views" role="group" aria-label="Preview"></div>' : ''
      },
      drawer: {
        title: 'Code',
        head: '<div class="seg" id="pg-snips" role="group" aria-label="Snippet"></div>' +
          '<span class="meta" id="pg-size"></span><span class="cb-spacer"></span>' +
          '<div class="btn-row">' +
            '<button class="btn" id="pg-download" type="button">Download</button>' +
            '<button class="btn btn--primary" id="pg-copy" type="button">Copy Code</button>' +
          '</div>',
        body: '<pre class="out" id="pg-out" tabindex="0" aria-label="Code"></pre>' +
              '<input type="file" id="pg-file" accept="application/json,.json" hidden>'
      },
      panels: panels,
      quietStatus: true,
      status: '<b id="pg-status"></b><span class="st-sep" id="pg-hint-sep"></span>' +
        '<span class="st-note" id="pg-hint"></span><span class="cb-spacer"></span>' +
        '<span class="st-facts" id="pg-facts"></span>',
      onPairing: function () { redraw(); },
      start: start,
      menus: menus
    });
    return api;

    function ctx() {
      return {
        values: copyOf(current().values),
        name: current().name,
        items: state.items.map(function (x) { return { name: x.name, values: copyOf(x.values) }; }),
        set: set, color: color, api: api
      };
    }
    function color(v) { return v === 'auto' ? api.pairing().ink : v; }

    /* ---------------- start ---------------- */

    function start(given) {
      api = given;
      var byId = api.byId;

      previews.forEach(function (p) {
        p.el = make('div', 'preview');
        p.el.id = 'preview-' + p.id;
        p.el.hidden = true;
        (p.layout === 'center' ? byId('zoomer') : byId('canvas')).appendChild(p.el);
        if (previews.length < 2) return;
        var b = make('button', '', p.name);
        b.type = 'button';
        b.setAttribute('data-view', p.id);
        b.addEventListener('click', function () { show(p); });
        byId('pg-views').appendChild(b);
      });

      settings.forEach(function (d) {
        if (d.type === 'color' && d.auto && !d.shown) d.shown = function () { return api.pairing().ink; };
      });
      var model = { get: function () { return current().values; }, set: set };
      var boxes = {};
      groups.forEach(function (g) { boxes[g.id] = api.root.querySelector('[data-group="' + g.id + '"]'); });
      form = Playground.settings(boxes, settings.filter(function (d) { return d.group !== 'bar'; }), model);
      if (bar.length) barForm = Playground.settings(byId('pg-bar'), bar, model);

      Array.prototype.forEach.call(api.root.querySelectorAll('[data-reset]'), function (b) {
        b.addEventListener('click', function () { reset(b.getAttribute('data-reset')); });
      });

      buildAbout(api.root.querySelector('.about'));
      if (byId('pg-install')) {
        byId('pg-install').addEventListener('click', function () { api.openPanel('panel-about'); });
      }
      byId('pg-share').addEventListener('click', share);

      if (def.presets) {
        byId('pg-item-name').addEventListener('input', function () {
          remember('name/' + state.active);
          current().name = this.value || Noun;
          redraw();
        });
      }

      byId('pg-copy').addEventListener('click', function () {
        api.copy(snippets[snip].text, 'Copied ' + snippets[snip].name);
      });
      byId('pg-download').addEventListener('click', function () {
        var s = snippets[snip];
        // Hosted pages may only save some extensions, so name a second one.
        api.offerFile({ text: s.text, type: s.type || 'text/plain', localName: s.filename,
          hostedName: s.filename + '.txt',
          hostedToast: 'Saved as ' + s.filename + '.txt. Remove .txt before you use it.' });
      });
      byId('pg-file').addEventListener('change', function () {
        loadFile(this.files && this.files[0]);
        this.value = '';
      });

      document.addEventListener('keydown', function (e) {
        if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'z') return;
        // A text field has an undo of its own.
        var t = e.target;
        if (t.matches && t.matches('textarea, input:not([type=range]):not([type=checkbox]):not([type=color])')) return;
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      });

      openShared();
      window.addEventListener('hashchange', function () { openShared(); show(view); });

      (def.panels || []).forEach(function (p) {
        var box = api.root.querySelector('[data-custom="' + p.id + '"]');
        custom.push({ def: p, el: box, update: null, built: false });
      });
      if (def.presets) {
        sortable(api.byId('tabs'), moveItem);
        // Beside the tabs, not among them, so it stays put when they scroll.
        var add = make('button', 'tab-add', '+');
        add.type = 'button';
        add.title = 'New ' + Noun;
        add.setAttribute('aria-label', 'New ' + noun);
        add.addEventListener('click', duplicate);
        api.byId('tabs').parentNode.appendChild(add);
      }
      api.byId('pg-facts').textContent = (def.facts || []).join(' \u00b7 ');
      if (def.start) def.start(ctx());
      show(view);
    }

    function buildAbout(box) {
      if (about.summary) box.appendChild(make('p', '', about.summary));
      if (about.install) {
        var row = make('div', 'about-cmd');
        row.appendChild(make('code', '', about.install));
        var b = make('button', 'btn', 'Copy');
        b.type = 'button';
        b.setAttribute('aria-label', 'Copy the install command');
        b.addEventListener('click', function () { api.copy(about.install, 'Copied the install command'); });
        row.appendChild(b);
        box.appendChild(row);
      }
      if (about.note) box.appendChild(make('p', '', about.note));
      if (about.links && about.links.length) {
        var links = make('div', 'about-links');
        about.links.forEach(function (l) {
          var a = make('a', '', l.label);
          a.href = l.url;
          a.target = '_blank';
          a.rel = 'noopener';
          links.appendChild(a);
        });
        box.appendChild(links);
      }
      if (about.license) box.appendChild(make('p', 'meta', about.license));
    }

    /* ---------------- drawing ---------------- */

    function show(p) {
      view = p;
      var canvas = api.byId('canvas');
      canvas.setAttribute('data-layout', p.layout);
      canvas.scrollTop = 0;
      api.byId('zoomer').hidden = p.layout !== 'center';
      previews.forEach(function (x) { x.el.hidden = x !== p; });
      if (previews.length > 1) api.setSeg('pg-views', 'data-view', p.id);
      api.setSurfacesVisible(p.surfaces);
      api.setZoomVisible(p.zoom);
      redraw();
    }

    // Both previews and custom panels draw themselves this way.
    function paint(x, c) {
      if (x.update) { x.update(c); return; }
      if (x.built) x.el.textContent = '';
      var again = x.def.render(x.el, c);
      x.built = true;
      if (typeof again === 'function') { x.update = again; again(c); }
    }

    var frame = 0;
    function redraw() {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0;
        var c = ctx();
        if (def.presets) drawTabs();
        form.sync();
        if (barForm) barForm.sync();
        Array.prototype.forEach.call(api.root.querySelectorAll('[data-reset]'), function (b) {
          b.disabled = !changedIn(b.getAttribute('data-reset'));
        });
        paint(view, c);
        custom.forEach(function (x) { paint(x, c); });
        drawCode(c);
        api.byId('pg-status').textContent = (def.presets ? current().name + ' \u00b7 ' : '') + view.name;
        api.byId('pg-hint').textContent = view.def.hint || '';
        api.byId('pg-hint-sep').hidden = !view.def.hint;
        try {
          localStorage.setItem(STORE, JSON.stringify(state));
        } catch (e) {}
      });
    }

    var front = null;             // the preset whose tab was last in front
    function drawTabs() {
      var name = api.byId('pg-item-name');
      if (document.activeElement !== name) name.value = current().name;
      var tabs = api.byId('tabs');
      var hadFocus = tabs.contains(document.activeElement);
      var scrolled = tabs.scrollLeft;
      tabs.textContent = '';
      state.items.forEach(function (x, i) {
        var b = make('button', 'tab', x.name);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', i === state.active ? 'true' : 'false');
        b.addEventListener('click', function () { state.active = i; lastKey = ''; redraw(); });
        b.title = state.items.length > 1 ? 'Drag to reorder, or press Shift with the left or right arrow' : '';
        b.addEventListener('keydown', function (e) {
          var by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
          if (!by || !e.shiftKey) return;
          e.preventDefault();
          focusOn = x;
          moveItem(i, i + by);
        });
        var box = tabs.appendChild(make('span', 'tab-box'));
        box.setAttribute('role', 'presentation');
        box.appendChild(b);
        // The last one stays: the page always edits something.
        if (state.items.length > 1) {
          var close = make('button', 'tab-close');
          close.type = 'button';
          close.title = 'Delete ' + x.name;
          close.setAttribute('aria-label', 'Delete ' + x.name);
          close.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">' +  // Iconoir's xmark
            '<path d="M6.75827 17.2426L12.0009 12M17.2435 6.75736L12.0009 12M12.0009 12L6.75827 6.75736M12.0009 12L17.2435 17.2426" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
          close.addEventListener('click', function () { removeItem(i); });
          box.appendChild(close);
        }
        if (hadFocus && x === (focusOn || current())) b.focus();
      });
      tabs.scrollLeft = scrolled;
      // A tab that has just come to the front is brought into view.
      if (current() !== front) {
        front = current();
        var on = tabs.children[state.active];
        var over = on.getBoundingClientRect(), row = tabs.getBoundingClientRect();
        if (over.left < row.left + 24) tabs.scrollLeft += over.left - row.left - 24;
        else if (over.right > row.right - 24) tabs.scrollLeft += over.right - row.right + 24;
      }
      focusOn = null;
    }

    function drawCode(c) {
      // Preview-only settings are taken out here, so they cannot leak.
      var hidden = settings.filter(function (d) { return d.previewOnly; });
      c = copyOf({ values: c.values, name: c.name, items: c.items });
      c.color = color;
      [c].concat(c.items).forEach(function (x) {
        hidden.forEach(function (d) { delete x.values[d.id]; });
      });
      snippets = def.code(c.values, c);
      if (!snippets[snip]) snip = 0;

      var seg = api.byId('pg-snips');
      seg.hidden = snippets.length < 2;
      while (seg.children.length > snippets.length) seg.removeChild(seg.lastChild);
      snippets.forEach(function (s, i) {
        var b = seg.children[i];
        if (!b) {
          b = seg.appendChild(make('button'));
          b.type = 'button';
          b.addEventListener('click', function () { snip = i; redraw(); });
        }
        b.textContent = s.name;
        b.setAttribute('aria-pressed', i === snip ? 'true' : 'false');
      });
      var text = snippets[snip].text;
      if (api.byId('pg-out').textContent !== text) api.byId('pg-out').textContent = text;
      var bytes = new Blob([text]).size;
      api.byId('pg-size').textContent = bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(1) + ' kB';
      api.byId('pg-download').hidden = !snippets[snip].filename;
    }

    /* ---------------- menus ---------------- */

    function menus() {
      var click = function (x) { return function () { api.byId(x).click(); }; };
      var file = [];
      if (def.presets) {
        file.push(
          { label: 'Duplicate ' + Noun, run: duplicate },
          { label: 'Delete ' + Noun, run: function () { removeItem(state.active); }, off: function () { return state.items.length < 2; } },
          { label: 'Move ' + Noun + ' Left', run: function () { moveItem(state.active, state.active - 1); },
            off: function () { return state.active === 0; } },
          { label: 'Move ' + Noun + ' Right', run: function () { moveItem(state.active, state.active + 1); },
            off: function () { return state.active === state.items.length - 1; } },
          null);
      }
      file.push(
        { label: 'Load ' + Noun + 's\u2026', run: click('pg-file') },
        { label: 'Save ' + Noun + 's', run: saveFile },
        null,
        { label: 'Copy Code', run: click('pg-copy') },
        { label: 'Share Link', run: share });
      return [
        { name: 'File', items: file },
        { name: 'Edit', items: [
          { label: 'Undo', run: undo, off: function () { return !past.length; } },
          { label: 'Redo', run: redo, off: function () { return !future.length; } },
          null,
          { label: 'Reset ' + (def.presets ? 'This ' + Noun : 'Settings'),
            run: function () { reset(); }, off: function () { return !changedIn(); } }
        ] },
        { name: 'View', items: previews.length > 1 ? previews.map(function (p) {
          return { label: p.name, on: function () { return view === p; }, run: function () { show(p); } };
        }) : [] }
      ];
    }
  }

  Playground.page = page;
})(window.Playground);

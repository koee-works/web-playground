/* Traffic Hotspots — a data library's page, built with Playground.page().

   The library in lib/ draws the map and does the arithmetic. This file
   describes its settings, puts three views of the same week side by side,
   and writes the code that comes out. */

(function () {
  'use strict';

  var T = TrafficHotspots, DATA = MANHATTAN_WEEK, WEEK = T.load(DATA);
  var AREAS = { midtown: [-74.012, 40.738, -73.955, 40.773], island: null };
  var PERIOD = 'Nov 30 to Dec 20, 2026';
  var api = null, chosen = null;       // chosen: the street picked on the map

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------------- settings → the library's options ---------------- */

  function isDark() {
    var ink = api ? api.pairing().ink : '#000000';
    return parseInt(ink.slice(1, 3), 16) + parseInt(ink.slice(3, 5), 16) > 255;
  }
  /* A theme is one ink on one paper, so heat is the ink building up, and a call
     is a paper dot with an ink outline to stand out from it. */
  function themed(which) {
    var p = api ? api.pairing() : Playground.PAIRINGS[0];
    return which === 'heat' ? p.ink : p.panel;
  }
  // Where a color of one's own starts. Checked against every theme for
  // contrast and for color blindness.
  var COLORS = { heat: ['#c22f17', '#f4603f'], call: ['#1a5cb0', '#4f9df0'] };
  function custom(which) { return COLORS[which][isDark() ? 1 : 0]; }
  function pickColor(v, which) { return v === 'auto' ? themed(which) : v; }

  function timeOf(v) { return v.day * 24 + v.hour; }

  function options(v) {
    return {
      time: timeOf(v), from: v.fromDay * 24 + v.fromHour, to: v.toDay * 24 + v.toHour,
      pace: v.pace, loop: v.loop,
      measure: v.measure, count: v.count, radius: v.radius, heat: v.heat / 100,
      calls: v.calls, type: v.type, window: v.window,
      bounds: AREAS[v.area]
    };
  }
  function colors(v) {
    var p = api.pairing();
    return { paper: p.page, land: p.panel, ink: p.ink, heat: pickColor(v.heatColor, 'heat'), call: pickColor(v.callColor, 'call'),
      callLine: v.callColor === 'auto' ? p.ink : p.panel };
  }
  function people(n) { return n + (n === 1 ? ' call' : ' calls'); }
  function heatAt(v, c, measure) { return T.mix(T.mix(c.land, c.ink, 0.12), c.heat, Math.min(1, v / T.ceiling(measure))); }

  /* ---------------- the map ---------------- */

  // Icons are Iconoir's (iconoir.com, MIT).
  var PLAY = '<svg viewBox="0 0 24 24" fill="none"><path d="M6.90588 4.53682C6.50592 4.2998 6 4.58808 6 5.05299V18.947C6 19.4119 6.50592 19.7002 6.90588 19.4632L18.629 12.5162C19.0211 12.2838 19.0211 11.7162 18.629 11.4838L6.90588 4.53682Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" fill="none"><path d="M6 18.4V5.6C6 5.26863 6.26863 5 6.6 5H9.4C9.73137 5 10 5.26863 10 5.6V18.4C10 18.7314 9.73137 19 9.4 19H6.6C6.26863 19 6 18.7314 6 18.4Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M14 18.4V5.6C14 5.26863 14.2686 5 14.6 5H17.4C17.7314 5 18 5.26863 18 5.6V18.4C18 18.7314 17.7314 19 17.4 19H14.6C14.2686 19 14 18.7314 14 18.4Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/></svg>';
  var map = null;

  function mapView(el, first) {
    var ctx = first;
    var root = el.appendChild(make('div', 'traffic map-view'));
    var head = root.appendChild(make('div', 'map-head'));
    var now = head.appendChild(make('div', 'map-now'));
    var key = head.appendChild(make('div', 'map-key'));
    var ramp = key.appendChild(make('span'));
    ramp.appendChild(document.createTextNode('Clear'));
    var bar = ramp.appendChild(make('i', 'map-ramp'));
    var most = ramp.appendChild(make('span'));
    var callKey = key.appendChild(make('span'));
    var dot = callKey.appendChild(make('i', 'map-dot'));
    var callText = callKey.appendChild(make('span'));

    var box = root.appendChild(make('div', 'map-box'));
    var side = root.appendChild(make('div', 'map-list'));
    side.appendChild(make('h3', '', 'Worst Delays'));
    var list = side.appendChild(make('ol'));
    var none = side.appendChild(make('p', 'hint', 'No street is slower than usual at this time.'));

    var foot = root.appendChild(make('div', 'map-time'));
    var play = foot.appendChild(make('button', 'map-play'));
    play.type = 'button';
    play.addEventListener('click', function () { if (map.isPlaying()) map.pause(); else map.play(); });

    map = T.map(box, WEEK, Object.assign(options(ctx.values), {
      colors: colors(ctx.values),
      onPlay: function (on) {
        drawPlay(on);
        // The settings follow the clock when it stops, not sixty times a second.
        if (!on) keepTime(map.options().time);
      },
      onSelect: function (z) { chosen = z ? z.id : null; drawList(); }
    }));
    function keepTime(t) { t = Math.floor(t); ctx.set({ day: Math.floor(t / 24), hour: t % 24 }); }
    function drawPlay(on) {
      play.innerHTML = on ? PAUSE : PLAY;
      play.setAttribute('aria-label', on ? 'Pause' : 'Play');
      play.title = on ? 'Pause' : 'Play';
    }
    drawPlay(false);

    var line = T.timeline(foot, map, {
      onTime: keepTime,
      onRange: function (a, b) {
        // The end of a day is that day's midnight, not the next one's 12 AM.
        ctx.set({ fromDay: Math.floor(a / 24), fromHour: a % 24,
                  toDay: Math.floor((b - 1) / 24), toHour: (b - 1) % 24 + 1 });
      }
    });

    var drawn = '';
    function drawList() {
      var o = map.options(), spots = map.hotspots();
      now.textContent = T.formatTime(o.time);
      callText.textContent = o.calls === 'none' ? '' : people(map.calls().length) + ' to 311 in ' +
        (o.window > 1 ? 'these ' + o.window + ' hours' : 'this hour') + ', over 3 weeks';
      callKey.hidden = o.calls === 'none';
      // Text that changes sixty times a second cannot be read or clicked.
      var sum = JSON.stringify([Math.floor(o.time), o.measure, o.radius, o.type, o.window, o.count, map.picked()]);
      if (sum === drawn) return;
      drawn = sum;
      none.hidden = spots.length > 0;
      while (list.children.length > spots.length) list.removeChild(list.lastChild);
      spots.forEach(function (z, i) {
        var li = list.children[i];
        if (!li) {
          li = list.appendChild(make('li'));
          var b = li.appendChild(make('button'));
          b.type = 'button';
          ['n', '', 'sub', 'sub'].forEach(function (c, j) { b.appendChild(make(j === 1 ? 'strong' : 'span', c)); });
          b.addEventListener('click', function () { map.pick(map.picked() === b._id ? null : b._id); });
        }
        var btn = li.firstChild, part = z.name.split(', ');
        btn._id = z.id;
        btn.setAttribute('aria-pressed', map.picked() === z.id ? 'true' : 'false');
        btn.children[0].textContent = z.rank;
        btn.children[1].textContent = part[0];
        btn.children[2].textContent = part[1] || '';
        btn.children[3].textContent = T.formatDelay(z.delay, o.measure) + ', ' + z.speed.toFixed(1) + ' mph, ' + people(z.calls.length);
      });
    }
    map.onChange(drawList);

    var last = null;
    return function (next) {
      ctx = next;
      var v = ctx.values, o = options(v), c = colors(v), t = o.time;
      // While it plays, the clock is the map's unless the person moves it.
      if (map.isPlaying() && t === last) delete o.time;
      last = t;
      bar.style.background = 'linear-gradient(90deg,' + T.mix(c.land, c.ink, 0.3) + ',' + c.heat + ')';
      most.textContent = v.measure === 'percent' ? '90% Slower' : '25 Min Lost per Mile';
      dot.style.background = c.call;
      dot.style.borderColor = c.callLine;
      drawn = '';
      map.set(Object.assign(o, { colors: c }));
      line.draw();
    };
  }

  /* ---------------- the week ---------------- */

  function weekView(el, first) {
    var ctx = first;
    var root = el.appendChild(make('div', 'traffic sheet'));
    var title = root.appendChild(make('h2'));
    root.appendChild(make('p', 'hint', 'Each square is an hour. Pick one to go to that time.'));
    var tools = root.appendChild(make('div', 'week-tools'));
    var label = tools.appendChild(make('label', '', 'Street'));
    label.htmlFor = 'week-street';
    var pick = tools.appendChild(make('select'));
    pick.id = 'week-street';
    pick.appendChild(new Option('All Streets', ''));
    WEEK.streetNames.map(function (n, i) { return [n, i]; })
      .sort(function (a, b) { return a[0].localeCompare(b[0], 'en', { numeric: true }); })
      .forEach(function (n) { pick.appendChild(new Option(n[0], n[1])); });
    pick.addEventListener('change', function () { chosen = pick.value === '' ? null : +pick.value; draw(); });

    var table = root.appendChild(make('table', 'week'));
    var read = root.appendChild(make('p', 'week-read'));
    read.setAttribute('aria-live', 'polite');
    var cells = [], tall = null, values = [];

    // Days run down a wide screen and across a narrow one.
    function build() {
      var narrow = matchMedia('(max-width: 640px)').matches;
      if (narrow === tall) return;
      tall = narrow;
      table.textContent = '';
      cells = [];
      var rows = narrow ? 24 : 7, cols = narrow ? 7 : 24;
      var hour = function (h) { return (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'); };
      var name = function (d) { return T.DAYS[d].slice(0, 3); };
      var top = table.appendChild(make('thead')).appendChild(make('tr'));
      top.appendChild(make('th'));
      for (var c = 0; c < cols; c++) {
        var th = top.appendChild(make('th', '', narrow ? name(c) : c % 6 ? '' : hour(c)));
        th.scope = 'col';
        if (!narrow && c % 6) th.setAttribute('aria-label', hour(c));
      }
      var body = table.appendChild(make('tbody'));
      for (var r = 0; r < rows; r++) {
        var tr = body.appendChild(make('tr'));
        tr.appendChild(make('th', '', narrow ? hour(r) : name(r))).scope = 'row';
        for (c = 0; c < cols; c++) {
          var t = narrow ? c * 24 + r : r * 24 + c;
          var b = tr.appendChild(make('td')).appendChild(make('button'));
          b.type = 'button';
          b._time = t;
          cells[t] = b;
        }
      }
    }
    function say(t) {
      read.textContent = T.formatTime(t) + ': ' + T.formatDelay(values[t], ctx.values.measure) +
        (chosen == null ? ' on average' : '');
    }
    table.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) ctx.set({ day: Math.floor(b._time / 24), hour: b._time % 24 });
    });
    ['pointerover', 'focusin'].forEach(function (n) {
      table.addEventListener(n, function (e) { var b = e.target.closest('button'); if (b) say(b._time); });
    });
    table.addEventListener('pointerleave', function () { say(timeOf(ctx.values)); });
    table.addEventListener('keydown', function (e) {
      var down = tall ? 1 : 24, over = tall ? 24 : 1;
      var by = { ArrowLeft: -over, ArrowRight: over, ArrowUp: -down, ArrowDown: down }[e.key];
      var b = by && cells[e.target._time + by];
      if (!b) return;
      e.preventDefault();
      cells.forEach(function (x) { x.tabIndex = -1; });
      b.tabIndex = 0;
      b.focus();
    });
    addEventListener('resize', function () { if (root.offsetWidth) draw(); });

    function draw() {
      build();
      var v = ctx.values, c = colors(v), t = timeOf(v);
      values = WEEK.week({ measure: v.measure }, chosen);
      title.textContent = chosen == null ? 'Average Delay Across Every Street' : WEEK.streetNames[chosen];
      pick.value = chosen == null ? '' : chosen;
      cells.forEach(function (b, i) {
        b.style.background = values[i] == null ? 'transparent' : heatAt(values[i], c, v.measure);
        b.setAttribute('aria-pressed', i === t ? 'true' : 'false');
        b.setAttribute('aria-label', T.formatTime(i) + ', ' + T.formatDelay(values[i], v.measure));
        b.tabIndex = i === t ? 0 : -1;
      });
      say(t);
    }
    return function (next) { ctx = next; draw(); };
  }

  /* ---------------- the table ---------------- */

  // `first` is the direction a column's first click gives: numbers start from
  // the largest, names from A.
  var COLUMNS = [
    { id: 'rank', label: '#', text: function (z) { return z.rank; } },
    { id: 'name', label: 'Street', first: 'ascending', text: function (z) { return z.name; } },
    { id: 'delay', label: 'Delay', first: 'descending', text: function (z, o) {
      return o.measure === 'minutes' ? z.delay.toFixed(1) + ' min' : Math.round(z.delay * 100) + '%'; } },
    { id: 'speed', label: 'Now, mph', first: 'descending', text: function (z) { return z.speed.toFixed(1); } },
    { id: 'clear', label: 'Clear, mph', cls: 'wide', first: 'descending', text: function (z) { return z.clear.toFixed(1); } },
    { id: 'calls', label: 'Calls', first: 'descending', text: function (z) { return z.calls.length; } }
  ];

  // "9th Ave Southbound, 49th St to 42nd St" is 9th Ave, going southbound.
  var PLACES = WEEK.streetNames.map(function (n) {
    var m = /^(.+?) (\w+bound)\b/.exec(n);
    return { street: m ? m[1] : n.split(', ')[0], way: m ? m[2] : '' };
  });
  function each(key) {
    return PLACES.map(function (p) { return p[key]; })
      .filter(function (v, i, all) { return v && all.indexOf(v) === i; })
      .sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); });
  }

  function tableView(el, first) {
    var ctx = first, by = COLUMNS[2], way = 'descending';
    var root = el.appendChild(make('div', 'traffic sheet'));
    var title = root.appendChild(make('h2'));
    var sub = root.appendChild(make('p', 'hint'));
    var tools = root.appendChild(make('div', 'week-tools'));
    var only = { street: '', way: '' }, menus = {};
    [['street', 'Street', 'All Streets'], ['way', 'Direction', 'All Directions']].forEach(function (f) {
      var pair = tools.appendChild(make('span', 'pair'));
      var label = pair.appendChild(make('label', '', f[1]));
      var menu = menus[f[0]] = pair.appendChild(make('select'));
      label.htmlFor = menu.id = 'table-' + f[0];
      menu.appendChild(new Option(f[2], ''));
      each(f[0]).forEach(function (v) { menu.appendChild(new Option(v, v)); });
      menu.addEventListener('change', function () { only[f[0]] = menu.value; draw(); });
    });
    var clear = tools.appendChild(make('button', 'btn', 'Clear Filters'));
    clear.type = 'button';
    clear.addEventListener('click', function () {
      only.street = only.way = '';
      draw();
      menus.street.focus();        // the button is about to go
    });
    var count = tools.appendChild(make('span', 'meta'));
    count.setAttribute('aria-live', 'polite');
    function fits(p, street, way) { return (!street || p.street === street) && (!way || p.way === way); }

    var none = make('p', 'hint');
    var table = root.appendChild(make('table', 'rows'));
    root.appendChild(none);
    var top = table.appendChild(make('thead')).appendChild(make('tr'));
    var body = table.appendChild(make('tbody'));
    // The header is built once, so sorting from the keyboard keeps its place.
    var heads = COLUMNS.map(function (c) {
      var th = top.appendChild(make('th', c.cls));
      th.scope = 'col';
      // The rank is the order of delay already, so it stays a plain label.
      if (!c.first) { th.textContent = c.label; return th; }
      var b = th.appendChild(make('button', '', c.label));
      b.type = 'button';
      b.insertAdjacentHTML('beforeend', '<svg width="14" height="14" aria-hidden="true" viewBox="0 0 24 24" stroke-width="1.5" fill="none"><path d="M12 21L12 3M12 3L20.5 11.5M12 3L3.5 11.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>');
      b.addEventListener('click', function () {
        way = by !== c ? c.first : way === 'ascending' ? 'descending' : 'ascending';
        by = c;
        draw();
      });
      return th;
    });

    function compare(a, b) {
      var d = by.id === 'name' ? a.name.localeCompare(b.name, 'en', { numeric: true })
        : by.id === 'calls' ? a.calls.length - b.calls.length : a[by.id] - b[by.id];
      // Equal rows keep the worst delay first, whichever way the column runs.
      return (way === 'ascending' ? d : -d) || a.rank - b.rank;
    }
    function draw() {
      var o = options(ctx.values);
      title.textContent = 'Every Street, ' + T.formatTime(o.time);
      sub.textContent = '# ranks the delays, worst first. Calls are the vehicle-related 311 calls within ' + o.radius + ' m, over ' +
        (o.window === 1 ? 'one hour' : o.window + ' hours') + '.';
      heads.forEach(function (th, i) {
        if (COLUMNS[i] === by) th.setAttribute('aria-sort', way); else th.removeAttribute('aria-sort');
      });
      // A choice that no street here has is off, so the two always agree.
      ['street', 'way'].forEach(function (k) {
        menus[k].value = only[k];
        Array.prototype.forEach.call(menus[k].options, function (x) {
          x.disabled = !!x.value && !PLACES.some(function (p) {
            return k === 'street' ? fits(p, x.value, only.way) : fits(p, only.street, x.value);
          });
        });
      });
      var all = WEEK.streets(o), rows = all.filter(function (z) { return fits(PLACES[z.id], only.street, only.way); });
      clear.hidden = !only.street && !only.way;
      count.textContent = rows.length === all.length ? all.length + ' street sections' : rows.length + ' of ' + all.length + ' street sections';
      table.hidden = !rows.length;
      none.hidden = rows.length > 0;
      none.textContent = 'Nothing here is slower than usual on ' + T.formatTime(o.time).replace(/ (?=\d)/, ' at ') + '.';
      body.textContent = '';
      rows.sort(compare).forEach(function (z) {
        var tr = body.appendChild(make('tr'));
        COLUMNS.forEach(function (c) { tr.appendChild(make('td', c.cls, c.text(z, o))); });
      });
    }
    return function (next) { ctx = next; draw(); };
  }

  /* ---------------- code ---------------- */

  function js(v) {
    if (typeof v === 'string') return "'" + v + "'";
    if (Array.isArray(v)) return '[' + v.join(', ') + ']';
    return String(v);
  }
  function code(v) {
    var o = options(v), lines = [];
    Object.keys(o).forEach(function (k) {
      if (String(o[k]) === String(T.DEFAULTS[k])) return;
      var note = k === 'time' || k === 'from' || k === 'to'
        ? '   // ' + (o[k] === 168 ? 'Sunday midnight' : T.formatTime(o[k])) : k === 'type' ? '   // ' + WEEK.types[o[k]] : '';
      lines.push(['  ' + k + ': ' + js(o[k]), note]);
    });
    var c = colors(v), all = ['paper', 'land', 'ink', 'heat', 'call', 'callLine'].map(function (k) { return k + ": '" + c[k] + "'"; });
    lines.push(['  colors: { ' + all.join(', ') + ' }', '']);
    var body = lines.map(function (l, i) { return l[0] + (i < lines.length - 1 ? ',' : '') + l[1]; }).join('\n');

    var csv = ['rank,street,delay,mph,clear_mph,calls_311'].concat(WEEK.streets(o).map(function (z) {
      return [z.rank, '"' + z.name.replace(/"/g, '""') + '"', z.delay.toFixed(3), z.speed.toFixed(1), z.clear.toFixed(1), z.calls.length].join();
    })).join('\n') + '\n';

    return [
      { name: 'JavaScript', filename: 'traffic.js', type: 'text/javascript', text:
        "const map = TrafficHotspots.map(document.querySelector('#map'), MANHATTAN_WEEK, {\n" + body + '\n});\n' +
        "TrafficHotspots.timeline(document.querySelector('#timeline'), map);\n\nmap.play();\n" },
      { name: 'HTML', filename: 'traffic.html', type: 'text/html', text:
        '<link rel="stylesheet" href="traffic-hotspots.css">\n' +
        '<style>\n  :root { --th-ink: ' + c.ink + '; --th-paper: ' + c.land + '; }\n</style>\n\n' +
        '<div id="map" style="height: 600px"></div>\n<div id="timeline"></div>\n\n' +
        '<script src="traffic-hotspots.js"><\/script>\n<script src="manhattan-week.js"><\/script>\n<script src="traffic.js"><\/script>\n' },
      { name: 'Data (CSV)', filename: 'manhattan-' + T.formatTime(o.time).toLowerCase().replace(/ /g, '-') + '.csv',
        type: 'text/csv', text: csv }
    ];
  }

  /* ---------------- the page ---------------- */

  var days = T.DAYS.map(function (d, i) { return { value: i, label: d }; });
  var hours = [];
  for (var h = 0; h < 24; h++) hours.push({ value: h, label: (h % 12 || 12) + (h < 12 ? ' AM' : ' PM') });
  var ends = hours.slice(1).concat([{ value: 24, label: 'Midnight' }]);
  var shows = function (v) { return v.calls !== 'none'; };

  Playground.page({
    id: 'traffic-hotspots',
    about: {
      name: 'Traffic Hotspots',
      summary: 'Draws a week of street speeds as a map you can play, finds the worst delays at any hour, and shows the vehicle-related 311 calls around them.',
      note: 'Speeds are typical hours from ' + PERIOD + ', the middle value of three weeks. A street\u2019s delay is measured against its own speed when it is clear. ' +
        'The City\u2019s sensors are mostly between 14th and 57th Street, so a blank street means no sensor, not no traffic. 311 calls are every matching call in those weeks, at the hour it was made.',
      links: [
        { label: 'E-ZPass Readers', url: 'https://data.cityofnewyork.us/d/6a2s-2t65' },
        { label: 'DOT Traffic Speeds', url: 'https://data.cityofnewyork.us/d/i4gi-tjb9' },
        { label: '311 Service Requests', url: 'https://data.cityofnewyork.us/d/erm2-nwe9' }
      ],
      license: 'Data from NYC Open Data. Not made or endorsed by the City of New York.'
    },
    facts: [DATA.segments.length + ' street sections', DATA.calls.items.length.toLocaleString('en-US') + ' calls', PERIOD],
    icons: {
      play: '<svg stroke-width="1.5" viewBox="0 0 24 24" fill="none"><path d="M6.90588 4.53682C6.50592 4.2998 6 4.58808 6 5.05299V18.947C6 19.4119 6.50592 19.7002 6.90588 19.4632L18.629 12.5162C19.0211 12.2838 19.0211 11.7162 18.629 11.4838L6.90588 4.53682Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      delay: '<svg stroke-width="1.5" viewBox="0 0 24 24" fill="none"><path d="M12 4L12 8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 8L6.5 10.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.5 10.5L20 8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 17H6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 17L13 11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 17H21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.5 20.001H4C2.74418 18.3295 2 16.2516 2 14C2 8.47715 6.47715 4 12 4C17.5228 4 22 8.47715 22 14C22 16.2516 21.2558 18.3295 20 20.001L15.5 20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 23C13.6569 23 15 21.6569 15 20C15 18.3431 13.6569 17 12 17C10.3431 17 9 18.3431 9 20C9 21.6569 10.3431 23 12 23Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      call: '<svg stroke-width="1.5" viewBox="0 0 24 24" fill="none"><path d="M18.1182 14.702L14 15.5C11.2183 14.1038 9.5 12.5 8.5 10L9.26995 5.8699L7.81452 2L4.0636 2C2.93605 2 2.04814 2.93178 2.21654 4.04668C2.63695 6.83 3.87653 11.8765 7.5 15.5C11.3052 19.3052 16.7857 20.9564 19.802 21.6127C20.9668 21.8662 22 20.9575 22 19.7655L22 16.1812L18.1182 14.702Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      map: '<svg stroke-width="1.5" viewBox="0 0 24 24" fill="none"><path d="M9 19L3.78974 20.7368C3.40122 20.8663 3 20.5771 3 20.1675L3 5.43246C3 5.1742 3.16526 4.94491 3.41026 4.86325L9 3M9 19L15 21M9 19L9 3M15 21L20.5897 19.1368C20.8347 19.0551 21 18.8258 21 18.5675L21 3.83246C21 3.42292 20.5988 3.13374 20.2103 3.26325L15 5M15 21L15 5M15 5L9 3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    groups: [
      { id: 'play', name: 'Animation', icon: 'play', category: 'Time' },
      { id: 'delay', name: 'Delays', icon: 'delay', category: 'Data', short: 'Delays' },
      { id: 'calls', name: '311 Calls', icon: 'call', category: 'Data', short: 'Calls' },
      { id: 'look', name: 'Map', icon: 'map', category: 'Appearance' }
    ],
    settings: [
      { id: 'day', group: 'bar', type: 'choice', as: 'menu', label: 'Day', options: days, default: 2 },
      { id: 'hour', group: 'bar', type: 'choice', as: 'menu', label: 'Time', options: hours, default: 17 },

      { id: 'fromDay', group: 'play', type: 'choice', as: 'menu', label: 'Start Day', options: days, default: 0 },
      { id: 'fromHour', group: 'play', type: 'choice', as: 'menu', label: 'Start Time', options: hours, default: 0 },
      { id: 'toDay', group: 'play', type: 'choice', as: 'menu', label: 'End Day', options: days, default: 6 },
      { id: 'toHour', group: 'play', type: 'choice', as: 'menu', label: 'End Time', options: ends, default: 24 },
      { id: 'pace', group: 'play', type: 'slider', label: 'Hours per Second', min: 0.5, max: 12, step: 0.5, default: 2 },
      { id: 'loop', group: 'play', type: 'switch', label: 'Loop', default: true },

      { id: 'measure', group: 'delay', type: 'choice', as: 'menu', label: 'Measure', options: [
        { value: 'percent', label: 'Percent Slower' }, { value: 'minutes', label: 'Minutes Lost per Mile' }], default: 'percent' },
      { id: 'count', group: 'delay', type: 'slider', label: 'Hotspots', min: 0, max: 15, step: 1, default: 5 },
      { id: 'radius', group: 'delay', type: 'slider', label: 'Zone Size', min: 100, max: 1000, step: 50, unit: 'm', default: 500 },
      { id: 'heat', group: 'delay', type: 'slider', label: 'Heat', min: 0, max: 100, step: 5, unit: '%', default: 70 },

      { id: 'calls', group: 'calls', type: 'choice', as: 'menu', label: 'Show', options: [
        { value: 'zones', label: 'In Heat Zones' }, { value: 'all', label: 'Everywhere' }, { value: 'none', label: 'None' }], default: 'zones' },
      { id: 'type', group: 'calls', type: 'choice', as: 'menu', label: 'About', default: -1, when: shows,
        options: [{ value: -1, label: 'Anything' }].concat(WEEK.types.map(function (t, i) { return { value: i, label: t }; })) },
      { id: 'window', group: 'calls', type: 'slider', label: 'Hours Back', min: 1, max: 12, step: 1, default: 6, when: shows },

      { id: 'area', group: 'look', type: 'choice', as: 'segment', label: 'Area', options: [
        { value: 'midtown', label: 'Midtown' }, { value: 'island', label: 'All Manhattan' }], default: 'midtown' },
      { id: 'heatColor', group: 'look', type: 'color', label: 'Heat Color', auto: 'Follow Theme', default: 'auto',
        shown: function () { return themed('heat'); }, custom: function () { return custom('heat'); } },
      { id: 'callColor', group: 'look', type: 'color', label: 'Call Color', auto: 'Follow Theme', default: 'auto',
        shown: function () { return themed('call'); }, custom: function () { return custom('call'); } }
    ],
    presets: { noun: 'moment', items: [
      { name: 'Evening Rush', values: { day: 2, hour: 17, fromDay: 2, fromHour: 14, toDay: 2, toHour: 21 } },
      { name: 'Morning Rush', values: { day: 1, hour: 8, fromDay: 1, fromHour: 5, toDay: 1, toHour: 12 } },
      { name: 'Saturday Night', values: { day: 5, hour: 22, fromDay: 5, fromHour: 18, toDay: 6, toHour: 4 } },
      { name: 'Whole Week', values: { day: 0, hour: 0, pace: 6, area: 'island', count: 8 } }
    ] },
    previews: [
      { id: 'map', name: 'Map', layout: 'page', render: mapView,
        hint: 'Press play, or drag the timeline. Its two handles set where the animation starts and ends.' },
      { id: 'week', name: 'Week', layout: 'page', render: weekView,
        hint: 'Pick a hotspot on the map first to see that street\u2019s week.' },
      { id: 'table', name: 'Table', layout: 'page', render: tableView,
        hint: 'Click a column to sort it, and again to reverse it. The Code drawer has these rows as a CSV file.' }
    ],
    code: code,
    start: function (ctx) { api = ctx.api; }
  });
})();

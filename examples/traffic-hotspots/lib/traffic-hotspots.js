/* Traffic Hotspots — a week of street speeds as a map you can play.

     var map = TrafficHotspots.map(el, data, options)
     map.set({ time: 17 })          change any option
     map.play(), map.pause()        animate between `from` and `to`
     map.hotspots()                 the ranked delays at the current time
     map.destroy()

     TrafficHotspots.timeline(el, map)    a week of delay with a playhead and
                                          two handles for `from` and `to`
     TrafficHotspots.load(data)           the numbers without a map:
                                          hotspots(), streets(), week()

   Time is an hour of the week: 0 is Monday at midnight, 17 Monday at 5 PM,
   167 Sunday at 11 PM. Fractions fall between two hours.

   data
     segments  [{ name, path: [[lon, lat], …], speed: [168 mph or null] }]
     calls     { types: [name], items: [[lon, lat, hour, type index], …] }
     land      [[[lon, lat], …], …]  outlines to draw underneath
     lines     [[[lon, lat], …], …]  streets to draw underneath
     places    [{ name, at: [lon, lat] }]  names to write on the map

   options
     time      0 to 168                                     17
     from, to  the two times play() runs between            0, 168
     pace      hours of the week per second                 2
     loop      start again at `to`                          true
     measure   'percent' slower than that street moves when it is clear,
               or 'minutes' lost per mile                   'percent'
     count     how many hotspots to mark                    5
     radius    how far a heat zone reaches, in meters       500
     heat      how strong the glow is, 0 to 1               0.7
     calls     'zones' (only inside heat zones), 'all', 'none'
     type      one call type's index, or -1 for every type  -1
     window    show the calls of this many hours, up to now  6
     bearing   degrees the map is turned: 0 has north up, 29 stands the
               avenues upright, and 'fit' lays them flat when the box is
               wide and they would fill more of it             'fit'
     bounds    [west, south, east, north] to fit. Default: the segments
     colors    { paper, land, ink, heat, call, callLine }, where callLine
               is the outline of a call's dot. Default: the land
     onTime    (time, playing), onPlay (playing), onSelect (hotspot or null)

   Plain JavaScript on a canvas, with no dependencies. */

(function (global) {
  'use strict';

  var HOURS = 168, MILE = 1609.344;
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  var DEFAULTS = {
    time: 17, from: 0, to: HOURS, pace: 2, loop: true,
    measure: 'percent', count: 5, radius: 500, heat: 0.7,
    calls: 'zones', type: -1, window: 6, bearing: 'fit', bounds: null,
    colors: { paper: '#f2f1ec', land: '#fbfaf7', ink: '#0d0d0c', heat: '#d1341b', call: '#1b64be' },
    onTime: null, onPlay: null, onSelect: null
  };

  /* ---------------- numbers ---------------- */

  function wrap(t) { return ((t % HOURS) + HOURS) % HOURS; }

  function formatTime(t, short) {
    t = wrap(t);
    var day = DAYS[Math.floor(t / 24)], h = Math.floor(t % 24);
    return (short ? day.slice(0, 3) : day) + ' ' + (h % 12 || 12) + (h < 12 ? ' AM' : ' PM');
  }

  // Between two hours the speed is read off the line joining them.
  function at(list, t) {
    t = wrap(t);
    var i = Math.floor(t), f = t - i, a = list[i], b = list[(i + 1) % HOURS];
    if (a == null) return f ? b : null;
    if (b == null || !f) return a;
    return a + (b - a) * f;
  }

  /* How fast a street moves when it is clear: the 90th percentile of its own
     168 hours. The very fastest hour is often a handful of cars. */
  function clearSpeed(speed) {
    var s = speed.filter(function (v) { return v != null; }).sort(function (a, b) { return a - b; });
    return s.length ? s[Math.floor((s.length - 1) * 0.9)] : null;
  }

  function delay(speed, clear, measure) {
    if (speed == null || !clear) return null;
    return measure === 'minutes'
      ? Math.max(0, 60 / speed - 60 / clear)
      : Math.max(0, 1 - speed / clear);
  }

  // The delay that is drawn at full heat.
  function ceiling(measure) { return measure === 'minutes' ? 25 : 0.9; }

  function formatDelay(v, measure) {
    if (v == null) return 'No data';
    return measure === 'minutes' ? v.toFixed(1) + ' min per mile' : Math.round(v * 100) + '% slower';
  }

  /* ---------------- places ----------------
     Everything is worked out in meters from the middle of the data. Over one
     borough a flat map is off by far less than a street's width. */

  function plane(lon0, lat0) {
    var ky = 111320, kx = ky * Math.cos(lat0 * Math.PI / 180);
    return function (p) { return [(p[0] - lon0) * kx, (p[1] - lat0) * ky]; };
  }

  function measureUp(path) {
    var len = 0, i, d = [0];
    for (i = 1; i < path.length; i++) {
      len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      d.push(len);
    }
    function along(m) {
      for (var i = 1; i < path.length; i++) if (d[i] >= m) {
        var f = (m - d[i - 1]) / ((d[i] - d[i - 1]) || 1);
        return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * f,
                path[i - 1][1] + (path[i][1] - path[i - 1][1]) * f];
      }
      return path[path.length - 1];
    }
    var n = Math.max(1, Math.round(len / 90)), samples = [];
    for (i = 0; i <= n; i++) samples.push(along(len * i / n));
    return { length: len, middle: along(len / 2), samples: samples };
  }

  function prepare(data) {
    if (data.ready) return data.ready;          // already loaded
    var w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
    data.segments.forEach(function (g) {
      g.path.forEach(function (p) {
        w = Math.min(w, p[0]); e = Math.max(e, p[0]); s = Math.min(s, p[1]); n = Math.max(n, p[1]);
      });
    });
    var to = plane((w + e) / 2, (s + n) / 2);
    var calls = data.calls || { types: [], items: [] };
    var byHour = [];
    for (var h = 0; h < HOURS; h++) byHour.push([]);
    calls.items.forEach(function (c) {
      var p = to(c);
      byHour[c[2]].push({ x: p[0], y: p[1], type: c[3], hour: c[2] });
    });
    return {
      bounds: [w, s, e, n], to: to, types: calls.types, calls: byHour,
      land: (data.land || []).map(function (r) { return r.map(to); }),
      lines: (data.lines || []).map(function (r) { return r.map(to); }),
      places: (data.places || []).map(function (p) { return { name: p.name, at: to(p.at) }; }),
      segments: data.segments.map(function (g, i) {
        var path = g.path.map(to), m = measureUp(path);
        return { id: i, name: g.name, path: path, length: m.length, middle: m.middle,
                 samples: m.samples, speed: g.speed, clear: clearSpeed(g.speed) };
      })
    };
  }

  // The calls of the last `window` hours, newest first.
  function recent(ready, t, o) {
    var out = [], h = Math.floor(wrap(t));
    for (var i = 0; i < Math.min(HOURS, o.window); i++) out = out.concat(ready.calls[(h - i + HOURS) % HOURS]);
    return out.filter(function (c) { return o.type < 0 || c.type === o.type; });
  }

  // Every street with a delay at a time, worst first.
  function measured(ready, t, o) {
    var list = [];
    ready.segments.forEach(function (g) {
      var speed = at(g.speed, t), d = delay(speed, g.clear, o.measure);
      if (d) list.push({ id: g.id, name: g.name, speed: speed, clear: g.clear, delay: d,
                         x: g.middle[0], y: g.middle[1] });
    });
    return list.sort(function (a, b) { return b.delay - a.delay || a.id - b.id; });
  }
  function addCalls(ready, t, o, list) {
    var calls = recent(ready, t, o);
    list.forEach(function (z, i) {
      z.rank = i + 1;
      z.calls = calls.filter(function (c) { return Math.hypot(c.x - z.x, c.y - z.y) <= o.radius; });
    });
    return list;
  }

  /* The worst delays at a time, worst first. A street already inside a worse
     one's zone belongs to that zone, so the list names places rather than
     neighboring blocks of the same jam. */
  function rank(ready, t, o) {
    var list = measured(ready, t, o), out = [];
    for (var i = 0; i < list.length && out.length < o.count; i++) {
      var c = list[i];
      if (out.every(function (z) { return Math.hypot(z.x - c.x, z.y - c.y) > o.radius * 1.5; })) out.push(c);
    }
    addCalls(ready, t, o, out);
    return out;
  }

  // The average delay over every street for each hour, longer streets counting more.
  function week(ready, measure, id) {
    var list = id == null ? ready.segments : [ready.segments[id]];
    var out = [];
    for (var h = 0; h < HOURS; h++) {
      var sum = 0, len = 0;
      list.forEach(function (g) {
        var d = delay(g.speed[h], g.clear, measure);
        if (d != null) { sum += d * g.length; len += g.length; }
      });
      out.push(len ? sum / len : null);
    }
    return out;
  }

  // The numbers on their own, for tables and charts. Also takes map()'s place
  // for `data`, so several views can share one reading of it.
  function load(data) {
    var ready = prepare(data);
    var full = function (o) { return Object.assign({}, DEFAULTS, o); };
    return {
      ready: ready, types: ready.types,
      streetNames: ready.segments.map(function (g) { return g.name; }),
      hotspots: function (o) { o = full(o); return rank(ready, o.time, o); },
      streets: function (o) { o = full(o); return addCalls(ready, o.time, o, measured(ready, o.time, o)); },
      week: function (o, id) { return week(ready, full(o).measure, id); }
    };
  }

  /* ---------------- color ---------------- */

  function rgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
  }
  function mix(a, b, f) {
    a = rgb(a); b = rgb(b);
    return '#' + a.map(function (v, i) {
      return Math.round(v + (b[i] - v) * f).toString(16).padStart(2, '0');
    }).join('');
  }

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function sharp(canvas, w, h) {
    var dpr = Math.min(3, global.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    var c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    return c;
  }

  /* ---------------- the map ---------------- */

  function map(el, data, options) {
    var ready = prepare(data);
    var o = Object.assign({}, DEFAULTS, options);
    o.colors = Object.assign({}, DEFAULTS.colors, options && options.colors);

    var root = el.appendChild(make('div', 'th-map'));
    var canvas = root.appendChild(make('canvas'));
    canvas.setAttribute('role', 'img');
    var marks = root.appendChild(make('div', 'th-marks'));
    var tip = root.appendChild(make('div', 'th-tip'));
    tip.hidden = true;
    var small = document.createElement('canvas');   // the glow, at a quarter size

    var W = 0, H = 0, view, zones = [], picked = null, playing = false, frame = 0, last = 0, listeners = [];

    /* Fits `bounds`, turned by the bearing, to the box. */
    function fit() {
      W = root.clientWidth; H = root.clientHeight;
      if (!W || !H) return false;
      if (o.bearing !== 'fit') view = frameAt(o.bearing);
      else {
        var up = frameAt(29), flat = frameAt(-61);
        view = flat.k > up.k * 1.2 ? flat : up;
      }
      return true;
    }
    function frameAt(bearing) {
      var a = bearing * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
      var turn = function (p) { return [p[0] * cos - p[1] * sin, -(p[0] * sin + p[1] * cos)]; };
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      function take(p) {
        p = turn(p);
        x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
      }
      // The streets themselves inside the bounds, not its corners: a turned
      // box around a slanted island is mostly river.
      var b = o.bounds, any = false;
      if (b) {
        var sw = ready.to([b[0], b[1]]), ne = ready.to([b[2], b[3]]);
        ready.segments.forEach(function (g) {
          var m = g.middle;
          if (m[0] >= sw[0] && m[0] <= ne[0] && m[1] >= sw[1] && m[1] <= ne[1]) { g.path.forEach(take); any = true; }
        });
      }
      if (!any) ready.segments.forEach(function (g) { g.path.forEach(take); });
      var pad = 28;
      var k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0));
      var ox = W / 2 - k * (x0 + x1) / 2, oy = H / 2 - k * (y0 + y1) / 2;
      return { k: k, angle: a, to: function (p) { p = turn(p); return [ox + k * p[0], oy + k * p[1]]; } };
    }

    function trace(c, path) {
      path.forEach(function (p, i) {
        p = view.to(p);
        if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]);
      });
    }

    /* Each point of the glow takes the worst delay near it. Adding them up
       instead would make a crowd of clear streets look like a jam. */
    function glow(c, values) {
      var w = Math.ceil(W / 4), h = Math.ceil(H / 4), r = Math.max(3, o.radius * view.k / 4);
      var field = new Float32Array(w * h);
      ready.segments.forEach(function (g, i) {
        var v = values[i];
        if (!(v > 0.12)) return;
        g.samples.forEach(function (p) {
          p = view.to(p);
          var x = p[0] / 4, y = p[1] / 4;
          if (x < -r || y < -r || x > w + r || y > h + r) return;
          for (var py = Math.max(0, Math.ceil(y - r)); py <= Math.min(h - 1, y + r); py++) {
            for (var px = Math.max(0, Math.ceil(x - r)); px <= Math.min(w - 1, x + r); px++) {
              var q = 1 - ((px - x) * (px - x) + (py - y) * (py - y)) / (r * r);
              if (q <= 0) continue;
              var f = v * q * q;
              if (f > field[py * w + px]) field[py * w + px] = f;
            }
          }
        });
      });
      small.width = w; small.height = h;
      var s = small.getContext('2d'), img = s.createImageData(w, h), hot = rgb(o.colors.heat);
      for (var i = 0; i < field.length; i++) {
        img.data[i * 4] = hot[0]; img.data[i * 4 + 1] = hot[1]; img.data[i * 4 + 2] = hot[2];
        img.data[i * 4 + 3] = 255 * o.heat * 0.75 * field[i] * field[i];
      }
      s.putImageData(img, 0, 0);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(small, 0, 0, w * 4, h * 4);
    }

    function shownCalls() {
      if (o.calls === 'none') return [];
      return recent(ready, o.time, o).filter(function (c) {
        return o.calls === 'all' || zones.some(function (z) { return z.calls.indexOf(c) !== -1; });
      });
    }

    function draw() {
      if (!view && !fit()) return;
      var c = sharp(canvas, W, H), col = o.colors, top = ceiling(o.measure);
      c.lineJoin = c.lineCap = 'round';
      if (ready.land.length) {
        c.beginPath();
        ready.land.forEach(function (r) { trace(c, r); c.closePath(); });
        c.fillStyle = col.land; c.fill();
        c.strokeStyle = mix(col.land, col.ink, 0.25); c.lineWidth = 1; c.stroke();
      }
      if (ready.lines.length) {
        c.beginPath();
        ready.lines.forEach(function (r) { trace(c, r); });
        c.strokeStyle = mix(col.land, col.ink, 0.12); c.lineWidth = 0.75; c.stroke();
      }
      var values = ready.segments.map(function (g) {
        var d = delay(at(g.speed, o.time), g.clear, o.measure);
        return d == null ? null : Math.min(1, d / top);
      });
      zones = rank(ready, o.time, o);
      if (o.heat) glow(c, values);

      // Worst last, so a jam is never under a clear street.
      ready.segments.map(function (g, i) { return i; })
        .sort(function (a, b) { return (values[a] || 0) - (values[b] || 0); })
        .forEach(function (i) {
          var v = values[i];
          c.beginPath();
          trace(c, ready.segments[i].path);
          c.strokeStyle = v == null ? mix(col.land, col.ink, 0.2) : mix(mix(col.land, col.ink, 0.3), col.heat, v);
          c.lineWidth = 1.5 + 2.5 * (v || 0);
          c.stroke();
        });

      // A call fades as its hour passes; the newest are drawn on top.
      shownCalls().reverse().forEach(function (k) {
        var p = view.to([k.x, k.y]), age = wrap(Math.floor(o.time) - k.hour) / o.window;
        c.beginPath(); c.arc(p[0], p[1], 4, 0, 7);
        // On its own ground, so a fading dot does not let the street through.
        c.fillStyle = col.land; c.fill();
        c.globalAlpha = 1 - 0.6 * age;
        c.fillStyle = col.call; c.fill();
        c.lineWidth = 1.5; c.strokeStyle = col.callLine || col.land; c.stroke();
        c.globalAlpha = 1;
      });
      c.globalAlpha = 1;
      drawNames(c);
      drawMarks(c);
      canvas.setAttribute('aria-label', 'Map of delays, ' + formatTime(o.time) + '. ' +
        (zones.length ? 'Worst: ' + zones[0].name + ', ' + formatDelay(zones[0].delay, o.measure) + '.' : 'No delays.'));
    }

    // Place names, and an arrow to north because the map is usually turned.
    function drawNames(c) {
      var col = o.colors;
      c.font = '500 12px ' + getComputedStyle(root).fontFamily;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = mix(col.land, col.ink, 0.72);
      c.strokeStyle = col.land; c.lineWidth = 3;
      ready.places.forEach(function (n) {
        var p = view.to(n.at), half = c.measureText(n.name).width / 2;
        if (p[0] < half + 4 || p[0] > W - half - 4 || p[1] < 12 || p[1] > H - 12) return;
        c.strokeText(n.name, p[0], p[1]);
        c.fillText(n.name, p[0], p[1]);
      });
      var x = W - 30, y = 32, a = view.angle;
      c.save();
      c.translate(x, y);
      c.fillText('N', -Math.sin(a) * 19, -Math.cos(a) * 19);
      c.rotate(-a);
      c.beginPath(); c.moveTo(0, -10); c.lineTo(5, 8); c.lineTo(0, 4); c.lineTo(-5, 8); c.closePath();
      c.fill();
      c.restore();
      c.textAlign = 'left';
    }

    function drawMarks(c) {
      var r = o.radius * view.k;
      while (marks.children.length > zones.length) marks.removeChild(marks.lastChild);
      zones.forEach(function (z, i) {
        var p = view.to([z.x, z.y]), on = picked === z.id;
        c.beginPath(); c.arc(p[0], p[1], r, 0, 7);
        c.strokeStyle = o.colors.ink; c.lineWidth = on ? 2.5 : 1;
        c.stroke();
        var b = marks.children[i];
        if (!b) {
          b = marks.appendChild(make('button', 'th-mark'));
          b.type = 'button';
          b.addEventListener('click', function () { pick(picked === b._zone.id ? null : b._zone.id); });
        }
        b._zone = z;
        b.textContent = z.rank;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('aria-label', z.rank + ': ' + z.name + ', ' + formatDelay(z.delay, o.measure) +
          ', ' + z.calls.length + ' vehicle 311 calls');
        b.style.transform = 'translate(' + (p[0] - 12) + 'px,' + (p[1] - 12) + 'px)';
        // Zones off the edge of a close view have no button to reach.
        b.hidden = p[0] < 0 || p[1] < 0 || p[0] > W || p[1] > H;
      });
    }

    function pick(id) {
      picked = id;
      draw();
      if (o.onSelect) o.onSelect(zones.filter(function (z) { return z.id === id; })[0] || null);
    }

    /* The nearest street or call within reach of the pointer. */
    function hover(e) {
      if (!view) return;
      var box = root.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      var best = 14, hit = null;
      shownCalls().forEach(function (k) {
        var p = view.to([k.x, k.y]), d = Math.hypot(p[0] - x, p[1] - y) - 4;
        if (d < best) { best = d; hit = { call: k }; }
      });
      ready.segments.forEach(function (g) {
        for (var i = 1; i < g.path.length; i++) {
          var a = view.to(g.path[i - 1]), b = view.to(g.path[i]);
          var dx = b[0] - a[0], dy = b[1] - a[1];
          var f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
          var d = Math.hypot(a[0] + f * dx - x, a[1] + f * dy - y);
          if (d < best) { best = d; hit = { segment: g }; }
        }
      });
      tip.hidden = !hit;
      if (!hit) return;
      tip.textContent = '';
      if (hit.call) {
        tip.appendChild(make('strong', '', ready.types[hit.call.type]));
        tip.appendChild(make('span', '', '311 call, ' + formatTime(hit.call.hour)));
      } else {
        var speed = at(hit.segment.speed, o.time);
        tip.appendChild(make('strong', '', formatDelay(delay(speed, hit.segment.clear, o.measure), o.measure)));
        tip.appendChild(make('span', '', hit.segment.name));
        if (speed != null) tip.appendChild(make('span', '',
          speed.toFixed(1) + ' mph now, ' + hit.segment.clear.toFixed(1) + ' mph when clear'));
      }
      tip.style.left = Math.max(4, Math.min(W - tip.offsetWidth - 4, x + 14)) + 'px';
      tip.style.top = Math.max(4, y + 14 + tip.offsetHeight > H ? y - tip.offsetHeight - 10 : y + 14) + 'px';
    }
    root.addEventListener('pointermove', hover);
    root.addEventListener('pointerdown', hover);
    root.addEventListener('pointerleave', function () { tip.hidden = true; });

    /* ---- time ---- */

    // `to` may come before `from`: Sunday night to Monday morning wraps.
    function span() { return o.to > o.from ? o.to - o.from : o.to - o.from + HOURS; }

    function tell() {
      if (o.onTime) o.onTime(o.time, playing);
      listeners.forEach(function (f) { f(); });
    }
    function step(now) {
      if (!playing) return;
      var gone = Math.min(0.1, (now - last) / 1000) * o.pace, into = wrap(o.time - o.from) + gone;
      last = now;
      tip.hidden = true;
      if (into >= span()) {
        if (!o.loop) { o.time = wrap(o.to); pause(); return; }
        into = 0;
      }
      o.time = wrap(o.from + into);
      draw(); tell();
      frame = requestAnimationFrame(step);
    }
    function play() {
      if (playing) return;
      if (wrap(o.time - o.from) >= span()) o.time = wrap(o.from);
      playing = true;
      last = performance.now();
      frame = requestAnimationFrame(step);
      if (o.onPlay) o.onPlay(true);
      tell();
    }
    function pause() {
      if (!playing) return;
      playing = false;
      cancelAnimationFrame(frame);
      // Rest on a whole hour, which is what the data has.
      o.time = wrap(Math.floor(o.time));
      draw(); tell();
      if (o.onPlay) o.onPlay(false);
    }

    function set(more) {
      var colors = Object.assign({}, o.colors, more.colors);
      var refit = ('bearing' in more && more.bearing !== o.bearing) ||
                  ('bounds' in more && String(more.bounds) !== String(o.bounds));
      Object.assign(o, more);
      o.colors = colors;
      if (refit) view = null;
      draw(); tell();
    }

    var watch = new ResizeObserver(function () { view = null; draw(); });
    watch.observe(root);
    draw();

    var api = {
      set: set, play: play, pause: pause, pick: pick,
      isPlaying: function () { return playing; },
      options: function () { return Object.assign({}, o); },
      hotspots: function () { return rank(ready, o.time, o); },
      picked: function () { return picked; },
      calls: function () { return shownCalls(); },
      types: ready.types,
      week: function (id) { return week(ready, o.measure, id); },
      span: span,
      onChange: function (f) { listeners.push(f); },
      destroy: function () {
        playing = false; cancelAnimationFrame(frame); watch.disconnect(); root.remove();
      }
    };
    return api;
  }

  /* ---------------- the timeline ----------------
     Average delay for every hour, a playhead to drag, and a handle at each
     end of the stretch that plays. onRange(from, to) follows the handles. */

  function timeline(el, m, opts) {
    opts = opts || {};
    var root = el.appendChild(make('div', 'th-time'));
    var plot = root.appendChild(make('div', 'th-plot'));
    var canvas = plot.appendChild(make('canvas'));
    canvas.setAttribute('aria-hidden', 'true');
    function handle(cls, name) {
      var b = plot.appendChild(make('div', cls));
      b.tabIndex = 0;
      b.setAttribute('role', 'slider');
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-valuemin', 0);
      return b;
    }
    var from = handle('th-end', 'Start of the animation');
    var to = handle('th-end', 'End of the animation');
    var head = handle('th-head', 'Time');
    var W = 0;

    function move(which, t) {
      var o = m.options();
      if (which === head) { m.pause(); m.set({ time: Math.max(0, Math.min(HOURS - 1, Math.round(t))) }); if (opts.onTime) opts.onTime(m.options().time); return; }
      t = Math.max(0, Math.min(HOURS, Math.round(t)));
      // Past each other, they play over the end of the week and into the next.
      var a = which === from ? t % HOURS : o.from, b = which === to ? t || HOURS : o.to;
      if (a === b) return;
      m.set({ from: a, to: b });
      if (opts.onRange) opts.onRange(a, b);
    }
    [head, from, to].forEach(function (b) {
      b.addEventListener('keydown', function (e) {
        var o = m.options(), now = b === head ? o.time : b === from ? o.from : o.to;
        var next = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1,
                     PageDown: now - 24, PageUp: now + 24, Home: 0, End: HOURS }[e.key];
        if (next == null) return;
        e.preventDefault();
        move(b, next);
      });
    });
    var drag = null;
    plot.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = e.target === from || e.target === to ? e.target : head;
      plot.setPointerCapture(e.pointerId);
      follow(e);
      drag.focus({ preventScroll: true });
      e.preventDefault();
    });
    function follow(e) {
      if (drag) move(drag, (e.clientX - plot.getBoundingClientRect().left) / W * HOURS);
    }
    plot.addEventListener('pointermove', follow);
    ['pointerup', 'pointercancel'].forEach(function (n) { plot.addEventListener(n, function () { drag = null; }); });

    function draw() {
      W = plot.clientWidth;
      var H = plot.clientHeight;
      if (!W || !H) return;
      var o = m.options(), c = sharp(canvas, W, H), col = o.colors;
      var values = m.week(), top = Math.max.apply(null, values) || 1, base = H - 18;
      var bar = W / HOURS;
      values.forEach(function (v, h) {
        var on = wrap(h - o.from) < m.span();
        var y = Math.max(1, (base - 6) * (v || 0) / top);
        c.fillStyle = mix(col.paper, on ? col.heat : col.ink, on ? 0.85 : 0.25);
        c.fillRect(h * bar, base - y, Math.max(1, bar - (bar > 4 ? 1 : 0)), y);
      });
      c.fillStyle = mix(col.paper, col.ink, 0.75);
      c.font = '11px ' + getComputedStyle(root).fontFamily;
      c.textBaseline = 'alphabetic';
      DAYS.forEach(function (d, i) {
        if (i) { c.fillRect(Math.round(i * 24 * bar), base, 1, 6); }
        c.fillText(W < 520 ? d.slice(0, 3) : d, i * 24 * bar + 5, H - 4);
      });
      [[from, o.from], [to, o.to], [head, o.time]].forEach(function (x) {
        x[0].style.left = x[1] * bar + 'px';
        x[0].setAttribute('aria-valuemax', x[0] === head ? HOURS - 1 : HOURS);
        x[0].setAttribute('aria-valuenow', Math.floor(x[1]));
        x[0].setAttribute('aria-valuetext', x[1] === HOURS ? 'Sunday midnight' : formatTime(x[1]));
      });
    }
    m.onChange(draw);
    var watch = new ResizeObserver(draw);
    watch.observe(plot);
    draw();
    return { draw: draw, destroy: function () { watch.disconnect(); root.remove(); } };
  }

  global.TrafficHotspots = {
    map: map, timeline: timeline, formatTime: formatTime, formatDelay: formatDelay, ceiling: ceiling,
    load: load,
    mix: mix, DAYS: DAYS, DEFAULTS: DEFAULTS
  };
})(typeof window === 'undefined' ? globalThis : window);

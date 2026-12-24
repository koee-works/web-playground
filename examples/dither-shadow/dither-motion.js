/* DitherMotion — runtime transitions for dithered shadows. PROTOTYPE.

   Runtime CSS swaps a state's shadow in one frame, because the only cheap
   way to smooth it — cross-fading two bitmaps — leaves every dot half
   transparent for the whole transition. This tries two ways of moving
   between states that stay 1-bit on every frame, using the JS the runtime
   already ships:

     live      Re-dither every animation frame while the parameters blend.
               True motion: offsets slide, blur grows. Error-diffusion
               algorithms (atkinson, floyd) re-arrange their whole pattern
               each frame and so shimmer; `steady` swaps in a stable
               threshold pattern while moving, at the cost of a change in
               texture when it settles.

     dissolve  Dither both ends once, then give every cell that differs a
               moment to flip: where its density crosses its threshold, so
               the change sweeps the way the shadow's density moves. Each
               frame is a compare per cell — nearly free — but the shadow
               dissolves rather than travels.

   Both draw onto one canvas per element, on a grid anchored to the element
   and big enough for every state, so a cell is the same cell in every
   frame and in every state, and nothing pops at either end.

   It lives in the Studio until one of the two earns a place in the library.
   It reaches into DitherShadow._internals for the geometry and the dither,
   so the arithmetic is the library's own, not a copy.

     var m = DitherMotion.attach(el, {
       states: { rest: spec, hover: spec },   // DitherShadow specs, sized
       mode: 'live' | 'dissolve',
       durations: { hover: 160 },             // ms to reach each state
       steady: false
     });
     m.set('hover');   m.set('rest');   m.stats;   m.destroy();

   prefers-reduced-motion makes every transition instant. */

(function (root) {
  'use strict';

  var DS = root.DitherShadow;
  var I = DS && DS._internals;

  var SMOOTH = ['offsetX', 'offsetY', 'blur', 'spread', 'strength', 'gamma', 'angle'];
  // Error diffusion re-decides every cell each frame; the rest are
  // thresholds, so a cell only changes when its density crosses — stable.
  var DIFFUSION = { atkinson: true, floyd: true };

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function now() { return (root.performance || Date).now(); }

  function reducedMotion() {
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // The library's own limits, so a blended spec is a spec it could bake.
  function normalise(s) {
    var o = {}, k;
    for (k in DS.defaults) o[k] = s[k] === undefined || s[k] === null ? DS.defaults[k] : s[k];
    o.width = s.width; o.height = s.height;
    o.radius = s.radius == null ? 0 : s.radius;
    o.pixel = Math.max(1, Math.round(o.pixel));
    o.levels = Math.max(2, Math.min(16, Math.round(o.levels)));
    o.strength = Math.max(0, Math.min(1, o.strength));
    o.blur = Math.max(0.01, o.blur);
    return o;
  }

  // Smooth fields blend; levels round; algorithm, colour and type cannot
  // be halfway, so they change over at the midpoint, as baked frames do.
  function lerp(a, b, t) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    SMOOTH.forEach(function (f) { o[f] = a[f] + (b[f] - a[f]) * t; });
    o.levels = Math.round(a.levels + (b.levels - a.levels) * t);
    o.screen = Math.round(a.screen + (b.screen - a.screen) * t);
    ['algorithm', 'color', 'type'].forEach(function (f) { o[f] = t < 0.5 ? a[f] : b[f]; });
    return o;
  }

  /* ---------------- colour ---------------- */

  var colorCache = {};
  function rgba(css) {
    if (colorCache[css]) return colorCache[css];
    var c = document.createElement('canvas');
    c.width = c.height = 1;
    var x = c.getContext('2d');
    x.fillStyle = '#000';
    x.fillStyle = css;
    x.fillRect(0, 0, 1, 1);
    var d = x.getImageData(0, 0, 1, 1).data;
    return (colorCache[css] = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 });
  }

  /* ---------------- the grid ----------------
     One lattice per element: its origin sits a whole number of cells up
     and left of the element's corner, far enough out for the widest state.
     Every frame of every transition is drawn on it. */

  function gridFor(states, cell) {
    var w = 0, h = 0, l = 0, r = 0, t = 0, b = 0;
    Object.keys(states).forEach(function (k) {
      var s = states[k];
      var g = I.geometry(s);
      w = s.width; h = s.height;
      l = Math.max(l, g.inset.left); r = Math.max(r, g.inset.right);
      t = Math.max(t, g.inset.top);  b = Math.max(b, g.inset.bottom);
    });
    var left = Math.ceil(l / cell) * cell;
    var top = Math.ceil(t / cell) * cell;
    var cols = Math.ceil((left + w + r) / cell);
    var rows = Math.ceil((top + h + b) / cell);
    return { cell: cell, x0: -left, y0: -top, cols: cols, rows: rows,
             W: cols * cell, H: rows * cell };
  }

  // The library's density field, evaluated on the element's lattice rather
  // than on a bitmap of its own. Same shape function, same falloff.
  function fieldOn(s, g) {
    var radii = I.toRadii(s.radius);
    var cols = g.cols, rows = g.rows, cell = g.cell;
    var f = new Float32Array(cols * rows);
    var x, y, px, py, d, v;

    if (s.type === 'inset') {
      var ex = s.width / 2, ey = s.height / 2;
      var ihw = Math.max(0.5, ex - s.spread), ihh = Math.max(0.5, ey - s.spread);
      var ir = I.growRadii(radii, -s.spread);
      for (y = 0; y < rows; y++) {
        py = g.y0 + (y + 0.5) * cell;
        for (x = 0; x < cols; x++) {
          px = g.x0 + (x + 0.5) * cell;
          if (I.sdRoundRect(px - ex, py - ey, ex, ey, radii) > 0) continue;
          d = I.sdRoundRect(px - ex - s.offsetX, py - ey - s.offsetY, ihw, ihh, ir);
          v = d >= 0 ? 1 : Math.pow(Math.max(0, 1 + d / s.blur), s.gamma);
          f[y * cols + x] = v * s.strength;
        }
      }
      return f;
    }

    var cx = s.width / 2 + s.offsetX, cy = s.height / 2 + s.offsetY;
    var hw = s.width / 2 + s.spread, hh = s.height / 2 + s.spread;
    var r = I.growRadii(radii, s.spread);
    for (y = 0; y < rows; y++) {
      py = g.y0 + (y + 0.5) * cell - cy;
      for (x = 0; x < cols; x++) {
        px = g.x0 + (x + 0.5) * cell - cx;
        d = I.sdRoundRect(px, py, hw, hh, r);
        v = d <= 0 ? 1 : d >= s.blur ? 0 : Math.pow(1 - d / s.blur, s.gamma);
        f[y * cols + x] = v * s.strength;
      }
    }
    return f;
  }

  // The same interleaved-gradient threshold the library calls 'blue',
  // indexed by lattice position so a cell keeps its threshold everywhere.
  function ign(x, y) {
    var v = 52.9829189 * ((x * 0.06711056 + y * 0.00583715) % 1);
    return v - Math.floor(v);
  }

  /* ---------------- attach ---------------- */

  function attach(el, opts) {
    if (!I) throw new Error('DitherMotion needs dither-shadow loaded first');

    var states = {};
    Object.keys(opts.states).forEach(function (k) { states[k] = normalise(opts.states[k]); });
    var rest = states.rest;
    // Cell size is character, shared by the set; a state that changes it is
    // drawn at the resting size here.
    var g = gridFor(states, rest.pixel);
    Object.keys(states).forEach(function (k) { states[k].pixel = g.cell; });

    var mode = opts.mode === 'dissolve' ? 'dissolve' : 'live';
    var durations = opts.durations || {};
    var steady = !!opts.steady;

    var canvas = document.createElement('canvas');
    canvas.className = 'ds-motion';
    canvas.width = g.cols;
    canvas.height = g.rows;
    var cs = canvas.style;
    cs.position = 'absolute';
    cs.left = g.x0 + 'px';
    cs.top = g.y0 + 'px';
    cs.width = g.W + 'px';
    cs.height = g.H + 'px';
    cs.imageRendering = 'pixelated';
    cs.pointerEvents = 'none';
    cs.zIndex = '-1';
    el.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var img = ctx.createImageData(g.cols, g.rows);

    var stats = { mode: mode, cells: g.cols * g.rows, frames: 0, totalMs: 0,
                  maxMs: 0, setupMs: 0, transitions: 0 };

    // An inset shadow paints inside the element, above its background and
    // under its content, which needs the element to be its own stacking
    // context. An outset one must not, or it would paint over the
    // element's background instead of behind it.
    function layerFor(type) {
      el.style.isolation = type === 'inset' ? 'isolate' : '';
    }

    function draw(alpha, color) {
      var c = rgba(color), d = img.data;
      for (var i = 0, n = alpha.length; i < n; i++) {
        var o = i * 4, a = alpha[i] * c.a;
        d[o] = c.r; d[o + 1] = c.g; d[o + 2] = c.b;
        d[o + 3] = a > 0 ? Math.round(a * 255) : 0;
      }
      ctx.putImageData(img, 0, 0);
    }

    /* Each state's field and dither, made once, for dissolve and for the
       ends of a live transition. */
    var ends = {};
    function endOf(k) {
      if (ends[k]) return ends[k];
      var s = states[k], f = fieldOn(s, g);
      return (ends[k] = { field: f, alpha: I.applyDither(s.algorithm, f, g.cols, g.rows, s.levels, s) });
    }

    var target = 'rest';
    var raf = 0;
    var anim = null;

    // What is on screen now, in both forms, so a transition can start from
    // the middle of another one.
    var shownSpec = rest;
    var shownAlpha = endOf('rest').alpha;
    var shownField = endOf('rest').field;
    layerFor(rest.type);
    draw(shownAlpha, rest.color);

    function liveFrame(s, moving) {
      var f = fieldOn(s, g);
      var algo = steady && moving && DIFFUSION[s.algorithm] ? 'blue' : s.algorithm;
      var a = I.applyDither(algo, f, g.cols, g.rows, s.levels, s);
      shownField = f; shownAlpha = a;
      layerFor(s.type);
      draw(a, s.color);
    }

    function startDissolve(to) {
      var t0 = now();
      var A = shownAlpha, fA = shownField, B = endOf(to).alpha, fB = endOf(to).field;
      var n = A.length, tau = new Float32Array(n);
      for (var y = 0; y < g.rows; y++) {
        for (var x = 0; x < g.cols; x++) {
          var i = y * g.cols + x;
          if (A[i] === B[i]) { tau[i] = -1; continue; }
          // When this cell's density crosses its threshold on a straight
          // blend between the two fields. Error diffusion does not decide
          // cells by threshold, so where the blend never crosses, the
          // threshold itself spreads those flips evenly over the time.
          var T = ign(x + g.x0 / g.cell, y + g.y0 / g.cell);
          var df = fB[i] - fA[i], at = df !== 0 ? (T - fA[i]) / df : -1;
          tau[i] = at > 0 && at < 1 ? at : T;
        }
      }
      stats.setupMs += now() - t0;
      return { A: A, fA: fA, B: B, fB: fB, tau: tau, out: new Float32Array(n), outF: new Float32Array(n) };
    }

    function tick() {
      raf = 0;
      if (!anim) return;
      var t0 = now();
      var t = anim.dur > 0 ? Math.min(1, (t0 - anim.start) / anim.dur) : 1;
      var e = easeOut(t);
      var to = states[anim.to];

      // The last frame is the state itself, not a blend that rounds to it,
      // so arriving twice at the same state always draws the same dots.
      if (mode === 'live') {
        shownSpec = t >= 1 ? to : lerp(anim.from, to, e);
        liveFrame(shownSpec, t < 1);
      } else {
        var d = anim.d, n = d.A.length;
        for (var i = 0; i < n; i++) {
          d.out[i] = d.tau[i] < 0 || e < d.tau[i] ? d.A[i] : d.B[i];
          d.outF[i] = d.fA[i] + (d.fB[i] - d.fA[i]) * e;
        }
        shownAlpha = d.out; shownField = d.outF;
        shownSpec = t >= 1 ? to : lerp(anim.from, to, e);
        layerFor(shownSpec.type);
        draw(d.out, shownSpec.color);
        // Copies, so the next transition does not start from arrays this
        // one keeps writing into.
        if (t >= 1) { shownAlpha = Float32Array.from(d.out); shownField = Float32Array.from(d.outF); }
      }

      var ms = now() - t0;
      stats.frames++; stats.totalMs += ms; stats.maxMs = Math.max(stats.maxMs, ms);
      if (t < 1) raf = requestAnimationFrame(tick);
      else anim = null;
    }

    function set(k) {
      if (!states[k]) k = 'rest';
      if (k === target) return;
      // Leaving a state takes as long as arriving in it did.
      var dur = reducedMotion() ? 0 : (k === 'rest' ? durations[target] : durations[k]) || 160;
      target = k;
      stats.transitions++;
      anim = { from: shownSpec, to: k, start: now(), dur: dur,
               d: mode === 'dissolve' ? startDissolve(k) : null };
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function destroy() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; anim = null;
      canvas.remove();
      el.style.isolation = '';
    }

    return {
      set: set,
      destroy: destroy,
      get state() { return target; },
      get moving() { return !!anim; },
      stats: stats,
      grid: g
    };
  }

  root.DitherMotion = { attach: attach };
})(typeof window !== 'undefined' ? window : this);


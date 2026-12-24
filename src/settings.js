/* Playground settings — controls drawn from a list.

     var form = Playground.settings(boxes, defs, model)

   boxes   where each group goes: { groupName: element }, or one element
   defs    the settings, drawn in order inside their group:
     id        key in the model
     type      'slider' | 'number' | 'choice' | 'switch' | 'color' | 'text'
     label     shown beside the control
     name      what a screen reader says, when `label` is not a phrase
     group     which box; needed only when boxes has several
     hint      a line under the control
     when      function (values) → whether the setting applies now
     min, max, step, unit, stops      slider and number. `stops` is a list
                                      of { value, label } shortcuts.
     options   [{ value, label }], as: 'menu' | 'segment'         choice
     own       label for "a color of its own". Default: Custom         color
     auto      label for "no color of its own"; the value is then 'auto'.
               shown() gives the color it resolves to, and custom() the one
               to start from when the person switches to their own      color
     rows      more than one makes it multi-line; placeholder          text
     inputId   an id for the main input
   model   { get() → values, set(id, value) }. set() should apply the value
           and schedule whatever redraws, then call form.sync().

   Playground.stepper(input) gives a number field of your own the same
   up and down arrows.

   Returns { sync(), row(id) }. The controls are built once and only synced
   after that, so a redraw never takes a slider out from under the pointer. */

(function (Playground) {
  'use strict';

  var uid = 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function clampTo(d, v) {
    v = Math.max(d.min, Math.min(d.max, v));
    if (d.step === 1) v = Math.round(v);
    return v;
  }

  // Rewriting a field under the caret would fight whoever is typing.
  function put(input, v) {
    if (document.activeElement !== input) input.value = v;
  }

  /* A number field with up and down arrows in the page's own style, in place
     of the browser's. They are for the mouse and touch: the arrow keys already
     step the field, so the buttons stay out of the tab order. Holding one
     repeats. The field gets the events that typing in it would cause. */
  Playground.stepper = function (num) {
    var box = el('span', 'stepper');
    box.appendChild(num);
    var arrows = box.appendChild(el('span', 'stepper-arrows'));
    arrows.setAttribute('aria-hidden', 'true');
    [['stepUp', 'M1 4.5L4 1.5l3 3'], ['stepDown', 'M1 1.5l3 3 3-3']].forEach(function (a) {
      var b = arrows.appendChild(el('button'));
      b.type = 'button';
      b.tabIndex = -1;
      b.innerHTML = '<svg viewBox="0 0 8 6" width="8" height="6"><path d="' + a[1] +
        '" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
      var timer = 0;
      function step() {
        var before = num.value;
        num[a[0]]();
        if (num.value !== before) num.dispatchEvent(new Event('input', { bubbles: true }));
      }
      function stop() {
        if (!timer) return;
        clearTimeout(timer);
        timer = 0;
        num.dispatchEvent(new Event('change', { bubbles: true }));
      }
      b.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        step();
        timer = setTimeout(function again() { step(); timer = setTimeout(again, 60); }, 400);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
        b.addEventListener(n, stop);
      });
    });
    return box;
  };

  var BUILD = {
    slider: numeric, number: numeric,

    choice: function (d, model) {
      var row = el('div', 'ctrl ctrl--choice');
      if (d.as === 'segment') {
        var top = el('div', 'row-label');
        top.appendChild(el('span', 'mini-label', d.label));
        var seg = el('div', 'seg');
        seg.setAttribute('role', 'group');
        seg.setAttribute('aria-label', d.name || d.label);
        d.options.forEach(function (o) {
          var b = el('button', '', o.label);
          b.type = 'button';
          b._value = o.value;
          b.addEventListener('click', function () { model.set(d.id, o.value); });
          seg.appendChild(b);
        });
        top.appendChild(seg);
        row.appendChild(top);
        return { row: row, sync: function (v) {
          Array.prototype.forEach.call(seg.children, function (b) {
            b.setAttribute('aria-pressed', b._value === v ? 'true' : 'false');
          });
        } };
      }
      var id = d.inputId || 'pg-set-' + (++uid);
      var label = el('label', 'mini-label', d.label);
      label.htmlFor = id;
      var sel = el('select');
      sel.id = id;
      if (d.name) sel.setAttribute('aria-label', d.name);
      d.options.forEach(function (o) {
        var opt = el('option', '', o.label);
        opt.value = String(o.value);
        sel.appendChild(opt);
      });
      // Looked up by position: a value can be a number, an option's cannot.
      sel.addEventListener('change', function () { model.set(d.id, d.options[sel.selectedIndex].value); });
      row.appendChild(label);
      row.appendChild(sel);
      return { row: row, sync: function (v) {
        sel.selectedIndex = d.options.map(function (o) { return o.value; }).indexOf(v);
      } };
    },

    'switch': function (d, model) {
      var row = el('label', 'ctrl ctrl--switch');
      var box = el('input');
      box.type = 'checkbox';
      if (d.inputId) box.id = d.inputId;
      box.addEventListener('change', function () { model.set(d.id, box.checked); });
      row.appendChild(box);
      row.appendChild(el('span', '', d.label));
      return { row: row, sync: function (v) { box.checked = !!v; } };
    },

    color: function (d, model) {
      var row = el('div', 'ctrl ctrl--color');
      var top = el('div', 'row-label');
      top.appendChild(el('span', 'mini-label', d.label));
      var input = el('input');
      input.type = 'color';
      if (d.inputId) input.id = d.inputId;
      input.setAttribute('aria-label', d.name || d.label);
      var autoBtn, ownBtn;
      if (d.auto) {
        var seg = el('div', 'seg');
        autoBtn = el('button', '', d.auto);
        ownBtn = el('button', '', d.own || 'Custom');
        autoBtn.type = ownBtn.type = 'button';
        autoBtn.addEventListener('click', function () { model.set(d.id, 'auto'); });
        ownBtn.addEventListener('click', function () {
          if (model.get()[d.id] !== 'auto') return;
          model.set(d.id, d.custom ? d.custom() : input.value);
        });
        seg.appendChild(autoBtn);
        seg.appendChild(ownBtn);
        top.appendChild(seg);
      }
      input.addEventListener('input', function () { model.set(d.id, input.value); });
      row.appendChild(top);
      row.appendChild(input);
      return { row: row, sync: function (v) {
        var auto = v === 'auto';
        input.value = auto ? (d.shown ? d.shown() : '#000000') : v;
        input.disabled = auto;
        input.style.opacity = auto ? '.55' : '';
        if (autoBtn) {
          autoBtn.setAttribute('aria-pressed', auto ? 'true' : 'false');
          ownBtn.setAttribute('aria-pressed', auto ? 'false' : 'true');
        }
      } };
    },

    text: function (d, model) {
      var row = el('div', 'ctrl ctrl--text');
      var id = d.inputId || 'pg-set-' + (++uid);
      var label = el('label', 'mini-label', d.label);
      label.htmlFor = id;
      var input = el(d.rows > 1 ? 'textarea' : 'input', 'text');
      if (d.rows > 1) input.rows = d.rows; else input.type = 'text';
      input.id = id;
      input.autocomplete = 'off';
      if (d.name) input.setAttribute('aria-label', d.name);
      if (d.placeholder) input.placeholder = d.placeholder;
      if (d.maxLength) input.maxLength = d.maxLength;
      input.addEventListener('input', function () { model.set(d.id, input.value); });
      row.appendChild(label);
      row.appendChild(input);
      return { row: row, sync: function (v) { put(input, v); } };
    }
  };

  function numeric(d, model) {
    var row = el('div', 'ctrl');
    var top = el('div', 'ctrl-top');
    top.appendChild(el('span', 'ctrl-name', d.label));
    var val = el('span', 'ctrl-val');
    var num = el('input', 'num');
    num.type = 'number';
    num.setAttribute('inputmode', 'decimal');
    num.min = d.min; num.max = d.max; num.step = d.step;
    num.setAttribute('aria-label', d.name || d.label);
    val.appendChild(Playground.stepper(num));
    val.appendChild(el('span', 'num-unit', d.unit || ''));
    top.appendChild(val);
    row.appendChild(top);

    /* Typed values are taken as they are typed while they are in range, so
       the preview follows along, and clamped once the field is left —
       otherwise typing "1" on the way to "12" would snap to the floor. */
    function take(v, clamp) {
      if (v !== v) { if (clamp) num.value = model.get()[d.id]; return; }
      if (!clamp && (v < d.min || v > d.max)) return;
      v = clampTo(d, v);
      if (clamp) num.value = v;
      model.set(d.id, v);
    }
    num.addEventListener('input', function () { take(parseFloat(num.value), false); });
    num.addEventListener('change', function () { take(parseFloat(num.value), true); });

    var range = null;
    if (d.type !== 'number') {
      range = el('input');
      range.type = 'range';
      range.setAttribute('aria-label', d.name || d.label);
      range.min = d.min; range.max = d.max; range.step = d.step;
      if (d.inputId) range.id = d.inputId;
      range.addEventListener('input', function () { model.set(d.id, parseFloat(range.value)); });
      row.appendChild(range);
    }

    var chips = [];
    if (d.stops) {
      var box = el('div', 'stops');
      d.stops.forEach(function (s) {
        var b = el('button', 'chip', s.label);
        b.type = 'button';
        b._value = s.value;
        b.addEventListener('click', function () { model.set(d.id, s.value); });
        box.appendChild(b);
        chips.push(b);
      });
      row.appendChild(box);
    }

    return { row: row, sync: function (v) {
      put(num, v);
      if (range) {
        range.value = v;
        // Without this the slider announces "38", not "38 px".
        if (d.unit) range.setAttribute('aria-valuetext', v + ' ' + d.unit);
      }
      chips.forEach(function (b) {
        b.setAttribute('aria-pressed', b._value === v ? 'true' : 'false');
      });
    } };
  }

  Playground.settings = function (boxes, defs, model) {
    var rows = {};
    defs.forEach(function (d) {
      if (!BUILD[d.type]) throw new Error('Playground: setting "' + d.id + '" has no type "' + d.type + '"');
      if (d.step == null && (d.type === 'slider' || d.type === 'number')) d.step = 1;
      var made = BUILD[d.type](d, model);
      made.row.setAttribute('data-setting', d.id);
      if (d.hint) made.row.appendChild(el('p', 'hint', d.hint));
      (boxes.nodeType ? boxes : boxes[d.group]).appendChild(made.row);
      rows[d.id] = made;
    });
    var form = {
      sync: function () {
        var values = model.get();
        defs.forEach(function (d) {
          rows[d.id].sync(values[d.id]);
          rows[d.id].row.hidden = !!d.when && !d.when(values);
        });
      },
      row: function (id) { return rows[id] && rows[id].row; }
    };
    return form;
  };

  /* A value from outside — a file, a link, an older visit — made safe for its
     setting, or the fallback when it cannot be. */
  Playground.cleanValue = function (d, v, fallback) {
    switch (d.type) {
      case 'slider': case 'number':
        return typeof v === 'number' && isFinite(v) ? clampTo(d, v) : fallback;
      case 'choice':
        return d.options.some(function (o) { return o.value === v; }) ? v : fallback;
      case 'switch':
        return typeof v === 'boolean' ? v : fallback;
      case 'color':
        return (d.auto && v === 'auto') || /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
      case 'text':
        return typeof v === 'string' ? v.slice(0, d.maxLength || 2000) : fallback;
    }
    return fallback;
  };
})(window.Playground);

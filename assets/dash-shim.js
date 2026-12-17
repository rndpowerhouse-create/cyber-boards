/* 독립 실행용 최소 런타임.
 * 상황판 페이지 스크립트가 쓰는 dash.data / calc / draw / onData / colors / params 를
 * 정적 CSV 파일만으로 돌리기 위한 구현입니다. 페이지는 이 파일보다 먼저
 * window.DASH_SOURCES = { id: 'data/파일.csv', ... } 를 정해 둡니다.
 */
(function () {
  'use strict';
  var SOURCES = window.DASH_SOURCES || {};
  var VERSION = window.DASH_VERSION || '';
  var store = {};      // id -> {status, data, columns, message}
  var calcs = {};      // id -> {inputs, fn}
  var calcCache = {};  // id -> {key, result}
  var draws = [];      // {name, spec}
  var onDataFns = [];
  var params = {};
  var started = false;
  var scheduled = false;
  var widths = new WeakMap();
  var made = new WeakMap();

  function css(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function load(id) {
    if (store[id]) return store[id];
    var url = SOURCES[id];
    if (!url) { store[id] = { status: 'missing', data: [], message: 'no source ' + id }; return store[id]; }
    store[id] = { status: 'loading', data: [] };
    fetch(url + (VERSION ? (url.indexOf('?') < 0 ? '?' : '&') + 'v=' + VERSION : ''), { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status + ' ' + url); return r.text(); })
      .then(function (text) {
        var rows = d3.csvParse(text.replace(/^\uFEFF/, ''));
        var cols = rows.columns;
        var data = rows.map(function (r) {
          var o = {};
          cols.forEach(function (c) { o[c] = r[c] === '' || r[c] === undefined ? null : r[c]; });
          return o;
        });
        store[id] = { status: 'ok', data: data, columns: cols };
        schedule();
      })
      .catch(function (e) {
        store[id] = { status: 'error', data: [], message: String(e && e.message || e) };
        console.error('[dash] ' + id, e);
        schedule();
      });
    return store[id];
  }

  function calcData(id) {
    var c = calcs[id];
    var ins = c.inputs.map(function (i) { return dataOf(i); });
    var bad = ins.filter(function (d) { return d.status !== 'ok'; });
    if (bad.length) {
      var st = bad.some(function (d) { return d.status === 'error' || d.status === 'missing'; }) ? 'error' : 'loading';
      return { status: st, data: null, message: bad.map(function (d) { return d.message; }).filter(Boolean).join('; ') };
    }
    var args = ins.map(function (d) { return d.data; });
    var key = args.map(function (a) { return a; });
    var cached = calcCache[id];
    if (cached && cached.key.length === key.length && cached.key.every(function (k, i) { return k === key[i]; }) && cached.p === JSON.stringify(params)) {
      return cached.result;
    }
    var result;
    try {
      var v = c.fn.apply(null, args);
      result = { status: 'ok', data: v, columns: Array.isArray(v) && v[0] && typeof v[0] === 'object' ? Object.keys(v[0]) : undefined };
    } catch (e) {
      console.error('[dash] calc ' + id, e);
      result = { status: 'error', data: null, message: String(e && e.message || e) };
    }
    calcCache[id] = { key: key, p: JSON.stringify(params), result: result };
    return result;
  }

  function dataOf(id) {
    if (calcs[id]) return calcData(id);
    return load(id);
  }

  function visible(el) {
    return !el.closest('[hidden]');
  }

  function runDraw(d, el) {
    if (!visible(el)) return;
    try {
      if (typeof d.spec === 'function') {
        d.spec(el);
      } else {
        if (!made.has(el)) {
          el.replaceChildren();
          made.set(el, d.spec.mount ? d.spec.mount(el) : undefined);
        }
        if (d.spec.update) d.spec.update(el, made.get(el));
      }
    } catch (e) {
      console.error('[dash] draw ' + d.name, e);
      if (typeof d.spec === 'object') {
        try { if (d.spec.unmount) d.spec.unmount(el, made.get(el)); } catch (e2) { /* ignore */ }
        made.delete(el);
      }
    }
    widths.set(el, el.clientWidth);
  }

  function runAll() {
    scheduled = false;
    onDataFns.forEach(function (fn) { try { fn(); } catch (e) { console.error('[dash] onData', e); } });
    draws.forEach(function (d) {
      document.querySelectorAll('[data-draw="' + d.name + '"]').forEach(function (el) { runDraw(d, el); });
    });
  }

  function schedule() {
    if (!started || scheduled) return;
    scheduled = true;
    requestAnimationFrame(runAll);
  }

  var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function (entries) {
    entries.forEach(function (en) {
      var el = en.target;
      var w = el.clientWidth;
      if (widths.get(el) === w) return;
      var name = el.getAttribute('data-draw');
      draws.forEach(function (d) { if (d.name === name) runDraw(d, el); });
    });
  }) : null;

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(schedule, 120);
  });

  window.dash = {
    colors: [],
    data: dataOf,
    calc: function (id, def) { calcs[id] = { inputs: def.inputs || [], fn: def.fn }; },
    loader: function () { /* CSV 파일만 쓰므로 필요 없음 */ },
    draw: function (name, spec) {
      if (spec === undefined) {
        draws.forEach(function (d) {
          if (d.name === name) document.querySelectorAll('[data-draw="' + name + '"]').forEach(function (el) { runDraw(d, el); });
        });
        return;
      }
      draws.push({ name: name, spec: spec });
    },
    onData: function (fn) { onDataFns.push(fn); if (started) { try { fn(); } catch (e) { console.error(e); } } },
    refresh: function (id) { delete store[id]; load(id); },
    params: function () { return Object.assign({}, params); },
    setParams: function (p) {
      Object.keys(p).forEach(function (k) { if (p[k] === null || p[k] === undefined) delete params[k]; else params[k] = p[k]; });
      schedule();
    },
    resetParams: function () { params = {}; schedule(); },
    setLink: function () { /* 정적 사이트에서는 쓰지 않음 */ }
  };

  function start() {
    window.dash.colors = [css('--chart-1', '#4f8ff7'), css('--chart-2', '#f0a43a'), css('--chart-3', '#5fc4b8'), css('--chart-4', '#c88cf0')];
    started = true;
    runAll();
    if (ro) document.querySelectorAll('[data-draw]').forEach(function (el) { ro.observe(el); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else setTimeout(start, 0);

  // 테마가 바뀌면 색을 다시 읽고 다시 그립니다.
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    var onChange = function () { if (started) { window.dash.colors = [css('--chart-1', '#4f8ff7'), css('--chart-2', '#f0a43a'), css('--chart-3', '#5fc4b8'), css('--chart-4', '#c88cf0')]; calcCache = {}; schedule(); } };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
  }
})();

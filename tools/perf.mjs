// Pan/zoom benchmark for the map, in headless Chrome over the DevTools protocol.
//
//   python3 -m http.server 8765          (in another shell, from the repo root)
//   node tools/perf.mjs [url] [--runs N] [--json]
//
// Two profiles: desktop (1440x900 at 2x) and a simulated phone (390x844 at 3x, CPU slowed 4x). A simulated phone is
// not a real one: Safari on iOS draws SVG differently, so check a real phone before trusting the phone column.
// Each run loads the page fresh with the cache off, then drives the map with synthetic wheel and drag events and
// records a Chrome trace. Numbers are the median over runs, in ms per frame unless noted. Headless Chrome holds
// 60 fps here whatever the cost, so compare the per-frame work, not the frame rate.
//
//   our JS       time in the page's own event handlers (zoom handler: markers, clusters, labels)
//   all JS       every script task on the main thread, from the trace: also counts d3's own handling, work done when
//                a gesture ends (re-clustering, labels) and work deferred to an animation frame (the slider's redraw)
//   layout+paint main-thread style, layout and paint, forced or not
//   forced       of which forced mid-frame by code reading sizes (getBoundingClientRect and friends)
//   GPU          GPU-process work: drawing the frame, mostly the coastline
//   slider       drag the date slider 60 days back and forth, 2 days per frame (skipped when the page has none)
//   click group  synchronous time of clicking the first group in the list, before the fly-to starts
//   SVG nodes    elements in the map's SVG: at world view on load, and with the first group selected
//   loaded KB    bytes of same-origin files fetched by the time the page has loaded (encoded size)
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, n === '--json' ? 1 : 2).slice(1)[0] ?? true; };
const JSON_OUT = !!flag('--json'), RUNS = +(flag('--runs') || 3);
const URL_ = args[0] || 'http://localhost:8765/';
const CHROME = process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const PORT = 9300 + Math.floor(Math.random() * 600);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const profileDir = mkdtempSync(join(tmpdir(), 'fleetwatch-perf-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profileDir}`, '--no-first-run',
  '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
async function shutdown(code) {
  if (chrome.exitCode === null) { const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, sleep(3000)]); }
  rmSync(profileDir, { recursive: true, force: true });
  process.exit(code);
}
process.on('unhandledRejection', e => { console.error(e); shutdown(1); });

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch {}
}
if (!target) { console.error(`Chrome did not start (${CHROME}). Set CHROME to its path.`); await shutdown(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map(), waiters = [], trace = [];
ws.addEventListener('message', m => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); return; }
  if (d.method === 'Tracing.dataCollected') trace.push(...d.params.value);
  for (const w of waiters.filter(w => w.method === d.method)) { waiters.splice(waiters.indexOf(w), 1); w.res(d); }
});
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const once = method => new Promise(res => waiters.push({ method, res }));
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails));
  return r.result.result.value;
}

// In-page driver. Every step runs in its own animation frame. Wheel steps of deltaY 50 zoom by about 1.07x.
const SETUP = `(() => {
  const svg = document.querySelector('#map');
  const r = svg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const nf = () => new Promise(res => requestAnimationFrame(res));
  const wait = ms => new Promise(res => setTimeout(res, ms));
  async function run(n, step) { await nf(); await nf(); let js = 0;
    for (let i = 0; i < n; i++) { const t0 = performance.now(); step(i); js += performance.now() - t0; await nf(); } return js / n; }
  const wheel = dy => svg.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: cx, clientY: cy, bubbles: true, cancelable: true, view: window }));
  const mouse = (type, x, el) => (el || window).dispatchEvent(new MouseEvent(type, { clientX: x, clientY: cy, button: 0, buttons: 1, bubbles: true, cancelable: true, view: window }));
  const until = async (ok, ms) => { const t = performance.now(); while (!ok() && performance.now() - t < ms) await wait(50); };
  const zoomBy = async n => { for (let i = 0; i < Math.abs(n); i++) wheel(n > 0 ? -50 : 50); await wait(1500); await nf(); };
  const drag = async n => { mouse('mousedown', cx, svg); const v = await run(n, i => mouse('mousemove', cx + (i < n / 2 ? i : n - i) * 8)); mouse('mouseup', cx); return v; };
  const nodes = () => svg.querySelectorAll('*').length;
  window.__perf = {
    ready: () => until(() => svg.querySelector('.mk') && document.querySelector('#list .item'), 8000).then(() => true),
    nodes,
    loadedKB: () => Math.round(performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'))
      .filter(e => new URL(e.name).origin === location.origin).reduce((s, e) => s + (e.encodedBodySize || 0), 0) / 1024),
    zoom: async () => { const v = await run(60, i => wheel(i < 30 ? -50 : 50)); await wait(400); return v; },   // 1x -> 8x -> 1x
    pan: async () => { await zoomBy(16); const v = await drag(60); await zoomBy(-16); return v; },          // at ~3x
    panDeep: async () => { await zoomBy(30); const v = await drag(60); await zoomBy(-30); return v; },      // at ~8x
    slider: async () => {                                                                                 // 60 days back and forth
      const s = document.querySelector('#tslider'); if (!s) return null;
      const v0 = +s.value, set = v => { s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); };
      const v = await run(60, i => set(v0 - 2 * (i < 30 ? i + 1 : 59 - i)));
      s.dispatchEvent(new Event('change', { bubbles: true })); await wait(400); return v; },
    click: () => { const it = document.querySelector('#list .item'); const t0 = performance.now(); it.click(); return performance.now() - t0; },
    nodesSelected: async () => { await wait(1500); return nodes(); },
  };
  return true;
})()`;

const CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc', 'viz', 'benchmark'];
// Script tasks on the main thread. They nest (an event dispatched from an animation frame), so their intervals are
// merged before summing.
const JS_EVENTS = new Set(['EventDispatch', 'TimerFire', 'FireAnimationFrame', 'FunctionCall', 'RunMicrotasks', 'EvaluateScript', 'V8.Execute']);
async function traced(expr, frames) {
  trace.length = 0;
  await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: CATS } });
  const js = await evaluate(expr);
  const done = once('Tracing.tracingComplete'); await send('Tracing.end'); await done;
  if (js === null) return null;
  const threads = {};
  for (const e of trace) if (e.ph === 'M' && e.name === 'thread_name') threads[e.pid + ':' + e.tid] = e.args.name;
  const t = { render: 0, forced: 0, gpu: 0 }, spans = [];
  for (const e of trace) {
    if (e.ph !== 'X' || !e.dur) continue;
    const th = threads[e.pid + ':' + e.tid], ms = e.dur / 1000;
    if (th === 'CrRendererMain') {
      if (['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint'].includes(e.name)) t.render += ms;
      else if (e.name === 'Blink.ForcedStyleAndLayout.UpdateTime') t.forced += ms;
      else if (JS_EVENTS.has(e.name)) spans.push([e.ts, e.ts + e.dur]);
    } else if (th === 'CrGpuMain' && e.name === 'GPUTask') t.gpu += ms;
  }
  let all = 0, end = -Infinity;
  for (const [a, b] of spans.sort((x, y) => x[0] - y[0])) { if (b > end) { all += b - Math.max(a, end); end = b; } }
  return { js, all: all / 1000 / frames, render: t.render / frames, forced: t.forced / frames, gpu: t.gpu / frames };
}

const PROFILES = [
  { name: 'desktop', metrics: { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }, cpu: 1 },
  { name: 'phone (sim.)', metrics: { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }, cpu: 4 },
];
await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
const raw = {};
for (const p of PROFILES) {
  await send('Emulation.setDeviceMetricsOverride', p.metrics);
  await send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
  raw[p.name] = [];
  for (let run = 0; run < RUNS; run++) {
    const loaded = once('Page.loadEventFired');
    await send('Page.navigate', { url: URL_ });
    await loaded; await sleep(1200);
    await evaluate(SETUP); await evaluate('__perf.ready()');
    raw[p.name].push({
      loadedKB: await evaluate('__perf.loadedKB()'),
      nodes: await evaluate('__perf.nodes()'),
      zoom: await traced('__perf.zoom()', 60),
      pan: await traced('__perf.pan()', 60),
      panDeep: await traced('__perf.panDeep()', 60),
      slider: await traced('__perf.slider()', 60),
      click: await evaluate('__perf.click()'),
      nodesSelected: await evaluate('__perf.nodesSelected()'),
    });
  }
}
ws.close();

const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
// null when a phase didn't run (no slider on the page)
const get = (runs, path) => { const v = runs.map(r => path.split('.').reduce((o, k) => o?.[k], r)); return v.some(x => x == null) ? null : median(v); };
const ROWS = [
  ['loaded KB', 'loadedKB', 0], ['SVG nodes, world view', 'nodes', 0], ['SVG nodes, group selected', 'nodesSelected', 0],
  ['zoom 1x-8x: our JS', 'zoom.js'], ['zoom: all JS', 'zoom.all'], ['zoom: layout+paint', 'zoom.render'], ['zoom: forced', 'zoom.forced'], ['zoom: GPU', 'zoom.gpu'],
  ['pan at 3x: our JS', 'pan.js'], ['pan at 3x: all JS', 'pan.all'], ['pan at 3x: layout+paint', 'pan.render'], ['pan at 3x: GPU', 'pan.gpu'],
  ['pan at 8x: our JS', 'panDeep.js'], ['pan at 8x: all JS', 'panDeep.all'], ['pan at 8x: layout+paint', 'panDeep.render'], ['pan at 8x: GPU', 'panDeep.gpu'],
  ['slider drag: all JS', 'slider.all'], ['slider: layout+paint', 'slider.render'], ['slider: forced', 'slider.forced'], ['slider: GPU', 'slider.gpu'],
  ['click group (ms, once)', 'click', 1],
];
const fmt = (v, dp) => (v == null ? 'n/a' : v.toFixed(dp));
if (JSON_OUT) console.log(JSON.stringify(Object.fromEntries(Object.entries(raw).map(([k, runs]) =>
  [k, Object.fromEntries(ROWS.map(([label, path, dp = 2]) => { const v = get(runs, path); return [path, v == null ? null : +v.toFixed(dp)]; }))])), null, 2));
else {
  console.log(`${URL_} · median of ${RUNS} run(s) · ms per frame unless noted\n`);
  console.log('                            ' + PROFILES.map(p => p.name.padStart(14)).join(''));
  for (const [label, path, dp = 2] of ROWS)
    console.log(label.padEnd(28) + PROFILES.map(p => fmt(get(raw[p.name], path), dp).padStart(14)).join(''));
}
await shutdown(0);

// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Humo de la interfaz sin navegador: se importa js/app.js con un DOM simulado y se ejercitan
// todas las vistas, todas las paletas y los tres exportadores.
import test from 'node:test';
import assert from 'node:assert/strict';

const els = {}, blobs = [];
const ctx2d = () => new Proxy({}, {
  get: (_, k) => (k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}),
  set: () => true,
});
function dummy(id) {
  const own = { id };
  return new Proxy(function () {}, {
    get: (_, k) => (k in own ? own[k] : k === 'getContext' ? () => ctx2d()
      : k === 'getBoundingClientRect' ? () => ({ left: 0, top: 0, width: 1024, height: 512 })
      : k === 'toBlob' ? (cb) => cb(new Blob(['png']))
      : k === 'width' ? 1024 : k === 'height' ? 512 : dummy()),
    set: (_, k, v) => { own[k] = v; return true; },
    apply: () => dummy(),
  });
}
const radios = (vals) => vals.map((value) => ({ value, onchange: null }));
const groups = {
  'input[name=view]': radios(['dens', 'vort', 'vec', 'stream']),
  'input[name=tool]': radios(['inject', 'paint', 'erase']),
  'input[data-p]': ['visc', 'inflow', 'diss', 'dt', 'gain'].map((p, i) => ({
    dataset: { p }, value: String([0.0002, 3, 0.004, 0.35, 1.5][i]), addEventListener() {}, parentElement: { querySelector: () => ({}) } })),
};
globalThis.document = {
  getElementById: (id) => els[id] || (els[id] = dummy(id)),
  createElement: () => dummy(), querySelectorAll: (sel) => groups[sel] || [], addEventListener() {}, body: dummy(),
  documentElement: {}, title: '',
};
Object.defineProperty(globalThis, 'navigator', { value: { language: 'es-ES' }, configurable: true });
globalThis.requestAnimationFrame = () => 0;
URL.createObjectURL = (b) => { blobs.push(b); return 'blob:test'; };

await import('../js/app.js');

test('todas las combinaciones vista × paleta se dibujan sin excepciones', () => {
  for (const id of ['cian', 'verde', 'magenta', 'ambar', 'hielo', 'viridis', 'inferno']) {
    els.palette.value = id; els.palette.onchange();
    for (const r of groups['input[name=view]']) { r.onchange(); els['exp-png'].onclick(); }
  }
  assert.equal(blobs.length, 28);
});

test('exportación CSV: cabecera de metadatos y una fila por celda con 7 columnas', async () => {
  blobs.length = 0;
  els['exp-csv'].onclick();
  const lines = (await blobs[0].text()).split('\n');
  assert.equal(lines[4], 'i,j,u,v,p,dens,solid');
  assert.equal(lines.length, 5 + 128 * 64);
  assert.ok(lines.slice(5).every((l) => l.split(',').length === 7));
});

test('exportación JSON: configuración reproducible (rejilla, semilla, parámetros, paleta)', async () => {
  blobs.length = 0;
  els['exp-json'].onclick();
  const cfg = JSON.parse(await blobs[0].text());
  assert.deepEqual(cfg.grid, { nx: 128, ny: 64 });
  assert.equal(typeof cfg.seed, 'number');
  assert.equal(cfg.params.dt, 0.35);
  assert.equal(cfg.params.gain, 1.5);
  assert.equal(cfg.palette, 'inferno');
});

test('botón reiniciar y herramientas del ratón existen', () => {
  els.reset.onclick();
  for (const r of groups['input[name=tool]']) r.onchange();
  assert.ok(els['toggle-panel'].onclick);
});

test('selector de idioma: cambia la barra de estado y el CSV a ES, EN y FR', async () => {
  const cases = [['es', 'celdas/paso', '# config:'], ['en', 'cells/step', '# config:'], ['fr', 'cellules/pas', '# config :']];
  for (const [lang, statusWord, csvWord] of cases) {
    els.lang.value = lang; els.lang.onchange();
    assert.ok(els.status.textContent.includes(statusWord), `${lang}: estado = ${els.status.textContent}`);
    blobs.length = 0; els['exp-csv'].onclick();
    const lines = (await blobs[0].text()).split('\n');
    assert.ok(lines[1].startsWith(csvWord), `${lang}: ${lines[1]}`);
    assert.equal(lines[4], 'i,j,u,v,p,dens,solid');
  }
  els.pause.onclick();
  assert.equal(els.pause.textContent, 'reprendre');
  els.pause.onclick();
  assert.equal(els.pause.textContent, 'pause');
});

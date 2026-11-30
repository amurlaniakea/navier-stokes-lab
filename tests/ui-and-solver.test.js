// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
// Estructura de la UI (panel, notas, exportación) y humo del solver sin navegador (DOM simulado).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('la página tiene panel, paleta, exportación y notas plegables', () => {
  const html = read('index.html');
  for (const id of ['panel', 'palette', 'glow', 'toggle-panel', 'exp-png', 'exp-csv', 'exp-json', 'status', 'cv']) {
    assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
  }
  assert.ok((html.match(/<details/g) || []).length >= 12, 'notas y secciones del panel plegables');
  assert.ok(html.includes('∇·u = 0'), 'incluye la ecuación de incompresibilidad');
});

function dummy() {
  return new Proxy(function () {}, {
    get: (_, k) => (k === 'getContext' ? () => ctx2d() : k === 'getBoundingClientRect' ? () => ({ left: 0, top: 0, width: 1024, height: 512 })
      : k === 'width' ? 1024 : k === 'height' ? 512 : dummy()),
    set: () => true, apply: () => dummy(),
  });
}
const ctx2d = () => new Proxy({}, {
  get: (_, k) => (k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}),
  set: () => true,
});

test('el solver arranca sin navegador: 30 pasos finitos, acotados y con obstáculo en reposo', () => {
  const sandbox = vm.createContext({
    document: { getElementById: () => dummy(), createElement: () => dummy(), querySelectorAll: () => [], addEventListener() {}, body: dummy() },
    requestAnimationFrame() {}, performance, Math, console,
  });
  vm.runInContext(read('js/app.js') + '\n;this.__t = { step, u, v, solid, params, PALETTES };', sandbox, { filename: 'js/app.js' });
  const t = sandbox.__t;
  for (let k = 0; k < 30; k++) t.step();
  let umax = 0;
  for (let k = 0; k < t.u.length; k++) {
    assert.ok(Number.isFinite(t.u[k]) && Number.isFinite(t.v[k]), 'velocidad finita');
    umax = Math.max(umax, Math.hypot(t.u[k], t.v[k]));
    if (t.solid[k]) assert.ok(t.u[k] === 0 && t.v[k] === 0, 'no-deslizamiento en obstáculo');
  }
  assert.ok(umax < 4 * t.params.inflow, `velocidad máxima acotada (${umax})`);
  assert.ok(t.PALETTES.length >= 6 && t.PALETTES.every((p) => p.lut.length === 768), 'paletas con tabla de 256 colores');
});

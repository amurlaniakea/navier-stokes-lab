// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Núcleo físico: determinismo, estabilidad, no-deslizamiento, diagnósticos, geometría, paletas y sonda de estela.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSolver } from '../js/core/solver.js';
import { divMax, divMean, kineticEnergy, maxSpeed } from '../js/core/diagnostics.js';
import { mulberry32 } from '../js/core/rng.js';
import { probeWake } from '../js/analysis/wake.js';
import { PALETTES } from '../js/viz/palettes.js';

// Hash FNV-1a de los bytes de varios campos (para comparar estados exactamente).
function hashState(st) {
  let h = 0x811c9dc5;
  for (const arr of [st.u, st.v, st.dens]) {
    const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    for (let k = 0; k < b.length; k++) { h ^= b[k]; h = Math.imul(h, 0x01000193) >>> 0; }
  }
  return h;
}
const run = (seed, steps) => { const s = createSolver({ seed }); for (let k = 0; k < steps; k++) s.step(); return s; };

test('RNG: determinista con semilla y siempre en [0,1)', () => {
  const a = mulberry32(7), b = mulberry32(7), c = mulberry32(8);
  const sa = Array.from({ length: 50 }, a), sb = Array.from({ length: 50 }, b), sc = Array.from({ length: 50 }, c);
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  assert.ok(sa.every((x) => x >= 0 && x < 1));
});

test('V7 determinismo: misma semilla => mismo estado; otra semilla => distinto; reset reproduce', () => {
  const h1 = hashState(run(42, 40).state), h2 = hashState(run(42, 40).state), h3 = hashState(run(43, 40).state);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  const s = run(42, 40); s.reset(42);
  assert.equal(hashState(s.state), hashState(createSolver({ seed: 42 }).state), 'reset(semilla) = estado inicial');
});

test('el solver es estable: campos finitos, velocidad acotada y no-deslizamiento en el obstáculo', () => {
  const s = run(1, 60), { u, v, dens, solid } = s.state;
  for (let k = 0; k < u.length; k++) {
    assert.ok(Number.isFinite(u[k]) && Number.isFinite(v[k]) && Number.isFinite(dens[k]));
    if (solid[k]) assert.ok(u[k] === 0 && v[k] === 0 && dens[k] === 0);
  }
  assert.ok(maxSpeed(s.grid, u, v) < 4 * s.params.inflow);
});

test('V3 divergencia: tras project, |∇·u| queda acotada (umbrales iniciales, a calibrar)', () => {
  // Medido el 2026-11-30 (U=3, 40 pasos, 40 iteraciones GS): media ≈ 0.008, máximo ≈ 0.22 en el borde del obstáculo.
  // El máximo NO baja al subir las iteraciones (150 -> 0.26, 600 -> 0.28): es del borde escalonado, no de la convergencia.
  const s = run(1, 40), { u, v, solid } = s.state;
  const mean = divMean(s.grid, u, v, solid), max = divMax(s.grid, u, v, solid);
  assert.ok(mean < 0.02, `media |div| = ${mean}`);
  assert.ok(max < 0.5, `máx |div| = ${max}`);
});

test('diagnósticos: energía cinética positiva y finita', () => {
  const s = run(1, 10), e = kineticEnergy(s.grid, s.state.u, s.state.v, s.state.solid);
  assert.ok(e > 0 && Number.isFinite(e));
});

test('geometría: el cilindro inicial tiene el área esperada (πr² con r=6) y paintCircle sube la versión', () => {
  const s = createSolver({ seed: 1 });
  const n = s.state.solid.reduce((a, b) => a + b, 0), area = Math.PI * 36;
  assert.ok(Math.abs(n - area) / area < 0.1, `celdas sólidas = ${n}`);
  const ver = s.solidVersion; s.paintCircle(90, 32, 3, 1);
  assert.equal(s.solidVersion, ver + 1);
});

test('paletas: 7 tablas de 256 colores con extremos distintos', () => {
  assert.equal(PALETTES.length, 7);
  for (const p of PALETTES) {
    assert.equal(p.lut.length, 768, p.id);
    assert.notDeepEqual(Array.from(p.lut.slice(0, 3)), Array.from(p.lut.slice(765, 768)), p.id);
  }
});

test('sonda de estela: devuelve una medida por posición y es reproducible', () => {
  const cfg = { steps: 80, seed: 5, offsets: [8, 20] };
  const a = probeWake(cfg), b = probeWake(cfg);
  assert.equal(a.length, 2);
  assert.deepEqual(a, b);
  assert.ok(a.every((r) => Number.isFinite(r.sd) && Number.isInteger(r.crossings)));
});

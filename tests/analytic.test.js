// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Validación del núcleo contra soluciones analíticas y propiedades físicas (V1, V2) y paridad del túnel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSolver } from '../js/core/solver.js';
import { divMean } from '../js/core/diagnostics.js';
import { taylorGreenDecay } from '../js/analysis/taylor-green.js';
import { couetteAnalytic, couetteError } from '../js/analysis/couette.js';

function hashState(st) {
  let h = 0x811c9dc5;
  for (const arr of [st.u, st.v, st.dens]) {
    const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    for (let k = 0; k < b.length; k++) { h ^= b[k]; h = Math.imul(h, 0x01000193) >>> 0; }
  }
  return h;
}

test('golden: el túnel (semilla 42, 40 pasos) coincide bit a bit con el solver anterior a los contornos', () => {
  // Si cambias la física A PROPÓSITO, actualiza este valor y dilo en el mensaje del commit.
  const s = createSolver({ seed: 42 });
  for (let k = 0; k < 40; k++) s.step();
  assert.equal(hashState(s.state), 2366912120);
});

test('contorno desconocido: createSolver lanza un error claro', () => {
  assert.throws(() => createSolver({ boundary: 'nope' }), /contorno desconocido/);
});

test('periódico: un flujo uniforme se conserva (comprueba el envoltorio de la advección)', () => {
  const s = createSolver({ nx: 24, ny: 16, boundary: 'periodic', params: { visc: 0, dt: 0.7 } });
  s.initField(() => [1, 0.5]);
  for (let k = 0; k < 60; k++) s.step();
  let dev = 0;
  for (let j = 1; j <= 16; j++) for (let i = 1; i <= 24; i++) { const c = i + s.grid.W * j; dev = Math.max(dev, Math.abs(s.state.u[c] - 1), Math.abs(s.state.v[c] - 0.5)); }
  assert.ok(dev < 1e-5, `desvío ${dev}`);
});

test('V1a Taylor-Green: con viscosidad física dominante, la energía decae con ν_ef ≈ ν (error < 2 %)', () => {
  // Medido: desvío -0.27 % (ν = 0.5, U0 = 0.01, Δt = 1, 64x64, 100 pasos).
  const r = taylorGreenDecay({ n: 64, visc: 0.5, dt: 1, U0: 0.01, steps: 100 });
  assert.ok(Math.abs(r.nuEff - 0.5) / 0.5 < 0.02, `ν_ef = ${r.nuEff}`);
});

test('V1b viscosidad numérica (ν físico = 0): crece con la amplitud y reproduce las cifras de las notas didácticas', () => {
  // Cifras publicadas en la nota "Número de Reynolds" (64x64, Δt = 0.35, 300 pasos): ≈0.07, ≈0.2, ≈0.5.
  const nu = [0.3, 1, 3].map((U0) => taylorGreenDecay({ n: 64, visc: 0, dt: 0.35, U0, steps: 300 }).nuNum);
  assert.ok(nu[0] < nu[1] && nu[1] < nu[2], `no creciente: ${nu}`);
  assert.ok(nu[0] > 0.06 && nu[0] < 0.075, `U=0.3: ${nu[0]}`);
  assert.ok(nu[1] > 0.19 && nu[1] < 0.23, `U=1: ${nu[1]}`);
  assert.ok(nu[2] > 0.45 && nu[2] < 0.58, `U=3: ${nu[2]}`);
  assert.ok(nu[2] > 0.01 * 20, 'la viscosidad numérica supera con mucho el máximo del slider (0.01)');
});

test('V2 Couette: la solución analítica empieza en 0 y termina en el perfil lineal', () => {
  assert.ok(Math.abs(couetteAnalytic(10, 0, 32, 1, 1)) < 5e-3);
  assert.ok(Math.abs(couetteAnalytic(10, 1e6, 32, 1, 1) - 10 / 32) < 1e-12);
});

test('V2 Couette transitorio: difusión y no-deslizamiento coinciden con la solución analítica (error < 1 % de U)', () => {
  // Medido: 0.20 % (Δt = 1, 100 pasos) y 0.10 % (Δt = 0.25, 400 pasos); |v| ~ 1e-10.
  for (const [dt, steps] of [[1, 100], [0.25, 400]]) {
    const r = couetteError({ nu: 0.5, dt, steps });
    assert.ok(r.err < 0.01, `Δt=${dt}: error ${r.err}`);
    assert.ok(r.vmax < 1e-6, `|v|máx ${r.vmax}`);
  }
});

test('cavidad con tapa: aparece recirculación, la tapa arrastra el fluido y la divergencia queda pequeña', () => {
  // Medido (24x24, ν = 0.24, 1500 pasos): u_mín ≈ -0.15 en y/L ≈ 0.48; u junto a la tapa ≈ 0.83; media |div| ≈ 2e-3.
  // Es una comprobación cualitativa: NO se compara con el benchmark de Ghia (pendiente de transcribir de la fuente primaria).
  const s = createSolver({ nx: 24, ny: 24, boundary: 'cavity', params: { visc: 0.24, dt: 1, lid: 1 } });
  for (let k = 0; k < 1500; k++) s.step();
  const { u, v, solid } = s.state, W = s.grid.W;
  let umin = 0, jm = 0;
  for (let j = 1; j <= 24; j++) { const c = u[12 + W * j]; if (c < umin) { umin = c; jm = j; } }
  assert.ok(umin < -0.08, `u_min = ${umin}`);
  assert.ok((jm - 0.5) / 24 > 0.35 && (jm - 0.5) / 24 < 0.6, `y/L del mínimo = ${(jm - 0.5) / 24}`);
  assert.ok(u[12 + W * 24] > 0.6, 'la tapa arrastra el fluido contiguo');
  assert.ok(divMean(s.grid, u, v, solid) < 0.01);
});

// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
/* =====================================================================
 * Solver de fluidos 2D incompresible — método de Jos Stam ("Stable Fluids", 1999)
 * Sin DOM y sin Math.random: importable desde Node (tests) y reproducible con semilla.
 *
 * Ecuaciones:   du/dt = -(u·∇)u - ∇p + ν∇²u     y     ∇·u = 0
 * Bucle por paso:
 *   1) addInflow : fuerza u = U en el borde izquierdo (+ franjas de humo trazador)
 *   2) diffuse   : implícita (Gauss-Seidel)  -> término ν∇²u
 *   3) advect    : semi-lagrangiana           -> término -(u·∇)u
 *   4) project   : Helmholtz-Hodge            -> fuerza ∇·u = 0 (conservación de la masa)
 * Nota honesta: la advección semi-lagrangiana añade viscosidad NUMÉRICA además de la del slider.
 * ===================================================================== */
import { makeGrid } from './grid.js';
import { makeBoundary, BOUNDARIES } from './boundary.js';
import { advect } from './advection.js';
import { project as projectField } from './pressure.js';
import { paintCircle as paintCircleMask } from './geometry.js';
import { mulberry32 } from './rng.js';

export const DEFAULT_PARAMS = { visc: 0.0002, inflow: 3, diss: 0.004, dt: 0.35 };
const DIFFUSE_ITERS = 20, PROJECT_ITERS = 40;

export function createSolver({ nx = 128, ny = 64, seed = 1, params = {}, boundary = 'tunnel' } = {}) {
  if (!BOUNDARIES.includes(boundary)) throw new Error('contorno desconocido: ' + boundary);
  const g = makeGrid(nx, ny, { wrapX: boundary === 'periodic' || boundary === 'couette', wrapY: boundary === 'periodic' }), { size, W } = g;
  const prm = { ...DEFAULT_PARAMS, ...params };
  const f32 = () => new Float32Array(size);
  const st = { u: f32(), v: f32(), p: f32(), dens: f32(), solid: new Uint8Array(size) };
  const u0 = f32(), v0 = f32(), dens0 = f32(), div = f32();
  let solidVersion = 0;
  const bnd = makeBoundary(g, boundary, prm);

  function enforceSolid() {                               // no-deslizamiento: velocidad 0 y sin humo en el obstáculo
    const { u, v, dens, solid } = st;
    for (let k = 0; k < size; k++) if (solid[k]) { u[k] = 0; v[k] = 0; dens[k] = 0; }
  }

  // ---- Fase 1: addInflow ----
  function addInflow() {
    const { u, v, dens, solid } = st;
    for (let j = 1; j <= ny; j++) {
      for (let i = 1; i <= 3; i++) { const c = i + W * j; if (!solid[c]) { u[c] = prm.inflow; v[c] *= 0.5; } }
      if (((j >> 2) & 1) === 0) dens[1 + W * j] = 1;     // franjas de humo para ver el flujo
    }
  }

  // ---- Fase 2: diffuse (implícita): x = (x0 + a·Σvecinos) / (1 + 4a) ----
  function diffuse(b, x, x0) {
    const a = prm.dt * prm.visc;
    for (let k = 0; k < DIFFUSE_ITERS; k++) {
      for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) {
        const c = i + W * j;
        x[c] = (x0[c] + a * (x[c - 1] + x[c + 1] + x[c - W] + x[c + W])) / (1 + 4 * a);
      }
      bnd(b, x);
    }
  }

  // ---- Fase 4: project (tras reimponer el obstáculo) ----
  function project() {
    projectField(g, { u: st.u, v: st.v, p: st.p, div, solid: st.solid }, bnd, PROJECT_ITERS);
    enforceSolid();
  }

  // ---- Un paso completo: addInflow -> diffuse -> advect -> project ----
  function step() {
    const { u, v, dens } = st;
    if (boundary === 'tunnel') addInflow();                // solo el túnel fuerza una entrada
    u0.set(u); v0.set(v);
    diffuse(1, u, u0); diffuse(2, v, v0);
    u0.set(u); v0.set(v);
    advect(g, prm.dt, u, u0, u0, v0); bnd(1, u);
    advect(g, prm.dt, v, v0, u0, v0); bnd(2, v);
    enforceSolid();
    project();                                            // masa conservada: ∇·u ≈ 0
    dens0.set(dens);                                      // el humo es un trazador pasivo
    advect(g, prm.dt, dens, dens0, u, v); bnd(0, dens);
    const keep = 1 - prm.diss;
    for (let k = 0; k < size; k++) dens[k] *= keep;
    enforceSolid();
  }

  function paintCircle(cx, cy, r, val) { paintCircleMask(g, st.solid, cx, cy, r, val); solidVersion++; }

  // Estado inicial. Túnel: cilindro + perturbación mínima (con semilla) para romper la simetría.
  // Otros contornos: fluido en reposo (y se puede imponer un campo con initField).
  function reset(newSeed = seed) {
    const rng = mulberry32(newSeed);
    for (const f of [st.u, st.v, u0, v0, st.dens, dens0, st.p, div]) f.fill(0);
    st.solid.fill(0);
    if (boundary === 'tunnel') {
      paintCircle(nx * 0.25, ny / 2, 6, 1);
      for (let k = 0; k < size; k++) { st.u[k] = prm.inflow; st.v[k] = (rng() - 0.5) * 0.02; }
      enforceSolid();
    } else { bnd(1, st.u); bnd(2, st.v); bnd(0, st.dens); }
  }

  // Impone la velocidad inicial fn(x, y) -> [u, v] en los centros de celda (x = i - 0.5, y = j - 0.5).
  function initField(fn) {
    for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) { const [uu, vv] = fn(i - 0.5, j - 0.5); st.u[i + W * j] = uu; st.v[i + W * j] = vv; }
    bnd(1, st.u); bnd(2, st.v); enforceSolid();
  }

  reset();
  return { grid: g, params: prm, boundary, state: st, step, reset, initField, paintCircle, get solidVersion() { return solidVersion; } };
}

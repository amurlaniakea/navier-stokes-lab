// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Decaimiento de Taylor-Green 2D en caja periódica (solución exacta de Navier-Stokes):
//   u = U0 sin(kx) cos(ky),  v = -U0 cos(kx) sin(ky),  k = 2π/n   =>   E(t) = E0 exp(-4 ν k² t)
// Midiendo cuánto decae la energía se obtiene la viscosidad EFECTIVA del solver: ν_ef = ν + ν_num,
// donde ν_num es la viscosidad numérica (sobre todo de la advección semi-lagrangiana).
import { createSolver } from '../core/solver.js';
import { kineticEnergy } from '../core/diagnostics.js';

export function taylorGreenDecay({ n = 64, visc = 0, dt = 0.35, U0 = 1, steps = 300 } = {}) {
  const sim = createSolver({ nx: n, ny: n, boundary: 'periodic', params: { visc, dt } });
  const k = 2 * Math.PI / n;
  sim.initField((x, y) => [U0 * Math.sin(k * x) * Math.cos(k * y), -U0 * Math.cos(k * x) * Math.sin(k * y)]);
  const e0 = kineticEnergy(sim.grid, sim.state.u, sim.state.v, sim.state.solid);
  for (let i = 0; i < steps; i++) sim.step();
  const e = kineticEnergy(sim.grid, sim.state.u, sim.state.v, sim.state.solid);
  const nuEff = -Math.log(e / e0) / (4 * k * k * steps * dt);
  return { nuEff, nuNum: nuEff - visc, energyRatio: e / e0 };
}

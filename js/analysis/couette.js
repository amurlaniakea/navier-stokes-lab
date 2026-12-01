// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Flujo de Couette transitorio entre dos placas (inferior en reposo, superior con velocidad U), desde el reposo:
//   u(y,t) = U y/H + Σ_{n≥1} (2U/(nπ)) (-1)^n sin(nπy/H) exp(-ν n²π² t/H²)
// Los centros de celda están en y = j - 0.5 con H = ny. Sirve para validar la difusión y el no-deslizamiento.
import { createSolver } from '../core/solver.js';

export function couetteAnalytic(y, t, H, nu, U, terms = 200) {
  let s = U * y / H;
  for (let n = 1; n <= terms; n++) s += (2 * U / (n * Math.PI)) * (-1) ** n * Math.sin(n * Math.PI * y / H) * Math.exp(-nu * n * n * Math.PI ** 2 * t / (H * H));
  return s;
}

// Error máximo |numérico - analítico| / U en una columna, y |v| máx (debe ser ~0 en un flujo 1D).
export function couetteError({ nx = 8, ny = 32, nu = 0.5, dt = 1, steps = 100, U = 1 } = {}) {
  const sim = createSolver({ nx, ny, boundary: 'couette', params: { visc: nu, dt, lid: U } });
  for (let k = 0; k < steps; k++) sim.step();
  const { u, v } = sim.state, { W } = sim.grid, col = nx >> 1, t = steps * dt;
  let err = 0, vmax = 0;
  for (let j = 1; j <= ny; j++) {
    err = Math.max(err, Math.abs(u[col + W * j] - couetteAnalytic(j - 0.5, t, ny, nu, U)) / U);
    vmax = Math.max(vmax, Math.abs(v[col + W * j]));
  }
  return { err, vmax, t };
}

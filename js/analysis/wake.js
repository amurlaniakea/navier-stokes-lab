// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Sonda de estela: velocidad vertical v en puntos aguas abajo del cilindro inicial.
// Si hay desprendimiento sostenido de vórtices, v oscila con amplitud apreciable (sd) junto al cilindro.
import { createSolver } from '../core/solver.js';

export function probeWake({ steps = 2500, seed = 12345, params = {}, offsets = [8, 20, 40, 70], dy = 3, nx = 128, ny = 64 } = {}) {
  const sim = createSolver({ nx, ny, seed, params });
  const cx = nx * 0.25, y = Math.round(ny / 2 + dy), warm = Math.floor(steps / 2);
  const cols = offsets.map((o) => Math.round(cx + o)), series = cols.map(() => []);
  for (let k = 0; k < steps; k++) {
    sim.step();
    if (k >= warm) cols.forEach((x, i) => series[i].push(sim.state.v[sim.grid.ix(x, y)]));
  }
  return offsets.map((offset, i) => {
    const s = series[i], n = s.length, m = s.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / n);
    let crossings = 0;
    for (let k = 1; k < n; k++) if ((s[k - 1] - m) * (s[k] - m) < 0) crossings++;
    return { offset, sd, crossings };
  });
}

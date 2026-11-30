// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Diagnósticos del campo (solo celdas interiores de fluido). Sin DOM.
export function maxSpeed(g, u, v) {
  const { nx, ny, W } = g; let m = 0;
  for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) { const c = i + W * j, q = u[c] * u[c] + v[c] * v[c]; if (q > m) m = q; }
  return Math.sqrt(m);
}
// Máximo de |∇·u| (diferencias centrales) en celdas de fluido: debe ser pequeño tras project().
export function divMax(g, u, v, solid) {
  const { nx, ny, W } = g; let m = 0;
  for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) {
    const c = i + W * j; if (solid[c]) continue;
    m = Math.max(m, Math.abs(0.5 * (u[c + 1] - u[c - 1] + v[c + W] - v[c - W])));
  }
  return m;
}
// Media de |∇·u| en celdas de fluido (más representativa que el máximo, que se concentra en el borde del obstáculo).
export function divMean(g, u, v, solid) {
  const { nx, ny, W } = g; let sum = 0, n = 0;
  for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) {
    const c = i + W * j; if (solid[c]) continue;
    sum += Math.abs(0.5 * (u[c + 1] - u[c - 1] + v[c + W] - v[c - W])); n++;
  }
  return n ? sum / n : 0;
}
// Energía cinética media por celda de fluido: 0.5·<u²+v²>.
export function kineticEnergy(g, u, v, solid) {
  const { nx, ny, W } = g; let e = 0, n = 0;
  for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) {
    const c = i + W * j; if (solid[c]) continue;
    e += 0.5 * (u[c] * u[c] + v[c] * v[c]); n++;
  }
  return n ? e / n : 0;
}

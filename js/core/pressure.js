// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Proyección de Helmholtz-Hodge: resuelve  ∇²p = ∇·u  (Gauss-Seidel) y resta ∇p para que ∇·u = 0.
// Vecinos sólidos: condición de Neumann (se omiten del promedio), así el flujo no atraviesa el obstáculo.
// bnd(b, x) aplica las condiciones de contorno de la caja. Después de llamar hay que reimponer solid.
export function project(g, { u, v, p, div, solid }, bnd, iters) {
  const { nx, ny, W } = g;
  for (let j = 1; j <= ny; j++) {
    for (let i = 1; i <= nx; i++) {
      const c = i + W * j;
      div[c] = solid[c] ? 0 : -0.5 * (u[c + 1] - u[c - 1] + v[c + W] - v[c - W]);
      p[c] = 0;
    }
  }
  bnd(0, div); bnd(3, p);
  for (let k = 0; k < iters; k++) {
    for (let j = 1; j <= ny; j++) {
      for (let i = 1; i <= nx; i++) {
        const c = i + W * j; if (solid[c]) continue;
        let s = 0, n = 0;
        if (!solid[c - 1]) { s += p[c - 1]; n++; }
        if (!solid[c + 1]) { s += p[c + 1]; n++; }
        if (!solid[c - W]) { s += p[c - W]; n++; }
        if (!solid[c + W]) { s += p[c + W]; n++; }
        p[c] = n ? (div[c] + s) / n : 0;
      }
    }
    bnd(3, p);
  }
  for (let j = 1; j <= ny; j++) {
    for (let i = 1; i <= nx; i++) {
      const c = i + W * j; if (solid[c]) continue;
      const pl = solid[c - 1] ? p[c] : p[c - 1], pr = solid[c + 1] ? p[c] : p[c + 1];
      const pd = solid[c - W] ? p[c] : p[c - W], pu = solid[c + W] ? p[c] : p[c + W];
      u[c] -= 0.5 * (pr - pl);
      v[c] -= 0.5 * (pu - pd);
    }
  }
  bnd(1, u); bnd(2, v);
}

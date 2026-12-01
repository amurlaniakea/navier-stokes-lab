// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Interpolación bilineal. En direcciones no periódicas se recorta al interior del dominio;
// en las periódicas la posición da la vuelta (las celdas fantasma contienen la imagen periódica).
export function sample(g, f, x, y) {
  const { nx, ny, W } = g;
  x = g.wrapX ? ((x - 0.5) % nx + nx) % nx + 0.5 : Math.min(Math.max(x, 0.5), nx + 0.5);
  y = g.wrapY ? ((y - 0.5) % ny + ny) % ny + 0.5 : Math.min(Math.max(y, 0.5), ny + 0.5);
  const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0, c = i0 + W * j0;
  return (1 - s1) * ((1 - t1) * f[c] + t1 * f[c + W]) + s1 * ((1 - t1) * f[c + 1] + t1 * f[c + 1 + W]);
}

// Advección semi-lagrangiana: d(x) = d0(x - dt·u(x)). Se pregunta "¿de dónde vino esta celda?" y
// se copia el valor de allí. Es incondicionalmente estable, pero la interpolación suaviza (viscosidad numérica).
export function advect(g, dt, d, d0, uu, vv) {
  const { nx, ny, W } = g;
  for (let j = 1; j <= ny; j++) {
    for (let i = 1; i <= nx; i++) {
      const c = i + W * j;
      d[c] = sample(g, d0, i - dt * uu[c], j - dt * vv[c]);
    }
  }
}

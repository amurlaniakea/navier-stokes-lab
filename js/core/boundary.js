// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Condiciones de contorno de la caja (celdas fantasma).
// b = 1: componente u · b = 2: componente v · b = 0: escalar (humo) · b = 3: presión.
export function setBnd(g, inflow, b, x) {
  const { nx, ny, W } = g;
  for (let j = 1; j <= ny; j++) {
    x[0 + W * j] = b === 1 ? inflow : 0;                         // entrada: viento hacia la derecha
    x[nx + 1 + W * j] = b === 3 ? 0 : x[nx + W * j];             // salida abierta (p = 0, el resto se copia)
  }
  for (let i = 1; i <= nx; i++) {                                 // paredes superior/inferior: v = 0, u libre
    x[i + W * 0] = b === 2 ? -x[i + W * 1] : x[i + W * 1];
    x[i + W * (ny + 1)] = b === 2 ? -x[i + W * ny] : x[i + W * ny];
  }
}

// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Máscara de obstáculos: solid[c] = 1 marca una celda rígida (velocidad 0, sin humo).
// Los bordes son "en escalera" (celdas completas): es una aproximación de primer orden.
export function paintCircle(g, solid, cx, cy, r, val) {
  const { nx, ny, W } = g;
  for (let j = 1; j <= ny; j++) {
    for (let i = 2; i <= nx - 1; i++) {
      if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r) solid[i + W * j] = val;
    }
  }
}

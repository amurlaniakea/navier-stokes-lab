// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Rejilla regular de nx x ny celdas interiores + 1 celda "fantasma" alrededor (para contornos).
// Los campos son arrays planos: el índice de la celda (i, j) es i + W*j, con i en 0..nx+1 y j en 0..ny+1.
export function makeGrid(nx, ny) {
  const W = nx + 2, H = ny + 2;
  return { nx, ny, W, H, size: W * H, ix: (i, j) => i + W * j };
}

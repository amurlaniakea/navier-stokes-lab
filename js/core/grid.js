// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Rejilla regular de nx x ny celdas interiores + 1 celda "fantasma" alrededor (para contornos).
// Los campos son arrays planos: el índice de la celda (i, j) es i + W*j, con i en 0..nx+1 y j en 0..ny+1.
// Los centros de celda están en (i - 0.5, j - 0.5) y el tamaño de celda es 1 (unidades de rejilla).
// wrapX / wrapY: el dominio es periódico en esa dirección (la advección da la vuelta al borde).
export function makeGrid(nx, ny, { wrapX = false, wrapY = false } = {}) {
  const W = nx + 2, H = ny + 2;
  return { nx, ny, W, H, size: W * H, wrapX, wrapY, ix: (i, j) => i + W * j };
}

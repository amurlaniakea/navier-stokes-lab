// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Condiciones de contorno de la caja (celdas fantasma). makeBoundary devuelve bnd(b, x) con
//   b = 1: componente u · b = 2: componente v · b = 0: escalar (humo, divergencia) · b = 3: presión
// Tipos:
//   'tunnel'   entrada a la izquierda (u = U), salida abierta a la derecha, paredes superior/inferior con v = 0 (u libre)
//   'periodic' periódico en x e y (caja de Taylor-Green)
//   'couette'  periódico en x; pared inferior en reposo y pared superior que se mueve con velocidad lid (no-deslizamiento)
//   'cavity'   cuatro paredes con no-deslizamiento; la tapa superior se mueve con velocidad lid
// No-deslizamiento: la celda fantasma refleja la velocidad (-u) para que valga 0 en la pared; la tapa usa 2·lid - u.
// La presión usa condición de Neumann (copia) en paredes y se envuelve en los bordes periódicos.
export const BOUNDARIES = ['tunnel', 'periodic', 'couette', 'cavity'];

export function makeBoundary(g, type, prm) {
  const { nx, ny, W } = g;
  const I = (i, j) => i + W * j;
  const lid = () => prm.lid ?? 1;
  if (type === 'tunnel') {
    return (b, x) => {
      for (let j = 1; j <= ny; j++) {
        x[I(0, j)] = b === 1 ? prm.inflow : 0;                   // entrada: viento hacia la derecha
        x[I(nx + 1, j)] = b === 3 ? 0 : x[I(nx, j)];             // salida abierta (p = 0, el resto se copia)
      }
      for (let i = 1; i <= nx; i++) {                             // paredes superior/inferior: v = 0, u libre
        x[I(i, 0)] = b === 2 ? -x[I(i, 1)] : x[I(i, 1)];
        x[I(i, ny + 1)] = b === 2 ? -x[I(i, ny)] : x[I(i, ny)];
      }
    };
  }
  const wrapCols = (x) => { for (let j = 0; j <= ny + 1; j++) { x[I(0, j)] = x[I(nx, j)]; x[I(nx + 1, j)] = x[I(1, j)]; } };
  const wrapRows = (x) => { for (let i = 1; i <= nx; i++) { x[I(i, 0)] = x[I(i, ny)]; x[I(i, ny + 1)] = x[I(i, 1)]; } };
  if (type === 'periodic') return (b, x) => { wrapRows(x); wrapCols(x); };
  if (type === 'couette' || type === 'cavity') {
    return (b, x) => {
      const noSlip = b === 1 || b === 2;
      for (let i = 1; i <= nx; i++) {                             // pared inferior (reposo) y superior (tapa móvil)
        x[I(i, 0)] = noSlip ? -x[I(i, 1)] : x[I(i, 1)];
        x[I(i, ny + 1)] = b === 1 ? 2 * lid() - x[I(i, ny)] : b === 2 ? -x[I(i, ny)] : x[I(i, ny)];
      }
      if (type === 'couette') { wrapCols(x); return; }
      for (let j = 1; j <= ny; j++) {                             // paredes laterales
        x[I(0, j)] = noSlip ? -x[I(1, j)] : x[I(1, j)];
        x[I(nx + 1, j)] = noSlip ? -x[I(nx, j)] : x[I(nx, j)];
      }
      x[I(0, 0)] = 0.5 * (x[I(1, 0)] + x[I(0, 1)]);
      x[I(nx + 1, 0)] = 0.5 * (x[I(nx, 0)] + x[I(nx + 1, 1)]);
      x[I(0, ny + 1)] = 0.5 * (x[I(1, ny + 1)] + x[I(0, ny)]);
      x[I(nx + 1, ny + 1)] = 0.5 * (x[I(nx, ny + 1)] + x[I(nx + 1, ny)]);
    };
  }
  throw new Error('contorno desconocido: ' + type);
}

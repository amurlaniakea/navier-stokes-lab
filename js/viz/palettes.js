// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Paletas de color: afectan SOLO a la visualización, nunca a la física. Sin DOM.
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const mono = acc => { const a = hex(acc), k = [5, 5, 8]; return [k, mix(k, a, 0.4), a, mix(a, [255, 255, 255], 0.35)]; };
export const PALETTES = [
  { id: 'cian',    name: 'Neón cian',      line: '#00f3ff', stops: mono('#00f3ff'), div: ['#ff2bd6', '#00f3ff'] },
  { id: 'verde',   name: 'Verde cuántico', line: '#39ff88', stops: mono('#39ff88'), div: ['#ff2bd6', '#39ff88'] },
  { id: 'magenta', name: 'Magenta',        line: '#ff2bd6', stops: mono('#ff2bd6'), div: ['#ffd400', '#ff2bd6'] },
  { id: 'ambar',   name: 'Ámbar',          line: '#ffb000', stops: mono('#ffb000'), div: ['#00a2ff', '#ffb000'] },
  { id: 'hielo',   name: 'Hielo',          line: '#cfe8ff', stops: mono('#9fd0ff'), div: ['#ff8a3d', '#9fd0ff'] },
  // Aproximaciones por 5-6 puntos de Viridis e Inferno (aptas para daltonismo)
  { id: 'viridis', name: 'Viridis (daltonismo)', line: '#b4de2c',
    stops: ['#440154', '#3e4a89', '#26828e', '#35b779', '#fde725'].map(hex), div: ['#ff8a3d', '#3e8bff'] },
  { id: 'inferno', name: 'Inferno (calor)', line: '#fca50a',
    stops: ['#000004', '#420a68', '#932667', '#dd513a', '#fca50a', '#fcffa4'].map(hex), div: ['#fcffa4', '#3e8bff'] },
];
export function buildLUT(stops) {                              // tabla de 256 colores interpolados
  const lut = new Uint8ClampedArray(256 * 3);
  for (let k = 0; k < 256; k++) {
    const x = k / 255 * (stops.length - 1), i = Math.min(stops.length - 2, x | 0);
    lut.set(mix(stops[i], stops[i + 1], x - i), k * 3);
  }
  return lut;
}
PALETTES.forEach(p => { p.lut = buildLUT(p.stops); p.divRGB = p.div.map(hex); });

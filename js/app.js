/*
SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
SPDX-License-Identifier: AGPL-3.0-or-later
*/
/* =====================================================================
 * Túnel de viento 2D — Navier-Stokes incompresible (Jos Stam, "Stable Fluids")
 * 0 dependencias · JS vanilla · Canvas 2D · Float32Array
 *
 * Ecuaciones:   du/dt = -(u·∇)u - ∇p + ν∇²u     y     ∇·u = 0
 * Bucle por paso (cada fase es una función legible más abajo):
 *   1) addInflow : fuerza u = U en el borde izquierdo (+ humo trazador)
 *   2) diffuse   : implícita (Gauss-Seidel) -> término ν∇²u
 *   3) advect    : semi-lagrangiana -> término -(u·∇)u (estable)
 *   4) project   : Helmholtz-Hodge, resta ∇p para que ∇·u = 0 (masa)
 * Nota honesta: la advección semi-lagrangiana introduce viscosidad
 * NUMÉRICA además de la del slider; el número de Reynolds efectivo es
 * menor que el "real". Es un modelo didáctico, no un CFD de precisión.
 * ===================================================================== */
'use strict';

// ---- Rejilla: NX x NY celdas interiores + 1 celda fantasma alrededor ----
const NX = 128, NY = 64, W = NX + 2, H = NY + 2, SIZE = W * H, SCALE = 8;
const IX = (i, j) => i + W * j;
const ITER = 40;                        // iteraciones Gauss-Seidel

const u = new Float32Array(SIZE),  v = new Float32Array(SIZE);
const u0 = new Float32Array(SIZE), v0 = new Float32Array(SIZE);
const dens = new Float32Array(SIZE), dens0 = new Float32Array(SIZE);
const p = new Float32Array(SIZE),  div = new Float32Array(SIZE);
const solid = new Uint8Array(SIZE);     // 1 = celda de obstáculo

const params = { visc: 0.0002, inflow: 3, diss: 0.004, dt: 0.35, gain: 1.5 };  // gain = solo visual
const ui = { view: 'dens', tool: 'inject', paused: false, glow: true, palette: null };

// ---- Paletas de color: afectan SOLO a la visualización, nunca a la física ----
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const mono = acc => { const a = hex(acc), k = [5, 5, 8]; return [k, mix(k, a, 0.4), a, mix(a, [255, 255, 255], 0.35)]; };
const PALETTES = [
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
function buildLUT(stops) {                              // tabla de 256 colores interpolados
  const lut = new Uint8ClampedArray(256 * 3);
  for (let k = 0; k < 256; k++) {
    const x = k / 255 * (stops.length - 1), i = Math.min(stops.length - 2, x | 0);
    lut.set(mix(stops[i], stops[i + 1], x - i), k * 3);
  }
  return lut;
}
PALETTES.forEach(p => { p.lut = buildLUT(p.stops); p.divRGB = p.div.map(hex); });
ui.palette = PALETTES[0];

// ---- Condiciones de contorno de la caja ----
// b=1: componente u · b=2: componente v · b=0: escalar · b=3: presión
function setBnd(b, x) {
  for (let j = 1; j <= NY; j++) {
    x[IX(0, j)]      = (b === 1) ? params.inflow : 0;   // entrada: viento hacia la derecha
    x[IX(NX + 1, j)] = (b === 3) ? 0 : x[IX(NX, j)];    // salida abierta (p=0, resto copia)
  }
  for (let i = 1; i <= NX; i++) {                       // paredes superior/inferior: v=0, u libre
    x[IX(i, 0)]      = (b === 2) ? -x[IX(i, 1)]  : x[IX(i, 1)];
    x[IX(i, NY + 1)] = (b === 2) ? -x[IX(i, NY)] : x[IX(i, NY)];
  }
}

// No-deslizamiento: velocidad 0 (y sin humo) dentro del obstáculo
function enforceSolid() {
  for (let k = 0; k < SIZE; k++) if (solid[k]) { u[k] = 0; v[k] = 0; dens[k] = 0; }
}

// ---- Fase 1: addInflow ----
function addInflow() {
  for (let j = 1; j <= NY; j++) {
    for (let i = 1; i <= 3; i++) { const k = IX(i, j); if (!solid[k]) { u[k] = params.inflow; v[k] *= 0.5; } }
    if (((j >> 2) & 1) === 0) dens[IX(1, j)] = 1;       // franjas de humo para ver el flujo
  }
}

// ---- Fase 2: diffuse (implícita, Gauss-Seidel): x = (x0 + a·Σvecinos)/(1+4a) ----
function diffuse(b, x, x0) {
  const a = params.dt * params.visc;
  for (let k = 0; k < 20; k++) {
    for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
      const c = IX(i, j);
      x[c] = (x0[c] + a * (x[c - 1] + x[c + 1] + x[c - W] + x[c + W])) / (1 + 4 * a);
    }
    setBnd(b, x);
  }
}

// ---- Fase 3: advect (semi-lagrangiana): d(x) = d0(x - dt·u(x)) con interp. bilineal ----
function advect(b, d, d0, uu, vv) {
  for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
    const c = IX(i, j);
    d[c] = sample(d0, i - params.dt * uu[c], j - params.dt * vv[c]);
  }
  setBnd(b, d);
}
function sample(f, x, y) {                              // interpolación bilineal con recorte
  x = Math.min(Math.max(x, 0.5), NX + 0.5); y = Math.min(Math.max(y, 0.5), NY + 0.5);
  const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0, c = IX(i0, j0);
  return (1 - s1) * ((1 - t1) * f[c] + t1 * f[c + W]) + s1 * ((1 - t1) * f[c + 1] + t1 * f[c + 1 + W]);
}

// ---- Fase 4: project (Helmholtz-Hodge) ----
// Resolvemos ∇²p = ∇·u y restamos ∇p. Vecinos sólidos: Neumann (se omiten del
// promedio), de modo que el flujo no atraviesa el obstáculo.
function project() {
  for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
    const c = IX(i, j);
    div[c] = solid[c] ? 0 : -0.5 * (u[c + 1] - u[c - 1] + v[c + W] - v[c - W]);
    p[c] = 0;
  }
  setBnd(0, div); setBnd(3, p);
  for (let k = 0; k < ITER; k++) {
    for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
      const c = IX(i, j); if (solid[c]) continue;
      let s = 0, n = 0;
      if (!solid[c - 1]) { s += p[c - 1]; n++; }
      if (!solid[c + 1]) { s += p[c + 1]; n++; }
      if (!solid[c - W]) { s += p[c - W]; n++; }
      if (!solid[c + W]) { s += p[c + W]; n++; }
      p[c] = n ? (div[c] + s) / n : 0;
    }
    setBnd(3, p);
  }
  for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
    const c = IX(i, j); if (solid[c]) continue;
    const pl = solid[c - 1] ? p[c] : p[c - 1], pr = solid[c + 1] ? p[c] : p[c + 1];
    const pd = solid[c - W] ? p[c] : p[c - W], pu = solid[c + W] ? p[c] : p[c + W];
    u[c] -= 0.5 * (pr - pl);
    v[c] -= 0.5 * (pu - pd);
  }
  setBnd(1, u); setBnd(2, v); enforceSolid();
}

// ---- Un paso completo: addInflow -> diffuse -> advect -> project ----
function step() {
  addInflow();
  u0.set(u); v0.set(v);
  diffuse(1, u, u0); diffuse(2, v, v0);
  u0.set(u); v0.set(v);
  advect(1, u, u0, u0, v0); advect(2, v, v0, u0, v0);
  enforceSolid();
  project();                                            // masa conservada: ∇·u ≈ 0
  dens0.set(dens);                                      // el humo solo es pasivo
  advect(0, dens, dens0, u, v);
  const keep = 1 - params.diss;
  for (let k = 0; k < SIZE; k++) dens[k] *= keep;
  enforceSolid();
}

// ---- Estado inicial: cilindro + perturbación mínima para romper simetría ----
function paintCircle(cx, cy, r, val) {
  for (let j = 1; j <= NY; j++) for (let i = 2; i <= NX - 1; i++)
    if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r) solid[IX(i, j)] = val;
  maskDirty = true;
}
let maskDirty = true;
function reset() {
  for (const f of [u, v, u0, v0, dens, dens0, p, div]) f.fill(0);
  solid.fill(0); paintCircle(NX * 0.25, NY / 2, 6, 1);
  for (let k = 0; k < SIZE; k++) { u[k] = params.inflow; v[k] = (Math.random() - 0.5) * 0.02; }
  enforceSolid();
}

// ---- Interacción con el ratón ----
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
let last = null;
function cell(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * NX + 1, (e.clientY - r.top) / r.height * NY + 1];
}
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); last = cell(e); apply(e, last, last); });
cv.addEventListener('pointermove', e => { if (!last) return; const c = cell(e); apply(e, last, c); last = c; });
cv.addEventListener('pointerup', () => last = null);
function apply(e, a, b) {
  const [x, y] = b;
  if (ui.tool === 'inject') {                           // fuerza = arrastre del ratón
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const c = IX(Math.round(x) + i, Math.round(y) + j);
      if (Math.round(x) + i < 1 || Math.round(x) + i > NX || Math.round(y) + j < 1 || Math.round(y) + j > NY || solid[c]) continue;
      u[c] += (b[0] - a[0]) * 2; v[c] += (b[1] - a[1]) * 2; dens[c] = 1;
    }
  } else paintCircle(x, y, 3, ui.tool === 'paint' ? 1 : 0);
}

// ---- Visualización ----
const fieldCv = document.createElement('canvas'); fieldCv.width = NX; fieldCv.height = NY;
const fctx = fieldCv.getContext('2d'), img = fctx.createImageData(NX, NY);
const maskCv = document.createElement('canvas'); maskCv.width = NX; maskCv.height = NY;
const mctx = maskCv.getContext('2d'), mimg = mctx.createImageData(NX, NY);

function drawField(mode) {
  const d = img.data, lut = ui.palette.lut;
  for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
    const c = IX(i, j), o = ((j - 1) * NX + (i - 1)) * 4;
    let r = 0, g = 0, b = 0;
    if (mode === 'dens') { const k = ((Math.min(1, dens[c] * params.gain) * 255) | 0) * 3; r = lut[k]; g = lut[k + 1]; b = lut[k + 2]; }
    else { // vorticidad ω = ∂v/∂x - ∂u/∂y: magenta (+) / cian (-)
      const w = ((v[c + 1] - v[c - 1]) - (u[c + W] - u[c - W])) * 0.5, t = Math.min(1, Math.abs(w) * 1.2);
      const col = ui.palette.divRGB[w > 0 ? 0 : 1]; r = col[0] * t; g = col[1] * t; b = col[2] * t;
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  fctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(fieldCv, 0, 0, cv.width, cv.height);
}
function drawVectors() {
  ctx.lineWidth = 1; ctx.strokeStyle = ui.palette.line; ctx.beginPath();
  for (let j = 2; j <= NY; j += 4) for (let i = 2; i <= NX; i += 4) {
    const c = IX(i, j), x = (i - 0.5) * SCALE, y = (j - 0.5) * SCALE;
    ctx.moveTo(x, y); ctx.lineTo(x + u[c] * SCALE * 1.5, y + v[c] * SCALE * 1.5);
  }
  ctx.stroke();
}
function drawStreamlines() {                            // trazas integradas sobre el campo (u,v)
  ctx.shadowBlur = ui.glow ? 12 : 0; ctx.shadowColor = ui.palette.line;   // ← brillo neón SOLO aquí (desactivable)
  ctx.strokeStyle = ui.palette.line; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  const N = 28;
  for (let s = 0; s < N; s++) {
    let x = 1.5, y = (s + 0.5) * NY / N + 1;
    ctx.beginPath(); ctx.moveTo((x - 0.5) * SCALE, (y - 0.5) * SCALE);
    for (let k = 0; k < 400; k++) {
      const uu = sample(u, x, y), vv = sample(v, x, y), sp = Math.hypot(uu, vv);
      if (sp < 1e-4) break;
      x += uu / sp * 0.6; y += vv / sp * 0.6;
      if (x < 1 || x > NX || y < 1 || y > NY || solid[IX(Math.round(x), Math.round(y))]) break;
      ctx.lineTo((x - 0.5) * SCALE, (y - 0.5) * SCALE);
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;                                   // apagar el brillo para el resto
}
function drawObstacle() {                               // silueta nítida, sin brillo
  if (maskDirty) {
    for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
      const o = ((j - 1) * NX + (i - 1)) * 4, s = solid[IX(i, j)];
      mimg.data[o] = 28; mimg.data[o + 1] = 33; mimg.data[o + 2] = 42; mimg.data[o + 3] = s ? 255 : 0;
    }
    mctx.putImageData(mimg, 0, 0); maskDirty = false;
  }
  ctx.shadowBlur = 0; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(maskCv, 0, 0, cv.width, cv.height);
}
let frames = 0, fps = 0, t0 = performance.now();
function render() {
  ctx.shadowBlur = 0; ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (ui.view === 'dens' || ui.view === 'vort') drawField(ui.view);
  else if (ui.view === 'vec') drawVectors();
  else drawStreamlines();
  drawObstacle();
  ctx.shadowBlur = 0; ctx.fillStyle = '#7d8a94'; ctx.font = "12px 'JetBrains Mono','Fira Code','Courier New',monospace";
  ctx.fillText(`${fps} FPS · ${NX}x${NY} · ${ui.view}`, 8, 16);
}

// ---- Barra de estado: magnitudes que ayudan a interpretar la simulación ----
const statusEl = document.getElementById('status');
function updateStatus() {
  let m = 0; for (let k = 0; k < SIZE; k++) { const q = u[k] * u[k] + v[k] * v[k]; if (q > m) m = q; }
  const D = 12;                                         // diámetro del cilindro inicial, en celdas
  const re = params.visc > 0 ? (params.inflow * D / params.visc).toExponential(1) : '∞ (ν=0)';
  statusEl.textContent = `Re nominal (D=${D} celdas): ${re} · U·Δt = ${(params.inflow * params.dt).toFixed(2)} celdas/paso · |u|máx·Δt = ${(Math.sqrt(m) * params.dt).toFixed(2)} celdas/paso`;
}

// ---- Controles y bucle principal ----
document.querySelectorAll('input[data-p]').forEach(el => {
  const out = el.parentElement.querySelector('output');
  const upd = () => { params[el.dataset.p] = +el.value; out.textContent = el.value; updateStatus(); };
  el.addEventListener('input', upd); upd();
});
document.querySelectorAll('input[name=view]').forEach(el => el.onchange = () => ui.view = el.value);
document.querySelectorAll('input[name=tool]').forEach(el => el.onchange = () => ui.tool = el.value);
document.getElementById('pause').onclick = e => { ui.paused = !ui.paused; e.target.textContent = ui.paused ? 'continuar' : 'pausa'; };
document.getElementById('reset').onclick = reset;

function loop(now) {
  if (!ui.paused) step();
  render();
  frames++; if (now - t0 >= 1000) { fps = frames; frames = 0; t0 = now; updateStatus(); }
  requestAnimationFrame(loop);
}
// ---- Paleta, brillo, panel plegable ----
const palSel = document.getElementById('palette');
PALETTES.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; palSel.appendChild(o); });
palSel.onchange = () => { ui.palette = PALETTES.find(p => p.id === palSel.value) || PALETTES[0]; };
document.getElementById('glow').onchange = e => { ui.glow = e.target.checked; };
function togglePanel() { document.body.classList.toggle('panel-off'); }
document.getElementById('toggle-panel').onclick = togglePanel;
document.addEventListener('keydown', e => {             // tecla P: mostrar/ocultar el panel
  const ty = e.target.type || '';
  if ((e.key === 'p' || e.key === 'P') && e.target.tagName !== 'SELECT' && ty !== 'text' && ty !== 'number') togglePanel();
});

// ---- Exportación: imagen, datos del campo y configuración (para clase, informes o análisis) ----
function download(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
function snapshotConfig() {
  return { app: 'navier-stokes-lab', grid: { nx: NX, ny: NY }, params: { ...params },
    view: ui.view, palette: ui.palette.id, glow: ui.glow,
    units: 'adimensional: longitud en celdas, tiempo en pasos de simulación' };
}
document.getElementById('exp-png').onclick = () => { render(); cv.toBlob(b => download(`navier-stokes-lab-${stamp()}.png`, b)); };
document.getElementById('exp-json').onclick = () =>
  download(`navier-stokes-lab-config-${stamp()}.json`, new Blob([JSON.stringify(snapshotConfig(), null, 2)], { type: 'application/json' }));
document.getElementById('exp-csv').onclick = () => {
  const cfg = snapshotConfig(), rows = [
    '# navier-stokes-lab: instantánea del campo (unidades adimensionales: celdas y pasos de tiempo)',
    '# config: ' + JSON.stringify(cfg.params) + ' · rejilla ' + NX + 'x' + NY,
    '# u,v = velocidad (celdas por unidad de tiempo); p = presión de la última proyección (relativa, no calibrada);',
    '# dens = humo trazador pasivo (0..1, no es una magnitud física); solid = 1 si la celda es obstáculo',
    'i,j,u,v,p,dens,solid'];
  for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
    const c = IX(i, j);
    rows.push([i, j, u[c].toFixed(5), v[c].toFixed(5), p[c].toFixed(5), dens[c].toFixed(5), solid[c]].join(','));
  }
  download(`navier-stokes-lab-campo-${stamp()}.csv`, new Blob([rows.join('\n')], { type: 'text/csv' }));
};

reset(); requestAnimationFrame(loop);

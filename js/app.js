// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
/* Interfaz y visualización (navegador). La física vive en js/core/ (sin DOM, testeable en Node). */
import { createSolver } from './core/solver.js';
import { sample } from './core/advection.js';
import { maxSpeed } from './core/diagnostics.js';
import { PALETTES } from './viz/palettes.js';
import { t, getLang, setLang, detectLang, applyDom, onLangChange } from './i18n/index.js';

const SEED = 20261130;                                  // semilla fija: misma configuración => mismo resultado
const SCALE = 8;                                        // píxeles del lienzo por celda
const sim = createSolver({ nx: 128, ny: 64, seed: SEED });
const { grid: g, state: st, params } = sim;
const { nx: NX, ny: NY } = g, IX = g.ix;
const { u, v, p, dens, solid } = st;                    // los arrays no se reasignan: estas referencias siguen vigentes
const ui = { view: 'dens', tool: 'inject', paused: false, glow: true, palette: PALETTES[0], gain: 1.5 };

// ---- Interacción con el ratón ----
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
let last = null;
function cell(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * NX + 1, (e.clientY - r.top) / r.height * NY + 1];
}
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); last = cell(e); apply(last, last); });
cv.addEventListener('pointermove', e => { if (!last) return; const c = cell(e); apply(last, c); last = c; });
cv.addEventListener('pointerup', () => { last = null; });
function apply(a, b) {
  const [x, y] = b;
  if (ui.tool === 'inject') {                           // fuerza = arrastre del ratón
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const ci = Math.round(x) + i, cj = Math.round(y) + j;
      if (ci < 1 || ci > NX || cj < 1 || cj > NY) continue;
      const c = IX(ci, cj); if (solid[c]) continue;
      u[c] += (b[0] - a[0]) * 2; v[c] += (b[1] - a[1]) * 2; dens[c] = 1;
    }
  } else sim.paintCircle(x, y, 3, ui.tool === 'paint' ? 1 : 0);
}

// ---- Visualización ----
const fieldCv = document.createElement('canvas'); fieldCv.width = NX; fieldCv.height = NY;
const fctx = fieldCv.getContext('2d'), img = fctx.createImageData(NX, NY);
const maskCv = document.createElement('canvas'); maskCv.width = NX; maskCv.height = NY;
const mctx = maskCv.getContext('2d'), mimg = mctx.createImageData(NX, NY);
let maskVersion = -1;

function drawField(mode) {
  const d = img.data, lut = ui.palette.lut;
  for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
    const c = IX(i, j), o = ((j - 1) * NX + (i - 1)) * 4;
    let r = 0, gg = 0, b = 0;
    if (mode === 'dens') { const k = ((Math.min(1, dens[c] * ui.gain) * 255) | 0) * 3; r = lut[k]; gg = lut[k + 1]; b = lut[k + 2]; }
    else { // vorticidad ω = ∂v/∂x - ∂u/∂y: dos colores = dos sentidos de giro
      const w = ((v[c + 1] - v[c - 1]) - (u[c + g.W] - u[c - g.W])) * 0.5, amp = Math.min(1, Math.abs(w) * 1.2);
      const col = ui.palette.divRGB[w > 0 ? 0 : 1]; r = col[0] * amp; gg = col[1] * amp; b = col[2] * amp;
    }
    d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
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
      const uu = sample(g, u, x, y), vv = sample(g, v, x, y), sp = Math.hypot(uu, vv);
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
  if (maskVersion !== sim.solidVersion) {
    for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
      const o = ((j - 1) * NX + (i - 1)) * 4;
      mimg.data[o] = 28; mimg.data[o + 1] = 33; mimg.data[o + 2] = 42; mimg.data[o + 3] = solid[IX(i, j)] ? 255 : 0;
    }
    mctx.putImageData(mimg, 0, 0); maskVersion = sim.solidVersion;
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
  const D = 12;                                         // diámetro del cilindro inicial, en celdas
  const re = params.visc > 0 ? (params.inflow * D / params.visc).toExponential(1) : '∞ (ν=0)';
  statusEl.textContent = t('status', { d: D, re, udt: (params.inflow * params.dt).toFixed(2), umax: (maxSpeed(g, u, v) * params.dt).toFixed(2) });
}

// ---- Controles y bucle principal ----
document.querySelectorAll('input[data-p]').forEach(el => {
  const out = el.parentElement.querySelector('output'), key = el.dataset.p, target = key === 'gain' ? ui : params;
  const upd = () => { target[key] = +el.value; out.textContent = el.value; updateStatus(); };
  el.addEventListener('input', upd); upd();
});
document.querySelectorAll('input[name=view]').forEach(el => { el.onchange = () => { ui.view = el.value; }; });
document.querySelectorAll('input[name=tool]').forEach(el => { el.onchange = () => { ui.tool = el.value; }; });
const pauseBtn = document.getElementById('pause');
const refreshPauseText = () => { pauseBtn.textContent = t(ui.paused ? 'btn.resume' : 'btn.pause'); };
pauseBtn.onclick = () => { ui.paused = !ui.paused; refreshPauseText(); };
document.getElementById('reset').onclick = () => sim.reset();

function loop(now) {
  if (!ui.paused) sim.step();
  render();
  frames++; if (now - t0 >= 1000) { fps = frames; frames = 0; t0 = now; updateStatus(); }
  requestAnimationFrame(loop);
}

// ---- Paleta, brillo, panel plegable ----
const palSel = document.getElementById('palette');
function buildPaletteOptions() {                        // se reconstruye al cambiar de idioma
  palSel.innerHTML = '';
  PALETTES.forEach(pl => { const o = document.createElement('option'); o.value = pl.id; o.textContent = t('pal.' + pl.id); palSel.appendChild(o); });
  palSel.value = ui.palette.id;
}
palSel.onchange = () => { ui.palette = PALETTES.find(pl => pl.id === palSel.value) || PALETTES[0]; };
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
  return { app: 'navier-stokes-lab', grid: { nx: NX, ny: NY }, seed: SEED, params: { ...params, gain: ui.gain },
    view: ui.view, palette: ui.palette.id, glow: ui.glow,
    lang: getLang(), units: 'dimensionless: length in cells, time in simulation steps' };
}
document.getElementById('exp-png').onclick = () => { render(); cv.toBlob(b => download(`navier-stokes-lab-${stamp()}.png`, b)); };
document.getElementById('exp-json').onclick = () =>
  download(`navier-stokes-lab-config-${stamp()}.json`, new Blob([JSON.stringify(snapshotConfig(), null, 2)], { type: 'application/json' }));
document.getElementById('exp-csv').onclick = () => {
  const cfg = snapshotConfig(), rows = [
    t('csv.1'),
    t('csv.2', { cfg: JSON.stringify(cfg.params), nx: NX, ny: NY, seed: SEED }),
    t('csv.3'),
    t('csv.4'),
    'i,j,u,v,p,dens,solid'];
  for (let j = 1; j <= NY; j++) for (let i = 1; i <= NX; i++) {
    const c = IX(i, j);
    rows.push([i, j, u[c].toFixed(5), v[c].toFixed(5), p[c].toFixed(5), dens[c].toFixed(5), solid[c]].join(','));
  }
  download(`navier-stokes-lab-campo-${stamp()}.csv`, new Blob([rows.join('\n')], { type: 'text/csv' }));
};

// ---- Idioma (ES/EN/FR): selector, persistencia y retraducción de la página ----
const langSel = document.getElementById('lang');
function refreshLang() { applyDom(document); buildPaletteOptions(); refreshPauseText(); updateStatus(); }
onLangChange(refreshLang);
langSel.onchange = () => setLang(langSel.value);
setLang(detectLang());
langSel.value = getLang();

sim.reset(); requestAnimationFrame(loop);

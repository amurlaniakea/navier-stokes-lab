// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Mide la viscosidad numérica efectiva con el decaimiento de Taylor-Green (ν físico = 0).
// Uso:  node tools/numvisc.js            (tabla por defecto)
//       node tools/numvisc.js '{"U0":2,"dt":0.5,"steps":200}'
import { taylorGreenDecay } from '../js/analysis/taylor-green.js';

const cases = process.argv[2] ? [JSON.parse(process.argv[2])] : [0.3, 1, 3].flatMap((U0) => [0.1, 0.35, 1].map((dt) => ({ U0, dt })));
console.log('  U0     dt    ν_num (celdas²/tiempo)   E/E0');
for (const c of cases) {
  const r = taylorGreenDecay({ visc: 0, ...c });
  console.log(`  ${String(c.U0 ?? 1).padEnd(6)} ${String(c.dt ?? 0.35).padEnd(5)} ${r.nuNum.toFixed(4).padEnd(24)} ${r.energyRatio.toFixed(4)}`);
}

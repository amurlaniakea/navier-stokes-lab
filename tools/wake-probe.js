// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Uso:  node tools/wake-probe.js '{"steps":2500,"seed":12345,"params":{"dt":0.3333}}'
import { probeWake } from '../js/analysis/wake.js';

const cfg = process.argv[2] ? JSON.parse(process.argv[2]) : {};
console.log(JSON.stringify(cfg));
for (const r of probeWake(cfg)) console.log(`  x=cx+${r.offset}: sd(v)=${r.sd.toFixed(3)} cruces=${r.crossings}`);

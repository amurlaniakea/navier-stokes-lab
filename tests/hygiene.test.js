// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
// Pruebas de higiene del repo: licencia, cabeceras SPDX, firma, referencias y sintaxis JS.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function walk(dir) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const codeFiles = ['index.html', ...walk('js'), ...walk('css'), ...walk('tests'), ...walk('tools')]
  .filter((f) => /\.(js|mjs|css|html)$/.test(f));

test('cada archivo de código lleva cabecera SPDX con la atribución correcta', () => {
  for (const f of codeFiles) {
    const head = read(f).slice(0, 600);
    assert.ok(head.includes('SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>'), `${f}: falta SPDX-FileCopyrightText`);
    assert.ok(head.includes('SPDX-License-Identifier: AGPL-3.0-or-later'), `${f}: falta SPDX-License-Identifier`);
  }
});

test('LICENSE contiene el texto de la AGPL v3', () => {
  const lic = read('LICENSE');
  assert.match(lic, /GNU AFFERO GENERAL PUBLIC LICENSE/);
  assert.match(lic, /Version 3/);
});

test('CITATION.cff: autor con tilde y licencia correcta', () => {
  const c = read('CITATION.cff');
  assert.ok(c.includes('family-names: "Sordo Martínez"'));
  assert.ok(c.includes('license: AGPL-3.0-or-later'));
  assert.ok(!c.includes("{\\'i}"), 'apellido en UTF-8, no en escape BibTeX');
});

test('index.html referencia solo archivos locales que existen', () => {
  const html = read('index.html');
  const refs = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 2, 'debe enlazar CSS y JS');
  for (const r of refs) assert.ok(fs.existsSync(path.join(root, r)), `no existe ${r}`);
});

test('lema completo centrado en la primera línea y firma presentes', () => {
  const html = read('index.html');
  assert.ok(html.includes('<div class="lema-top">«Tecnósfera al servicio de la Biósfera.» — «La Paz Es El Camino.»</div>'));
  assert.ok(html.indexOf('lema-top') < html.indexOf('<header>'), 'el lema va antes de la cabecera');
  assert.ok(html.includes('class="mp">MagoPredator'));
  assert.ok(html.includes('class="sp">SPAIN'));
  assert.ok(html.includes('© 2026 Pedro Sordo Martínez'));
});

test('los scripts de js/ son sintácticamente válidos', () => {
  const files = walk('js').filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 0);
  for (const f of files) assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), f);
});

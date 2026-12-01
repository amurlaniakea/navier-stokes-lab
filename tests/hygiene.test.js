// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Pruebas de higiene del repo: licencia, cabeceras SPDX, firma, referencias y sintaxis JS.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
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

test('index.html referencia solo archivos locales que existen y carga app.js como módulo', () => {
  const html = read('index.html');
  const refs = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 2, 'debe enlazar CSS y JS');
  for (const r of refs) assert.ok(fs.existsSync(path.join(root, r)), `no existe ${r}`);
  assert.ok(html.includes('<script type="module" src="js/app.js"></script>'));
});

test('lema completo centrado en la primera línea y firma presentes', () => {
  const html = read('index.html');
  assert.ok(html.includes('<div class="lema-top">«Tecnósfera al servicio de la Biósfera.» — «La Paz Es El Camino.»</div>'));
  assert.ok(html.indexOf('lema-top') < html.indexOf('<header>'), 'el lema va antes de la cabecera');
  assert.ok(html.includes('class="mp">MagoPredator'));
  assert.ok(html.includes('class="sp">SPAIN'));
  assert.ok(html.includes('© 2026 Pedro Sordo Martínez'));
});

test('los archivos JS son sintácticamente válidos (node --check)', () => {
  const files = [...walk('js'), ...walk('tools'), ...walk('tests')].filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 0);
  for (const f of files) {
    assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }), f);
  }
});

test('el núcleo (js/core, js/analysis) no usa DOM ni Math.random', () => {
  for (const f of [...walk('js/core'), ...walk('js/analysis')]) {
    const src = read(f).replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/\b(document|window|Math\.random)\b/.test(src), `${f} usa DOM o Math.random`);
  }
});

test('DOI y versión coherentes entre CITATION.cff, README y package.json', () => {
  const cff = read('CITATION.cff'), readme = read('README.md'), pkg = JSON.parse(read('package.json'));
  const doi = cff.match(/^doi: (10\.5281\/zenodo\.\d+)$/m)?.[1];
  assert.ok(doi, 'CITATION.cff debe tener doi: 10.5281/zenodo.N');
  assert.ok(readme.includes(`https://doi.org/${doi}`), 'el README enlaza el mismo DOI');
  assert.ok(readme.includes(`zenodo.org/badge/DOI/${doi}.svg`), 'insignia con el mismo DOI');
  assert.ok(readme.includes(`doi       = {${doi}}`), 'BibTeX con el mismo DOI');
  assert.equal(cff.match(/^version: (.+)$/m)?.[1], pkg.version, 'versión de CITATION.cff = package.json');
  assert.ok(readme.includes('author    = {Sordo Martínez, Pedro}'), 'apellido en UTF-8 en el BibTeX');
});

test('README: toda ruta citada existe y la estructura aparece en cada idioma', () => {
  const readme = read('README.md');
  const paths = [...readme.matchAll(/`((?:js|tools|tests|css|docs)\/[\w./-]*)`/g)].map((m) => m[1]);
  assert.ok(paths.length >= 15, `pocas rutas citadas (${paths.length})`);
  for (const p of paths) assert.ok(fs.existsSync(path.join(root, p)), `el README cita ${p} y no existe`);
  const sections = {
    es: readme.split('## Español')[1]?.split('## English')[0] ?? '',
    en: readme.split('## English')[1]?.split('## Français')[0] ?? '',
    fr: readme.split('## Français')[1]?.split('## Cómo citar')[0] ?? '',
  };
  for (const [lang, sec] of Object.entries(sections)) {
    assert.ok(sec.length > 200, `sección ${lang} no encontrada`);
    for (const d of ['js/core/', 'js/analysis/', 'js/viz/', 'js/i18n/', 'tools/', 'tests/']) {
      assert.ok(sec.includes('`' + d + '`'), `${lang}: falta la ruta ${d} en la estructura`);
    }
  }
});

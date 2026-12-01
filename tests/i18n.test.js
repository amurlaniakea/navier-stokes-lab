// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Internacionalización: mismas claves y marcadores en ES/EN/FR, HTML estático = español, claves usadas existen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import es from '../js/i18n/es.js';
import en from '../js/i18n/en.js';
import fr from '../js/i18n/fr.js';
import { t, setLang, getLang, applyDom, detectLang, LANGS } from '../js/i18n/index.js';
import { PALETTES } from '../js/viz/palettes.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const holders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('los tres idiomas tienen exactamente las mismas claves y ninguna vacía', () => {
  const keys = Object.keys(es).sort();
  assert.deepEqual(Object.keys(en).sort(), keys, 'EN != ES');
  assert.deepEqual(Object.keys(fr).sort(), keys, 'FR != ES');
  for (const [name, d] of Object.entries({ es, en, fr })) {
    for (const k of keys) assert.ok(typeof d[k] === 'string' && d[k].trim().length > 0, `${name}.${k} vacía`);
  }
});

test('los marcadores {x} coinciden entre idiomas y el HTML de las notas tiene las mismas etiquetas', () => {
  const tags = (s) => [...s.matchAll(/<\/?(\w+)/g)].map((m) => m[1]).join(',');
  for (const k of Object.keys(es)) {
    assert.deepEqual(holders(en[k]), holders(es[k]), `EN ${k}`);
    assert.deepEqual(holders(fr[k]), holders(es[k]), `FR ${k}`);
    assert.equal(tags(en[k]), tags(es[k]), `etiquetas EN ${k}`);
    assert.equal(tags(fr[k]), tags(es[k]), `etiquetas FR ${k}`);
  }
});

test('el HTML estático (sin JS) coincide con el diccionario español', () => {
  const html = read('index.html');
  let n = 0;
  for (const m of html.matchAll(/<(\w+)[^>]*\sdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) { assert.equal(m[3], es[m[2]], m[2]); n++; }
  for (const m of html.matchAll(/<(\w+)[^>]*\sdata-i18n-html="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) { assert.equal(m[3], es[m[2]], m[2]); n++; }
  for (const m of html.matchAll(/data-i18n-title="([^"]+)"[^>]*\stitle="([^"]*)"/g)) { assert.equal(m[2], es[m[1]], m[1]); n++; }
  for (const m of html.matchAll(/data-i18n-aria="([^"]+)"[^>]*\saria-label="([^"]*)"/g)) { assert.equal(m[2], es[m[1]], m[1]); n++; }
  assert.ok(n >= 45, `pocas marcas i18n (${n})`);
  assert.match(html, /<title>Túnel de viento 2D/);
});

test('toda clave usada en el HTML y en app.js existe; hay clave para cada paleta', () => {
  const html = read('index.html'), app = read('js/app.js');
  for (const m of html.matchAll(/data-i18n(?:-html|-title|-aria)?="([^"]+)"/g)) assert.ok(m[1] in es, `HTML: ${m[1]}`);
  for (const m of app.matchAll(/'([a-z0-9]+(?:\.[a-z0-9]+)+)'/g)) assert.ok(m[1] in es, `app.js: ${m[1]}`);
  for (const p of PALETTES) assert.ok(`pal.${p.id}` in es, `paleta ${p.id}`);
  assert.ok(html.includes('id="lang"') && ['es', 'en', 'fr'].every((l) => html.includes(`<option value="${l}">`)));
});

test('t(): traduce, sustituye marcadores y cae al español o a la clave si falta', () => {
  setLang('en');
  assert.equal(getLang(), 'en');
  assert.equal(t('btn.pause'), 'pause');
  assert.equal(t('csv.2', { cfg: 'X', nx: 1, ny: 2, seed: 3 }), '# config: X · grid 1x2 · seed 3');
  assert.equal(t('no.existe'), 'no.existe');
  setLang('fr'); assert.equal(t('btn.pause'), 'pause'); assert.equal(t('btn.resume'), 'reprendre');
  setLang('xx'); assert.equal(getLang(), 'es', 'idioma desconocido => español');
  assert.deepEqual(LANGS, ['es', 'en', 'fr']);
});

test('applyDom: retraduce textos, HTML, title y aria-label', () => {
  const mk = (attr, key) => { const el = { dataset: { [attr]: key }, attrs: {}, textContent: '', innerHTML: '', setAttribute(k, v) { this.attrs[k] = v; } }; return el; };
  const a = mk('i18n', 'sec.phys'), b = mk('i18nHtml', 'n4.s'), c = mk('i18nTitle', 'panel.btn.title'), d = mk('i18nAria', 'lang.aria');
  const root = { querySelectorAll: (sel) => ({ '[data-i18n]': [a], '[data-i18n-html]': [b], '[data-i18n-title]': [c], '[data-i18n-aria]': [d] }[sel] || []) };
  setLang('en'); applyDom(root);
  assert.equal(a.textContent, 'Physics');
  assert.equal(b.innerHTML, en['n4.s']);
  assert.equal(c.attrs.title, 'Show/hide panel (P key)');
  assert.equal(d.attrs['aria-label'], 'Language');
  setLang('fr'); applyDom(root);
  assert.equal(a.textContent, 'Physique');
});

test('detectLang: usa el idioma del navegador si es ES/EN/FR y español en otro caso', () => {
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const set = (language) => Object.defineProperty(globalThis, 'navigator', { value: { language }, configurable: true });
  try {
    set('fr-CA'); assert.equal(detectLang(), 'fr');
    set('en-GB'); assert.equal(detectLang(), 'en');
    set('de-DE'); assert.equal(detectLang(), 'es');
  } finally { if (nav) Object.defineProperty(globalThis, 'navigator', nav); }
});

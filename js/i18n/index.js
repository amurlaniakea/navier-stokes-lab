// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
// Internacionalización mínima (ES/EN/FR) sin dependencias. Importable desde Node (no toca el DOM al importarse).
// Marcas en el HTML:  data-i18n="clave" (texto) · data-i18n-html="clave" (HTML de confianza)
//                      data-i18n-title="clave" · data-i18n-aria="clave"
import es from './es.js';
import en from './en.js';
import fr from './fr.js';

export const LANGS = ['es', 'en', 'fr'];
const DICTS = { es, en, fr };
const KEY = 'navier-stokes-lab.lang';
let lang = 'es';
const listeners = [];

export const getLang = () => lang;
export const onLangChange = (fn) => { listeners.push(fn); };

export function setLang(next) {
  lang = DICTS[next] ? next : 'es';
  try { globalThis.localStorage?.setItem(KEY, lang); } catch { /* almacenamiento no disponible */ }
  listeners.forEach((fn) => fn(lang));
}

// Prioridad: ?lang=xx en la URL > elección guardada > idioma del navegador > español.
export function detectLang() {
  try { const q = new URLSearchParams(globalThis.location?.search || '').get('lang'); if (DICTS[q]) return q; } catch { /* sin URL */ }
  try { const s = globalThis.localStorage?.getItem(KEY); if (DICTS[s]) return s; } catch { /* sin almacenamiento */ }
  const n = String(globalThis.navigator?.language || 'es').slice(0, 2).toLowerCase();
  return DICTS[n] ? n : 'es';
}

export function t(key, vars) {
  const s = DICTS[lang][key] ?? DICTS.es[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : '{' + k + '}')) : s;
}

export function applyDom(root) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => el.setAttribute('title', t(el.dataset.i18nTitle)));
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  if (typeof document !== 'undefined' && document.documentElement) { document.documentElement.lang = lang; document.title = t('title'); }
}

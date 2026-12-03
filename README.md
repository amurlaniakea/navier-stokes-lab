# navier-stokes-lab

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24697037.svg)](https://doi.org/10.5281/zenodo.24697037)

**Demo:** https://amurlaniakea.github.io/navier-stokes-lab/ · **Licencia:** AGPL-3.0-or-later

> «Tecnósfera al servicio de la Biósfera.» — «La Paz Es El Camino.»

![Captura de pantalla de la interfaz: fondo oscuro con el campo de flujo en cian neón y ámbar — túnel de viento 2D · Navier-Stokes (0-deps)](assets/wind-tunnel-screenshot.png)

## Español

Laboratorio didáctico e interactivo de **mecánica de fluidos 2D**: un túnel de viento digital que resuelve en tiempo real las ecuaciones de Navier-Stokes incompresibles con el método semi-lagrangiano estable de Jos Stam. Cero dependencias: HTML, CSS y JavaScript planos con Canvas 2D.

- Bucle comentado: `addInflow → diffuse → advect → project`.
- Vistas: densidad, vorticidad, vectores y líneas de corriente con brillo neón.
- Ratón: inyectar fuerza y humo, pintar o borrar obstáculos.
- Panel plegable a la izquierda, paletas de color (incluida una apta para daltonismo), notas didácticas con ecuaciones y exportación a PNG, CSV y JSON.
- Interfaz en español, inglés y francés con selector de idioma (también por URL: `?lang=en`, `?lang=fr`).

**Ejecutar en local**

```bash
python3 -m http.server 8000   # y abre http://localhost:8000
node --test tests/*.test.js   # pruebas
node tools/wake-probe.js      # sonda de estela (herramienta de validación)
node tools/numvisc.js         # viscosidad numérica efectiva (decaimiento de Taylor-Green)
```

El código usa módulos ES: hace falta servirlo por HTTP (no vale abrir `index.html` con doble clic). El núcleo físico (`js/core/`) no usa DOM y se prueba en Node.

**Limitaciones (honestidad científica):** es un modelo 2D en rejilla gruesa; la advección semi-lagrangiana introduce viscosidad numérica, por lo que el número de Reynolds efectivo es menor que el nominal; la difusión y el no-deslizamiento se comprueban en los tests contra soluciones analíticas (Taylor–Green, Couette), pero el caso del cilindro aún no está validado contra benchmarks.

**Estructura**

- `js/core/` — solver de Stam, contornos, presión, geometría, RNG con semilla y diagnósticos; sin DOM.
- `js/analysis/` — validación: decaimiento de Taylor–Green, Couette transitorio y sonda de estela.
- `js/viz/` — paletas de color · `js/i18n/` — diccionarios ES/EN/FR · `js/app.js` — interfaz y dibujo (navegador).
- `tools/` — `tools/wake-probe.js` y `tools/numvisc.js` · `tests/` — pruebas con `node --test`.

**Validación (medida el 30-11-2026; los tests fijan estos rangos)**

- Taylor–Green con viscosidad física alta: la viscosidad efectiva medida difiere un −0,27 % de la teórica.
- Couette transitorio: error ≤ 0,2 % de la velocidad de la placa frente a la solución analítica.
- Viscosidad numérica efectiva (celdas²/tiempo, Δt = 0,35, caja de 64×64): ≈ 0,07 con U = 0,3, ≈ 0,2 con U = 1 y ≈ 0,5 con U = 3, frente a un máximo de 0,01 en el slider de viscosidad.
- Cavidad con tapa: solo comprobación cualitativa (hay recirculación); sin comparar todavía con el benchmark de Ghia.
- El núcleo ya admite contornos periódico, Couette y cavidad; aún no se pueden elegir desde la interfaz.

**Estado:** la versión v0.1.1 está publicada con DOI; la rama principal incluye cambios posteriores (selector de idioma, contornos y validación) que irán en la próxima release.

## English

Interactive, educational **2D fluid mechanics** lab: a digital wind tunnel that solves the incompressible Navier-Stokes equations in real time with Jos Stam's stable semi-Lagrangian method. Zero dependencies: plain HTML, CSS and JavaScript on Canvas 2D.

- Commented loop: `addInflow → diffuse → advect → project`.
- Views: density, vorticity, vectors and neon-glow streamlines.
- Mouse: inject force and smoke, paint or erase obstacles.
- Collapsible left panel, colour palettes (including a colour-blind friendly one), didactic notes with equations, and export to PNG, CSV and JSON.
- Interface in Spanish, English and French with a language selector (also via URL: `?lang=en`, `?lang=fr`).

**Run locally:** `python3 -m http.server 8000` then open `http://localhost:8000`; tests with `node --test tests/*.test.js`; tools: `node tools/wake-probe.js`, `node tools/numvisc.js`. The code uses ES modules, so it must be served over HTTP (double-clicking `index.html` will not work); the physics core (`js/core/`) has no DOM and is tested in Node.

**Limitations (scientific honesty):** 2D model on a coarse grid; semi-Lagrangian advection adds numerical viscosity, so the effective Reynolds number is lower than the nominal one; diffusion and no-slip walls are tested against analytical solutions (Taylor–Green, Couette), but the cylinder case is not yet validated against benchmarks.

**Structure**

- `js/core/` — Stam solver, boundaries, pressure, geometry, seeded RNG and diagnostics; no DOM.
- `js/analysis/` — validation: Taylor–Green decay, transient Couette flow and wake probe.
- `js/viz/` — colour palettes · `js/i18n/` — ES/EN/FR dictionaries · `js/app.js` — interface and drawing (browser).
- `tools/` — `tools/wake-probe.js` and `tools/numvisc.js` · `tests/` — tests run with `node --test`.

**Validation (measured on 2026-11-30; the tests pin these ranges)**

- Taylor–Green with high physical viscosity: the measured effective viscosity differs by −0.27 % from the theoretical one.
- Transient Couette flow: error ≤ 0.2 % of the plate speed against the analytical solution.
- Effective numerical viscosity (cells²/time, Δt = 0.35, 64×64 box): ≈ 0.07 at U = 0.3, ≈ 0.2 at U = 1 and ≈ 0.5 at U = 3, against a maximum of 0.01 on the viscosity slider.
- Lid-driven cavity: qualitative check only (recirculation appears); not yet compared with the Ghia benchmark.
- The core already supports periodic, Couette and cavity boundaries; they cannot be selected from the interface yet.

**Status:** version v0.1.1 is published with a DOI; the main branch includes later changes (language selector, boundaries and validation) that will go into the next release.

## Français

Laboratoire pédagogique et interactif de **mécanique des fluides 2D** : une soufflerie numérique qui résout en temps réel les équations de Navier-Stokes incompressibles avec la méthode semi-lagrangienne stable de Jos Stam. Zéro dépendance : HTML, CSS et JavaScript purs sur Canvas 2D.

- Boucle commentée : `addInflow → diffuse → advect → project`.
- Vues : densité, vorticité, vecteurs et lignes de courant avec lueur néon.
- Souris : injecter force et fumée, peindre ou effacer des obstacles.
- Panneau repliable à gauche, palettes de couleurs (dont une adaptée au daltonisme), notes pédagogiques avec équations et export PNG, CSV et JSON.
- Interface en espagnol, anglais et français avec sélecteur de langue (aussi par URL : `?lang=en`, `?lang=fr`).

**Exécuter en local :** `python3 -m http.server 8000` puis ouvrir `http://localhost:8000` ; tests : `node --test tests/*.test.js` ; outils : `node tools/wake-probe.js`, `node tools/numvisc.js`. Le code utilise des modules ES : il faut le servir en HTTP (un double-clic sur `index.html` ne marche pas) ; le noyau physique (`js/core/`) n'utilise pas le DOM et est testé sous Node.

**Limites (honnêteté scientifique) :** modèle 2D sur grille grossière ; l'advection semi-lagrangienne ajoute de la viscosité numérique, donc le Reynolds effectif est inférieur au Reynolds nominal ; la diffusion et le non-glissement sont testés contre des solutions analytiques (Taylor–Green, Couette), mais le cas du cylindre n'est pas encore validé contre des benchmarks.

**Structure**

- `js/core/` — solveur de Stam, conditions aux limites, pression, géométrie, RNG à graine et diagnostics ; sans DOM.
- `js/analysis/` — validation : décroissance de Taylor–Green, Couette transitoire et sonde de sillage.
- `js/viz/` — palettes de couleurs · `js/i18n/` — dictionnaires ES/EN/FR · `js/app.js` — interface et dessin (navigateur).
- `tools/` — `tools/wake-probe.js` et `tools/numvisc.js` · `tests/` — tests lancés avec `node --test`.

**Validation (mesurée le 30-11-2026 ; les tests fixent ces plages)**

- Taylor–Green avec forte viscosité physique : la viscosité effective mesurée diffère de −0,27 % de la valeur théorique.
- Couette transitoire : erreur ≤ 0,2 % de la vitesse de la plaque par rapport à la solution analytique.
- Viscosité numérique effective (cellules²/temps, Δt = 0,35, boîte de 64×64) : ≈ 0,07 pour U = 0,3, ≈ 0,2 pour U = 1 et ≈ 0,5 pour U = 3, contre un maximum de 0,01 pour le curseur de viscosité.
- Cavité entraînée : vérification qualitative seulement (une recirculation apparaît) ; pas encore comparée au benchmark de Ghia.
- Le noyau gère déjà les conditions périodique, Couette et cavité ; elles ne sont pas encore sélectionnables dans l'interface.

**État :** la version v0.1.1 est publiée avec un DOI ; la branche principale inclut des changements ultérieurs (sélecteur de langue, conditions aux limites et validation) qui iront dans la prochaine release.

## Cómo citar / How to cite / Citer

- **ES:** consulta `CITATION.cff` (GitHub muestra el botón «Cite this repository»). DOI de la versión v0.1.1: [10.5281/zenodo.24697037](https://doi.org/10.5281/zenodo.24697037).
- **EN:** see `CITATION.cff` (GitHub shows a "Cite this repository" button). DOI of version v0.1.1: [10.5281/zenodo.24697037](https://doi.org/10.5281/zenodo.24697037).
- **FR :** voir `CITATION.cff` (GitHub affiche un bouton « Cite this repository »). DOI de la version v0.1.1 : [10.5281/zenodo.24697037](https://doi.org/10.5281/zenodo.24697037).

```bibtex
@software{sordo_martinez_navier_stokes_lab_2026,
  author    = {Sordo Martínez, Pedro},
  title     = {navier-stokes-lab},
  year      = {2026},
  version   = {v0.1.1},
  publisher = {Zenodo},
  doi       = {10.5281/zenodo.24697037},
  url       = {https://doi.org/10.5281/zenodo.24697037},
  license   = {AGPL-3.0-or-later}
}
```

## 📧 Contacto

- **Autor**: Pedro Sordo Martínez
- **e-mail**: amurlaniakea@gmail.com
- **Hugging Face**: [MagoPredator](https://huggingface.co/MagoPredator)

## Licencia

AGPL-3.0-or-later. Texto completo en `LICENSE`.

© 2026 Pedro Sordo Martínez

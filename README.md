# navier-stokes-lab

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24697037.svg)](https://doi.org/10.5281/zenodo.24697037)

**Demo:** https://amurlaniakea.github.io/navier-stokes-lab/ · **Licencia:** AGPL-3.0-or-later

> «Tecnósfera al servicio de la Biósfera.» — «La Paz Es El Camino.»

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

**Limitaciones (v0.1, honestidad científica):** es un modelo 2D en rejilla gruesa; la advección semi-lagrangiana introduce viscosidad numérica, por lo que el número de Reynolds efectivo es menor que el nominal; la difusión y el no-deslizamiento se comprueban en los tests contra soluciones analíticas (Taylor–Green, Couette), pero el caso del cilindro aún no está validado contra benchmarks.

## English

Interactive, educational **2D fluid mechanics** lab: a digital wind tunnel that solves the incompressible Navier-Stokes equations in real time with Jos Stam's stable semi-Lagrangian method. Zero dependencies: plain HTML, CSS and JavaScript on Canvas 2D.

- Commented loop: `addInflow → diffuse → advect → project`.
- Views: density, vorticity, vectors and neon-glow streamlines.
- Mouse: inject force and smoke, paint or erase obstacles.
- Collapsible left panel, colour palettes (including a colour-blind friendly one), didactic notes with equations, and export to PNG, CSV and JSON.
- Interface in Spanish, English and French with a language selector (also via URL: `?lang=en`, `?lang=fr`).

**Run locally:** `python3 -m http.server 8000` then open `http://localhost:8000`; tests with `node --test tests/*.test.js`. The code uses ES modules, so it must be served over HTTP (double-clicking `index.html` will not work); the physics core (`js/core/`) has no DOM and is tested in Node.

**Limitations (v0.1):** 2D model on a coarse grid; semi-Lagrangian advection adds numerical viscosity, so the effective Reynolds number is lower than the nominal one; diffusion and no-slip walls are tested against analytical solutions (Taylor–Green, Couette), but the cylinder case is not yet validated against benchmarks.

## Français

Laboratoire pédagogique et interactif de **mécanique des fluides 2D** : une soufflerie numérique qui résout en temps réel les équations de Navier-Stokes incompressibles avec la méthode semi-lagrangienne stable de Jos Stam. Zéro dépendance : HTML, CSS et JavaScript purs sur Canvas 2D.

- Boucle commentée : `addInflow → diffuse → advect → project`.
- Vues : densité, vorticité, vecteurs et lignes de courant avec lueur néon.
- Souris : injecter force et fumée, peindre ou effacer des obstacles.
- Panneau repliable à gauche, palettes de couleurs (dont une adaptée au daltonisme), notes pédagogiques avec équations et export PNG, CSV et JSON.
- Interface en espagnol, anglais et français avec sélecteur de langue (aussi par URL : `?lang=en`, `?lang=fr`).

**Exécuter en local :** `python3 -m http.server 8000` puis ouvrir `http://localhost:8000` ; tests : `node --test tests/*.test.js`. Le code utilise des modules ES : il faut le servir en HTTP (un double-clic sur `index.html` ne marche pas) ; le noyau physique (`js/core/`) n'utilise pas le DOM et est testé sous Node.

**Limites (v0.1) :** modèle 2D sur grille grossière ; l'advection semi-lagrangienne ajoute de la viscosité numérique, donc le Reynolds effectif est inférieur au Reynolds nominal ; la diffusion et le non-glissement sont testés contre des solutions analytiques (Taylor–Green, Couette), mais le cas du cylindre n'est pas encore validé contre des benchmarks.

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

## Licencia

AGPL-3.0-or-later. Texto completo en `LICENSE`.

© 2026 Pedro Sordo Martínez

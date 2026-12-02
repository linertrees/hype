# Moodboard de la landing

Referencias para la landing de aquihype.com: una página con scroll que termina en el form **Pase Hype** como pie.
Aquí solo van enlaces y notas. Las capturas de sitios de terceros se guardan en la carpeta del proyecto
(`PROYECTO_HYPE/WEB_LANDING/06_Wireframes/moodboard`), nunca en el repo, porque es público.

Estado: en construcción. Falta analizar los videos de Gustavo y llenar las referencias visuales.

## Punto de partida

El form ya está aprobado (prototipo v37). Propuesta: **la landing adopta el sistema del form**, no al revés.
Así el scroll llega al pie sin un salto de estilo.

Lo que la landing hereda del form:
- Fondos que alternan noche (`--hype-night`) y blanco. Nunca fondo rosa.
- Títulos discretos, tamaño app (pasos del form ~22px). En la landing el título de portada puede crecer, el resto no.
- Barras de 8px y solo en `--hype-pink`.
- Íconos de línea en rosa.
- La retícula de ciudad aérea con puntos rosa: puede ser el hilo visual de toda la página y "aterrizar" en el form.
- Respeto a `prefers-reduced-motion`.

## Fuentes para buscar referencias

| Fuente | Para qué |
|---|---|
| [Awwwards, apps móviles](https://www.awwwards.com/websites/mobile-app/) | Landings de apps premiadas, se puede filtrar por color |
| [Awwwards, tono rosa](https://www.awwwards.com/websites/%23e8a87c/) | Búsqueda por color, cambiar el hex por `FF8DCB` |
| [Godly](https://godly.website) | Sitios curados con video de cada uno: sirve para ver el movimiento, no solo la captura |
| [Lapa Ninja, apps](https://www.lapa.ninja/category/app) | Volumen: muchas landings de apps para comparar estructura |
| [Land-book](https://land-book.com) | Estructura de secciones y jerarquía |
| [Mobbin](https://mobbin.com) | Pantallas reales de apps (lado producto, no web) |
| [Codrops, demos de scroll](https://tympanus.net/codrops/demos/?tag=scroll) | Demos con código abierto que puedo adaptar |

## Técnica (Astro + React, sin librerías pagas)

Criterio: primero CSS nativo; JavaScript solo donde CSS no alcanza. GSAP solo si Gustavo lo aprueba.

**Animaciones ligadas al scroll con CSS puro** (`animation-timeline: scroll()` y `view()`)
- [Chrome for Developers, guía](https://developer.chrome.com/docs/css-ui/scroll-driven-animations)
- [WebKit, guía con solo CSS](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/): Safari ya lo trae
- [MDN, timelines](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations/Timelines)
- [Josh W. Comeau, explicación interactiva](https://joshwcomeau.com/animation/scroll-driven-animations)
- [Codrops, scroll() y view() en la práctica](https://tympanus.net/codrops/2024/01/17/a-practical-introduction-to-scroll-driven-animations-with-css-scroll-and-view)
- [Smashing Magazine, introducción](https://smashingmagazine.com/2024/12/introduction-css-scroll-driven-animations/)
- [Soporte en navegadores (caniuse)](https://caniuse.com/wf-scroll-driven-animations): verificar antes de construir
- [Polyfill scroll-timeline](https://app.unpkg.com/scroll-timeline-polyfill@1.1.0/files/README.md): solo si hace falta para navegadores viejos

**Transiciones entre vistas**
- [Astro View Transitions (Chrome for Developers)](https://developer.chrome.com/blog/astro-view-transitions)
- [Codrops, Interlude: transiciones de página en Astro](https://tympanus.net/codrops/2026/10/07/interlude-astro-page-transitions/)
- [Viget, cómo diseñaron una demo de view transitions](https://viget.com/articles/how-we-designed-and-built-a-view-transition-demo)

**Repos de ejemplo**
- [blackspike, landing en Astro](https://github.com/blackspike/blackspike-astro-landing-page): estructura de secciones en Astro
- [Codrops en GitHub](https://github.com/orgs/codrops/repositories): código de cada demo

## Referencias visuales

Pendiente. Cada referencia se anota así:

```
### Nombre del sitio
Enlace:
Qué tomamos: (una cosa concreta: el scroll, la tipografía, una transición, el ritmo)
Qué evitamos:
```

## Videos de Gustavo

Pendiente de recibirlos.

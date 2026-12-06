# Hype · Landing de pre-registro

Landing de **aquihype.com**: primer vistazo de la app Hype para Caracas y lista de espera
para personas naturales y Hosts (locales y empresas). Mide el pulso de la gente antes del lanzamiento en 2027.

## Stack

- **Astro 7** para la página, con **islas de React 19** para lo interactivo (formulario, Pulso, mapa).
- **API de registro** (`/api/registro`) en el servidor Node de Astro, que guarda en **MySQL** de Hostinger.
- **Dos destinos desde el mismo código:**
  - **Producción:** Hostinger, como "Node.js web app" conectada a este repo. Cada push a `main` se publica solo.
  - **Maqueta:** GitHub Pages en https://linertrees.github.io/hype/. El formulario no guarda datos ahí.

## Estructura

```
src/pages/index.astro         página principal
src/components/               islas interactivas (React)
src/layouts/Base.astro        <head>, fuentes y estilos globales
src/styles/tokens.css         colores y tipografías de marca
src/server/registro.ts        API de registro (solo en Hostinger)
public/brand/                 logos e isotipos en SVG
db/schema.sql                 tabla `preregistro` para MySQL (la web la crea sola)
docs/DEPLOY.md                guía paso a paso para publicar
docs/CONTEXTO.md              producto, decisiones y pendientes
docs/SEGURIDAD.md             seguridad, datos personales y buscadores
```

## Trabajar en local (opcional)

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # build de producción (Hostinger)
npm run build:pages  # build de la maqueta (GitHub Pages)
```

Las credenciales de la base de datos van en variables de entorno (ver `.env.example`).
**Nunca se suben al repo**: es público.

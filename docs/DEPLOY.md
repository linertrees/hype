# Cómo publicar la landing de Hype

Hay dos lugares donde vive la web. Los dos se alimentan de este repositorio.

| Qué | Dónde | Para qué | ¿Guarda registros? |
|---|---|---|---|
| Maqueta | https://linertrees.github.io/hype/ | Revisar diseño desde el teléfono | No |
| Producción | https://aquihype.com | La landing real | Sí, en MySQL |

---

## A. Maqueta en GitHub Pages (una sola vez)

1. En GitHub abre **linertrees/hype → Settings → Pages**.
2. En **Build and deployment → Source** elige **GitHub Actions**.
3. Listo. Cada cambio que entre a `main` publica la maqueta en unos 2 minutos.
   Puedes ver el progreso en la pestaña **Actions**.

---

## B. Base de datos MySQL en Hostinger (una sola vez)

1. Entra a **hPanel → Websites → aquihype.com → Dashboard**.
2. En el menú lateral: **Databases → Management**.
3. En **Create a new MySQL database and database user** escribe:
   - Nombre de la base: `hype_landing` (Hostinger le pone un prefijo, ej. `u123456789_hype_landing`).
   - Usuario: `hype_web`.
   - Contraseña: genera una fuerte y guárdala en tu gestor de contraseñas.
4. Clic en **Create**. Anota el nombre completo de la base, el usuario y el **host**
   (aparece en la misma pantalla; suele ser `localhost` o algo como `srv123.hstgr.io`).
5. No hace falta crear tablas: la web crea la tabla `preregistro` sola con el primer registro.
   (Si prefieres hacerlo a mano: phpMyAdmin → pestaña **SQL** → pega [`db/schema.sql`](../db/schema.sql) → **Go**.)

---

## C. Landing en aquihype.com (una sola vez)

> Hostinger crea las apps de Node.js como un sitio nuevo. Si aquihype.com ya tiene un sitio
> (por ejemplo, la página por defecto o WordPress), hay que liberar el dominio primero.
> Si no tiene nada importante: **Websites → aquihype.com → ⋯ → Delete website**.
> Ojo: no toques la zona DNS ni los registros MX si ya usas correo con ese dominio.

1. **hPanel → Create site → Web App** (*Deploy your app from GitHub*).
   En otros paneles aparece como **Websites → Add Website → Node.js web app**.
2. **Connect a domain:** elige **aquihype.com** (marcado como *Owned*) → **Next**.
3. **Import your Git repository → Connect with GitHub**.
   GitHub te pedirá instalar la app de Hostinger: dale acceso solo a `linertrees/hype` → **Install & Authorize**.
4. Elige el repositorio **linertrees/hype**, rama **main** → **Next**.
5. **Build and output settings** (revisa que quede así):
   | Campo | Valor |
   |---|---|
   | Application type | Astro |
   | Node version | 22 |
   | Root directory | `/` |
   | Package manager | npm |
   | Build script | `build` |
   | Output directory | `dist` |
   | Entry file | `server/entry.mjs` (relativo a `dist`, **sin** `dist/` delante) |

   > Si el Entry file queda vacío, Hostinger publica el sitio como estático, no arranca el servidor
   > y aquihype.com responde **403 Forbidden**.
6. **Environment Variables → Add**, una por una, con los datos del paso B:
   | Nombre | Valor |
   |---|---|
   | `DB_HOST` | `127.0.0.1` (no `localhost`: en Node 17+ resuelve a ::1 y Hostinger lo rechaza) |
   | `DB_PORT` | `3306` |
   | `DB_USER` | usuario completo (con prefijo) |
   | `DB_PASSWORD` | la contraseña |
   | `DB_NAME` | nombre completo de la base (con prefijo) |
   | `HOST` | `0.0.0.0` |
7. **Review and deploy → Deploy**. Espera a ver **Deployment completed!**
   Si falla, abre **Build logs**, copia el error y pásamelo.
8. Abre https://aquihype.com, regístrate con tu correo y revisa en phpMyAdmin que aparezca la fila en `preregistro`.

Desde ese momento, **cada push a `main` se publica solo** en aquihype.com.

---

## D. Ver los registros

- Rápido: **phpMyAdmin → preregistro → Browse**.
- Exportar a Excel: **phpMyAdmin → preregistro → Export → CSV**.

## Si algo sale mal

| Síntoma | Causa probable |
|---|---|
| No aparece la opción *Web App* | El plan no la incluye: escríbele al soporte de Hostinger y pregunta por "Node.js web apps" en tu plan. |
| El formulario dice "No pudimos guardar tu registro" | Variables `DB_*` mal escritas o el usuario no tiene permisos sobre la base (paso B). |
| 403 Forbidden o la página no carga tras el deploy | *Output directory* `dist` y *Entry file* `server/entry.mjs`; luego **Redeploy**. |

## Qué guarda cada registro

Columnas fijas: `rol` (explorador u host), `nombre`, `canal` y `contacto`, `usuario` (el @ que pide el Explorador, sin garantía, o el Instagram del negocio),
`pais` y `ciudad` (Explorador), `negocio`, `tipo_host`, `lat` y `lng` (Host), `fuente` (utm_source o ref del enlace) y `creado_en`.
El resto de respuestas (intereses con su porcentaje, cuándo sale, con quién, rol en el negocio, aforo, entradas, qué mostraría, ambiente) va en `respuestas` como JSON.

## Video del cierre

Los loops están en `public/cierre/` (`cierre-16x9.mp4` para pantallas horizontales y `cierre-9x16.mp4` para el teléfono, con su póster `.jpg`).
Para cambiarlos basta con reemplazar esos archivos con el mismo nombre. El video se carga solo cuando la persona llega cerca del cierre.

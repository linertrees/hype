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
5. Junto a la base, clic en **Enter phpMyAdmin**.
6. En phpMyAdmin: pestaña **SQL**, pega el contenido de [`db/schema.sql`](../db/schema.sql) y clic en **Go**.
   Debe aparecer la tabla `registros`.

---

## C. Landing en aquihype.com (una sola vez)

> Hostinger crea las apps de Node.js como un sitio nuevo. Si aquihype.com ya tiene un sitio
> (por ejemplo, la página por defecto o WordPress), hay que liberar el dominio primero.
> Si no tiene nada importante: **Websites → aquihype.com → ⋯ → Delete website**.
> Ojo: no toques la zona DNS ni los registros MX si ya usas correo con ese dominio.

1. **hPanel → Websites → Add Website → Node.js web app**
   (en algunos paneles: **Create site → Web App**).
2. **Connect a domain:** elige **aquihype.com** (marcado como *Owned*) → **Next**.
3. **Import your Git repository → Connect with GitHub**.
   GitHub te pedirá instalar la app de Hostinger: dale acceso solo a `linertrees/hype` → **Install & Authorize**.
4. Elige el repositorio **linertrees/hype**, rama **main** → **Next**.
5. **Build and output settings** (revisa que quede así):
   | Campo | Valor |
   |---|---|
   | Framework preset | Astro (si no aparece: *Other*) |
   | Node version | 22 |
   | Root directory | `/` |
   | Package manager | npm |
   | Build command | `npm run build` |
   | Entry file | `dist/server/entry.mjs` |
6. **Environment Variables → Add**, una por una, con los datos del paso B:
   | Nombre | Valor |
   |---|---|
   | `DB_HOST` | host de la base |
   | `DB_PORT` | `3306` |
   | `DB_USER` | usuario completo (con prefijo) |
   | `DB_PASSWORD` | la contraseña |
   | `DB_NAME` | nombre completo de la base (con prefijo) |
   | `HOST` | `0.0.0.0` |
7. **Review and deploy → Deploy**. Espera a ver **Deployment completed!**
   Si falla, abre **Build logs**, copia el error y pásamelo.
8. Abre https://aquihype.com, regístrate con tu correo y revisa en phpMyAdmin que aparezca la fila en `registros`.

Desde ese momento, **cada push a `main` se publica solo** en aquihype.com.

---

## D. Ver los registros

- Rápido: **phpMyAdmin → registros → Browse**.
- Exportar a Excel: **phpMyAdmin → registros → Export → CSV**.

## Si algo sale mal

| Síntoma | Causa probable |
|---|---|
| No aparece la opción *Node.js web app* | El plan no la incluye: escríbele al soporte de Hostinger y pregunta por "Node.js web apps" en tu plan. |
| El formulario dice "No pudimos guardar tu registro" | Variables `DB_*` mal escritas o la tabla no existe (paso B.6). |
| La página no carga tras el deploy | Revisa que *Entry file* sea `dist/server/entry.mjs`. |

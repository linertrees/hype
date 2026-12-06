# Seguridad, datos y buscadores

Revisión del 6 de diciembre de 2026. El repo es público: nada de claves, `.env` ni registros aquí.

## Lo que ya está en el código

- **Secretos.** Se revisó todo el historial de git: no hay claves ni contraseñas. Las credenciales de MySQL solo viven en las variables de entorno de Hostinger.
- **Dependencias.** `npm audit` sin vulnerabilidades conocidas.
- **Cabeceras de seguridad** (`src/middleware.ts`): CSP, HSTS, `nosniff`, bloqueo de iframes, `Referrer-Policy` y `Permissions-Policy`. Por eso la web en Hostinger se sirve desde el servidor (`output: 'server'`).
- **Endpoint `/api/registro`**:
  - Solo acepta JSON desde aquihype.com, con un máximo de 8 KB.
  - Sin la casilla de consentimiento no guarda nada.
  - Guarda `consentimiento_en` (fecha) y `politica_version` con cada registro. En tablas viejas agrega esas columnas solo.
  - Freno de 8 envíos por IP cada 10 minutos y campo trampa para bots.
  - La IP se toma de la última entrada de `x-forwarded-for` (la que pone Hostinger) y se borra a los 6 meses.
- **Legal.** `/privacidad` y `/terminos`, enlazadas desde la casilla del form y el cierre de la landing. Los datos del responsable están en `src/lib/legal.ts`.
- **Buscadores.** `robots.txt`, `sitemap.xml`, URL canónica, Open Graph y datos estructurados de la organización. La maqueta de GitHub Pages lleva `noindex` para que Google no la confunda con la web oficial.

## Lo que debe hacer Gustavo

1. **Crear el correo `privacidad@aquihype.com`** en Hostinger (Emails). La política lo promete como canal para borrar datos.
2. **Revisar los textos legales con un abogado** y completar razón social y RIF en `src/lib/legal.ts`. Son una base sólida, no asesoría legal. Si cambian, subir `VERSION`.
3. **Google Search Console:** agregar `aquihype.com` como propiedad de dominio (verificación por DNS en Hostinger) y enviar `https://aquihype.com/sitemap.xml`.
4. **GitHub → Settings:**
   - *Code security*: activar **Dependabot alerts** y **Dependabot security updates**. Secret scanning y push protection ya están activos.
   - *Branches*: regla para `main` que pida pull request antes de fusionar (main se publica sola).
   - *Emails* (en tu perfil): activar **Keep my email addresses private**. Los commits viejos muestran el correo personal; desde ahí en adelante quedaría oculto.
5. **phpMyAdmin:** el usuario de la base debe tener permisos solo sobre la base de Hype. Exportar los registros solo a lugares privados.

## Si se agrega analítica o píxeles

Google Analytics, Meta Pixel o similares usan cookies y envían datos a terceros. Antes de agregarlos hay que actualizar la Política de privacidad, pedir consentimiento de cookies y sumar sus dominios a la CSP en `src/middleware.ts`.

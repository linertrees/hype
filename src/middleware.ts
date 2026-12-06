import { defineMiddleware } from 'astro:middleware';

// Cabeceras de seguridad para todo lo que sirve el servidor de Hostinger.
// En la maqueta de GitHub Pages no aplican: allá no hay servidor.
const CSP = [
  "default-src 'self'",
  // Astro mete scripts pequeños en línea para hidratar React
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  // Mapa del Host: mosaicos y buscador de OpenStreetMap
  "img-src 'self' data: blob: https://tile.openstreetmap.org",
  "connect-src 'self' https://nominatim.openstreetmap.org",
  "font-src 'self' data:",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const CABECERAS: Record<string, string> = {
  'Content-Security-Policy': CSP,
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export const onRequest = defineMiddleware(async (ctx, next) => {
  const res = await next();
  // En el build estático (prerender) no hay respuesta HTTP real que tocar
  if (ctx.isPrerendered) return res;
  try {
    for (const [k, v] of Object.entries(CABECERAS)) {
      if (!res.headers.has(k)) res.headers.set(k, v);
    }
  } catch { /* respuestas con cabeceras inmutables (redirecciones) */ }
  return res;
});

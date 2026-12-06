import type { APIRoute } from 'astro';
import { LEGAL } from '../lib/legal';

export const prerender = true;

// Páginas públicas. Si agregas una, súmala aquí.
const PAGINAS = [
  { ruta: '/', prioridad: '1.0' },
  { ruta: '/privacidad', prioridad: '0.3' },
  { ruta: '/terminos', prioridad: '0.3' },
];

export const GET: APIRoute = () => {
  const urls = PAGINAS.map((p) =>
    `  <url><loc>${new URL(p.ruta, LEGAL.SITIO).href}</loc><lastmod>${LEGAL.VERSION}</lastmod><priority>${p.prioridad}</priority></url>`,
  ).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};

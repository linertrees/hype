import type { APIRoute } from 'astro';
import { LEGAL } from '../lib/legal';

export const prerender = true;

const maqueta = import.meta.env.PUBLIC_MAQUETA === true || import.meta.env.PUBLIC_MAQUETA === 'true';

export const GET: APIRoute = () =>
  new Response(
    maqueta
      ? 'User-agent: *\nDisallow: /\n'
      : ['User-agent: *', 'Allow: /', 'Disallow: /api/', 'Disallow: /prototipos/', '', `Sitemap: ${LEGAL.SITIO}/sitemap.xml`, ''].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );

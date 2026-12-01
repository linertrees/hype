// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';

// Dos destinos desde el mismo código:
//  - Hostinger (por defecto): servidor Node con la API de registro y MySQL.
//  - GitHub Pages (DEPLOY_TARGET=pages): maqueta estática, el formulario no guarda datos.
const isPages = process.env.DEPLOY_TARGET === 'pages';

/** Inyecta la API de registro solo cuando hay servidor. */
const registroApi = {
  name: 'hype-registro-api',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      if (!isPages) {
        injectRoute({ pattern: '/api/registro', entrypoint: './src/server/registro.ts' });
      }
    },
  },
};

export default defineConfig({
  site: isPages ? 'https://linertrees.github.io' : 'https://aquihype.com',
  base: isPages ? '/hype' : '/',
  integrations: [react(), registroApi],
  adapter: isPages ? undefined : node({ mode: 'standalone' }),
  vite: {
    define: { 'import.meta.env.PUBLIC_MAQUETA': JSON.stringify(isPages) },
  },
});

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
  // En Hostinger todo pasa por el servidor para poder enviar cabeceras de seguridad (src/middleware.ts)
  output: isPages ? 'static' : 'server',
  integrations: [react(), registroApi],
  adapter: isPages ? undefined : node({ mode: 'standalone' }),
  vite: {
    // Safari de iOS 15-17 necesita -webkit-backdrop-filter: que el minificador no lo quite
    build: { cssTarget: ['chrome100', 'safari15', 'firefox100'] },
    define: { 'import.meta.env.PUBLIC_MAQUETA': JSON.stringify(isPages) },
  },
});

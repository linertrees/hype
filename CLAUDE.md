# Reglas del repo Hype (landing)

- Todo el contenido visible y la documentación en **español** (Venezuela).
- Copy corto y directo. **No mencionar la ciudad** (Caracas) en textos visibles; usar "tu ciudad". Títulos, botones y labels **sin punto final** (se ve a IA).
- **Austeridad**: nada de dependencias, servicios o generaciones de IA pagas sin aprobación de Gustavo.
- **Nunca** subir credenciales, `.env` ni datos de registros: el repo es público.
- Colores solo desde `src/styles/tokens.css`. No inventar rosas fuera del token `--hype-pink`.
- No subir archivos de fuentes comerciales (Neue Haas) sin licencia web confirmada.
- La página debe compilar en ambos modos: `npm run build` (Hostinger) y `npm run build:pages` (GitHub Pages).
- Cambios por rama + pull request; `main` se publica sola en Hostinger y en Pages.
- Contexto de producto en `docs/CONTEXTO.md`; despliegue en `docs/DEPLOY.md`.
- Antes de entregar cualquier pantalla, revisarla con la skill `unslop` (y `hallmark` para páginas nuevas). Ver `.claude/skills/LEEME.md`.

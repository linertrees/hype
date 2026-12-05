# Skills de diseño

Dos skills de terceros, copiadas sin cambios para que Claude las tenga en cada sesión de este repo.

| Skill | Origen | Commit | Licencia | Para qué |
|---|---|---|---|---|
| `hallmark` | [nutlope/hallmark](https://github.com/nutlope/hallmark) | `04977e1` | MIT | Guía el diseño de una página nueva y la revisa con `sloplint` |
| `unslop` | [heydamir/unslop](https://github.com/heydamir/unslop) de Damir Sokolovsky | `8091f22` | CC BY 4.0 | Audita una pantalla ya hecha y la corrige en 9 pasadas |

## Cómo se usan en Hype

- `/unslop` antes de mostrarle a Gustavo cualquier pantalla nueva o cambiada.
- `/hallmark` al armar una página o sección desde cero, después de aprobar el diseño en Figma.
- Revisión rápida sin agente: `node .claude/skills/hallmark/scripts/sloplint.mjs src`

## Lo que manda sobre las skills

- Los colores salen de `src/styles/tokens.css`. No se usa ninguno de los temas de Hallmark.
- Las reglas de copy de `CLAUDE.md` (sin punto final en títulos, sin nombrar la ciudad) ganan siempre.
- Hallmark puede generar imágenes con un servicio pago si existe `TOGETHER_API_KEY`. No se configura esa clave sin aprobación de Gustavo.

## Actualizar

Volver a copiar `skills/<nombre>` desde el repo de origen y cambiar el commit en la tabla.

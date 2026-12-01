# Contexto de la landing

**Hype** es un mapa en tiempo real de eventos sociales en Caracas. Cada evento es un punto que
"late" según su **Pulso** (concurrencia real). Nicho inicial: ocio nocturno. El MVP de la app
(React Native + API NestJS + Backoffice) existe y lo lidera Ezio (CTO). Esta landing es independiente de la app.

## Objetivo de la landing
Pre-registro para el lanzamiento en 2027 y medir el pulso de la gente. La primera pantalla pregunta
**¿Qué vas a hacer hoy?** y abre dos caminos:
- **Encontrar planes** (perfil **Explorador**): 1 nombre y apellido, un canal de contacto a elegir y @ opcional;
  2 jaipea intereses y le da Hype a uno; 3 con quién iría (opcional); 4 "Ya casi estamos listos" y botón **Avísenme**.
- **Organizar eventos** (perfil **Host**): 1 nombre, contacto y nombre del local; 2 punto en el mapa; 3 **Avísenme**.
  El RIF y los datos fiscales se piden después, en la revisión, no en la landing.

Un solo registro por persona. El consentimiento es el texto sobre el botón Avísenme (sin casilla).
Al enviar aparece "2027 😉" con una animación corta. Errores junto al campo que falla.

Reglas de copy del form: validación en vivo por canal, sin palabras huérfanas (`text-wrap: balance/pretty`).

Nunca se garantiza el @ ni la aprobación: el mensaje final es "¡Felicidades! Recibimos tu información" y que la estaremos revisando.

## Posicionamiento: aliados, no competencia
Hype **no compite con las ticketeras tradicionales**. Como en Instagram, una ticketera o productora puede lanzar
sus eventos dentro de Hype y usar nuestro sistema (mapa, Pulso, reservas). Por eso "Tengo una ticketera" es una
opción del camino Organizar eventos. Otras alianzas posibles: Ridery (movilidad a eventos), Yummy y Cashea.

## Decisiones (2026-12-01)
- Stack: Astro + islas React + MySQL en Hostinger (plan Unlimited, dominio aquihype.com).
- Idioma: español. Público: Caracas.
- Prioridad: landing llamativa e interactiva, con recursos mínimos.
- Sin presupuesto de marketing hasta febrero 2027.
- Redes: @aquihype en Instagram y TikTok.

## Marca
Paleta (design system de Suhhel): baby pink `#FF8DCB`, sweet gray `#3F484D`, ocean white `#E9E9E9`,
baby green `#90FF8C`, baby yellow `#FFF18C`, pale red `#FF8C8C`.
Fuente de marca: Neue Haas Grotesk Display Pro. En web se usa Inter Tight hasta confirmar licencia web.

## Escala del Pulso
| Estado | Rango |
|---|---|
| Bajo | 0–30% |
| Medio | 31–60% |
| Alto | 61–85% |
| Máximo | 86–99% |
| Lleno | 100% (lista de espera) |

## Pendientes antes del diseño final
- Confirmar rosa oficial (`#FF8DCB` paleta vs `#FF78FF` en los SVG del logo).
- Licencia web de Neue Haas Display.
- Tono del copy (jerga caraqueña o neutro).
- Mapa: hoy usa OpenStreetMap gratis; con una API key de Google Maps (la que usa la app) se puede agregar búsqueda de direcciones.
- Analítica (sin cookies) y enlaces a redes.

/**
 * Países del selector propio (form v37 aprobado): código, nombre y prefijo de WhatsApp.
 * Las banderas son SVG simplificados; sus colores son los de cada bandera, no de la marca.
 */
export const PAISES: [string, string, string][] = [
  ['VE', 'Venezuela', '58'], ['CO', 'Colombia', '57'], ['MX', 'México', '52'], ['AR', 'Argentina', '54'],
  ['CL', 'Chile', '56'], ['PE', 'Perú', '51'], ['EC', 'Ecuador', '593'], ['PA', 'Panamá', '507'],
  ['CR', 'Costa Rica', '506'], ['DO', 'República Dominicana', '1'], ['UY', 'Uruguay', '598'],
  ['US', 'Estados Unidos', '1'], ['ES', 'España', '34'], ['XX', 'Otro país', ''],
];

export const paisDe = (c: string) => PAISES.find((p) => p[0] === c) ?? PAISES[0];

const H3 = (a: string, b: string, c: string) =>
  `<rect width="24" height="16" fill="${b}"/><rect width="24" height="5.34" fill="${a}"/><rect y="10.66" width="24" height="5.34" fill="${c}"/>`;
const V3 = (a: string, b: string, c: string) =>
  `<rect width="24" height="16" fill="${b}"/><rect width="8" height="16" fill="${a}"/><rect x="16" width="8" height="16" fill="${c}"/>`;

export const BANDERAS: Record<string, string> = {
  VE: H3('#FFCC00', '#00247D', '#CF142B') + [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
    const a = Math.PI * (1.12 + k * 0.108);
    return `<circle cx="${(12 + Math.cos(a) * 4.2).toFixed(2)}" cy="${(10.4 + Math.sin(a) * 4.2).toFixed(2)}" r=".55" fill="#fff"/>`;
  }).join(''),
  CO: '<rect width="24" height="16" fill="#CE1126"/><rect width="24" height="12" fill="#003893"/><rect width="24" height="8" fill="#FCD116"/>',
  MX: V3('#006847', '#fff', '#CE1126') + '<circle cx="12" cy="8" r="2" fill="#8C6B3F"/>',
  AR: H3('#74ACDF', '#fff', '#74ACDF') + '<circle cx="12" cy="8" r="1.6" fill="#F6B40E"/>',
  CL: '<rect width="24" height="16" fill="#D52B1E"/><rect width="24" height="8" fill="#fff"/><rect width="8" height="8" fill="#0039A6"/><circle cx="4" cy="4" r="1.6" fill="#fff"/>',
  PE: V3('#D91023', '#fff', '#D91023'),
  EC: '<rect width="24" height="16" fill="#CE1126"/><rect width="24" height="12" fill="#034EA2"/><rect width="24" height="8" fill="#FFDD00"/><circle cx="12" cy="8" r="1.8" fill="#8C6B3F"/>',
  PA: '<rect width="24" height="16" fill="#fff"/><rect x="12" width="12" height="8" fill="#DA121A"/><rect y="8" width="12" height="8" fill="#072357"/><circle cx="6" cy="4" r="1.5" fill="#072357"/><circle cx="18" cy="12" r="1.5" fill="#DA121A"/>',
  CR: '<rect width="24" height="16" fill="#002B7F"/><rect y="2.7" width="24" height="10.6" fill="#fff"/><rect y="5.3" width="24" height="5.4" fill="#CE1126"/>',
  DO: '<rect width="24" height="16" fill="#fff"/><rect width="10" height="6.5" fill="#002D62"/><rect x="14" width="10" height="6.5" fill="#CE1126"/><rect y="9.5" width="10" height="6.5" fill="#CE1126"/><rect x="14" y="9.5" width="10" height="6.5" fill="#002D62"/>',
  UY: '<rect width="24" height="16" fill="#fff"/>' + [1, 3, 5, 7].map((k) => `<rect y="${(k * 1.78).toFixed(2)}" width="24" height="1.78" fill="#0038A8"/>`).join('') + '<rect width="9" height="8.9" fill="#fff"/><circle cx="4.5" cy="4.45" r="2" fill="#FCD116"/>',
  US: '<rect width="24" height="16" fill="#fff"/>' + [0, 2, 4, 6, 8, 10, 12].map((k) => `<rect y="${(k * 1.23).toFixed(2)}" width="24" height="1.23" fill="#B22234"/>`).join('') + '<rect width="10" height="8.6" fill="#3C3B6E"/>',
  ES: '<rect width="24" height="16" fill="#AA151B"/><rect y="4" width="24" height="8" fill="#F1BF00"/>',
};

/** Solo dígitos del teléfono, sin el 0 inicial ni el 58 repetido en Venezuela */
export function formatearTelefono(v: string, codigo: string) {
  const ve = codigo === '58';
  const d = ve
    ? v.replace(/\D/g, '').replace(/^58(?=4)/, '').replace(/^0/, '').slice(0, 10)
    : v.replace(/[^\d+]/g, '').slice(0, 16);
  if (!ve && !codigo) return d;
  const n = d.replace(/\D/g, '');
  const partes = n.length <= 10 ? [n.slice(0, 3), n.slice(3, 6), n.slice(6)] : [n.slice(0, 3), n.slice(3, 7), n.slice(7)];
  return partes.filter(Boolean).join(' ');
}

export function telefonoValido(v: string, codigo: string) {
  const d = v.replace(/\D/g, '');
  if (codigo === '58') return /^4\d{9}$/.test(d);
  if (!codigo) return d.length >= 10 && d.length <= 15;
  return d.length >= 7 && d.length <= 15 && (codigo + d).length >= 10;
}

/**
 * Opciones y validaciones del preregistro, compartidas entre el form y el servidor.
 * Si cambias una opción aquí, cambia en los dos lados a la vez.
 */
export type Rol = 'explorador' | 'host';
export type Canal = 'whatsapp' | 'correo';

export const INTERESES = [
  { id: 'conciertos', label: 'Conciertos', corto: 'conciertos' },
  { id: 'bares', label: 'Bares y discotecas', corto: 'bares' },
  { id: 'aire-libre', label: 'Aire libre', corto: 'aire libre' },
  { id: 'deportes', label: 'Deportes', corto: 'deportes' },
  { id: 'cultura', label: 'Cultura', corto: 'cultura' },
  { id: 'religion', label: 'Religión', corto: 'religión' },
  { id: 'causas', label: 'Causas sociales', corto: 'causas sociales' },
] as const;

export const CUANDO = [
  { id: 'entre-semana', label: 'Entre semana' },
  { id: 'fin-de-semana', label: 'Fin de semana' },
  { id: 'de-dia', label: 'De día' },
  { id: 'de-noche', label: 'De noche' },
] as const;

export const CON_QUIEN = [
  { id: 'solo', label: 'Solo' },
  { id: 'pareja', label: 'En pareja' },
  { id: 'amigos', label: 'Con amigos' },
  { id: 'familia', label: 'En familia' },
] as const;

export const TIPOS_HOST = [
  { id: 'negocio', label: 'Negocio', desc: 'Bar, restaurante, discoteca o similar.' },
  { id: 'productora', label: 'Productora', desc: 'Organizas eventos en distintos lugares.' },
  { id: 'ticketera', label: 'Ticketera', desc: 'Vendes entradas para eventos de otros.' },
] as const;

export const ROLES_NEGOCIO = [
  { id: 'dueno', label: 'Dueño', corto: 'dueño' },
  { id: 'gerente', label: 'Gerente', corto: 'gerente' },
  { id: 'staff', label: 'Parte del staff', corto: 'del staff' },
  { id: 'otro', label: 'Otro', corto: '' },
] as const;

export const ENTRADAS = [
  { id: 'ticketera-propia', label: 'Ticketera propia' },
  { id: 'otra-ticketera', label: 'Otra ticketera' },
  { id: 'redes', label: 'Por redes' },
  { id: 'puerta', label: 'En la puerta' },
] as const;

export const MOSTRAR = [
  { id: 'eventos', label: 'Tus eventos', corto: 'eventos' },
  { id: 'promociones', label: 'Promociones', corto: 'promociones' },
  { id: 'ambiente', label: 'El ambiente', corto: 'ambiente' },
  { id: 'carta', label: 'Tu carta', corto: 'carta' },
  { id: 'entradas', label: 'Entradas', corto: 'entradas' },
  { id: 'horarios', label: 'Horarios', corto: 'horarios' },
] as const;

export const AMBIENTE = [
  { id: 'si', label: 'Sí', desc: 'Alguien del equipo lo marcaría cada día.' },
  { id: 'a-veces', label: 'A veces', desc: 'Solo en eventos o noches especiales.' },
  { id: 'todavia-no', label: 'Todavía no', desc: 'Lo vemos más adelante.' },
] as const;

export const AFORO = [20, 50, 80, 100, 150, 200, 300, 500, 800, 1000, 1500, 2000] as const;

export const ids = (xs: readonly { id: string }[]) => new Set(xs.map((x) => x.id));

export function contactoValido(canal: Canal, valor: string) {
  const v = valor.trim();
  if (canal === 'whatsapp') return /^\+?[\d\s().-]{10,18}$/.test(v) && v.replace(/\D/g, '').length >= 10;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 190;
}

export const limpiarUsuario = (v: string) =>
  v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@+/, '').replace(/[^a-z0-9._]/g, '').slice(0, 30);

export const usuarioValido = (u: string) => /^[a-z0-9._]{3,30}$/.test(u);

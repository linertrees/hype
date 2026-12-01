import type { APIRoute } from 'astro';
import mysql from 'mysql2/promise';

export const prerender = false;

// Credenciales SOLO por variables de entorno (panel de Hostinger). Nunca en el repo.
let pool: mysql.Pool | null = null;
function getPool() {
  if (!pool) {
    const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;
    if (!DB_HOST || !DB_USER || !DB_NAME) throw new Error('DB_NOT_CONFIGURED');
    pool = mysql.createPool({
      host: DB_HOST, user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
      port: Number(DB_PORT || 3306), connectionLimit: 3, charset: 'utf8mb4',
    });
  }
  return pool;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USER = /^[a-z0-9._]{3,20}$/;
const INTERESES = new Set(['conciertos', 'activismo', 'aire-libre', 'torneos', 'lanzamientos']);
const ROLES = new Set(['dueno', 'empleado', 'productor', 'ticketera']);
const RIF = /^[JGVEPC]-?\d{8}-?\d$/;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: 'Solicitud inválida' }, 400); }

  // Honeypot: si un bot lo llena, respondemos OK sin guardar.
  if (txt(body.website, 200)) return json({ ok: true });

  const perfil = body.perfil === 'organizador' ? 'organizador' : 'explorador';
  const nombre = txt(body.nombre, 80);
  const apellido = txt(body.apellido, 80);
  const email = txt(body.email, 190).toLowerCase();
  const whatsapp = txt(body.whatsapp, 40);
  const intereses = txt(body.intereses, 200).split(',').filter((i) => INTERESES.has(i)).join(',');
  const impulso = INTERESES.has(txt(body.impulso, 40)) ? txt(body.impulso, 40) : null;
  const username = txt(body.username, 20).toLowerCase();
  const rif = txt(body.rif, 14).toUpperCase();
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const lat = num(body.lat), lng = num(body.lng);

  if (!nombre || !apellido) return json({ error: 'Escribe tu nombre y apellido' }, 422);
  if (!EMAIL.test(email)) return json({ error: 'Revisa tu correo' }, 422);
  if (whatsapp.replace(/\D/g, '').length < 10) return json({ error: 'Revisa tu WhatsApp' }, 422);
  if (!body.consentimiento) return json({ error: 'Necesitamos tu permiso para escribirte' }, 422);
  if (perfil === 'explorador') {
    if (!USER.test(username)) return json({ error: 'Tu @ necesita entre 3 y 20 letras, números, punto o guion bajo' }, 422);
    if (!intereses || !impulso) return json({ error: 'Elige al menos un interés y uno para impulsar' }, 422);
  } else {
    if (!ROLES.has(txt(body.rol, 20))) return json({ error: 'Cuéntanos tu relación con el local o los eventos' }, 422);
    if (!txt(body.nombre_comercial, 160) || !txt(body.razon_social, 160)) return json({ error: 'Faltan el nombre del local y la razón social' }, 422);
    if (!RIF.test(rif)) return json({ error: 'Revisa el RIF' }, 422);
    if (!txt(body.municipio, 80) || !txt(body.direccion, 200)) return json({ error: 'Completa la dirección' }, 422);
    if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ error: 'Marca el punto en el mapa' }, 422);
  }

  try {
    // El @ es solo un deseo: no se reserva ni se garantiza. Duplicados se revisan a mano.
    await getPool().execute(
      `INSERT INTO registros (perfil, nombre, apellido, email, whatsapp, username_deseado, intereses, impulso,
         rol, cargo, nombre_comercial, razon_social, rif, tipo_local, aforo, instagram,
         estado, municipio, sector, direccion, edificio, referencia, lat, lng, fuente, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [perfil, nombre, apellido, email, whatsapp, username || null, intereses || null, impulso,
       perfil === 'organizador' ? txt(body.rol, 20) : null, txt(body.cargo, 80) || null,
       txt(body.nombre_comercial, 160) || null, txt(body.razon_social, 160) || null, perfil === 'organizador' ? rif : null,
       txt(body.tipo_local, 60) || null, Number.parseInt(txt(body.aforo, 7), 10) || null, txt(body.instagram, 60) || null,
       txt(body.estado, 60) || null, txt(body.municipio, 80) || null, txt(body.sector, 120) || null,
       txt(body.direccion, 200) || null, txt(body.edificio, 120) || null, txt(body.referencia, 200) || null,
       lat, lng, txt(body.fuente, 60) || 'landing', clientAddress ?? null],
    );
    return json({ ok: true });
  } catch (e) {
    console.error('registro_error', e instanceof Error ? e.message : e);
    return json({ error: 'No pudimos guardar tu registro, intenta de nuevo en un momento' }, 500);
  }
};

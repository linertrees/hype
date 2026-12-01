import type { APIRoute } from 'astro';
import mysql from 'mysql2/promise';
import { contactoValido, type Canal } from '../components/Contacto';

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
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const USER = /^[a-z0-9._]{3,20}$/;
const INTERESES = new Set(['conciertos', 'activismo', 'aire-libre', 'torneos', 'lanzamientos']);
const CANALES = new Set<Canal>(['whatsapp', 'correo', 'instagram', 'tiktok']);
const canal = (v: unknown) => (CANALES.has(v as Canal) ? (v as Canal) : null);
const nombreOk = (n: string) => n.split(/\s+/).filter((p) => p.length >= 2).length >= 2;

// Límite simple por IP en memoria: 5 envíos cada 10 minutos (suficiente para una landing, sin dependencias)
const VENTANA = 10 * 60 * 1000, MAX = 5;
const intentos = new Map<string, number[]>();
function demasiados(ip: string) {
  const ahora = Date.now();
  const lista = (intentos.get(ip) ?? []).filter((t) => ahora - t < VENTANA);
  lista.push(ahora);
  intentos.set(ip, lista);
  if (intentos.size > 5000) intentos.clear();
  return lista.length > MAX;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!request.headers.get('content-type')?.includes('application/json')) return json({ error: 'Solicitud inválida' }, 415);
  if (Number(request.headers.get('content-length') ?? 0) > 8_000) return json({ error: 'Solicitud demasiado grande' }, 413);
  if (demasiados(clientAddress ?? 'sin-ip')) return json({ error: 'Recibimos varios envíos seguidos, intenta en unos minutos' }, 429);
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: 'Solicitud inválida' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Solicitud inválida' }, 400);

  // Honeypot: si un bot lo llena, respondemos OK sin guardar.
  if (txt(body.website, 200)) return json({ ok: true });

  const perfil = body.perfil === 'organizador' ? 'organizador' : 'explorador';
  const nombre = txt(body.nombre_completo, 160);
  const cCanal = canal(body.contacto_canal);
  const cValor = txt(body.contacto_valor, 190);
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const lat = num(body.lat), lng = num(body.lng);

  if (!nombreOk(nombre)) return json({ error: 'Escribe tu nombre y apellido' }, 422);
  if (!cCanal || !contactoValido({ canal: cCanal, valor: cValor })) return json({ error: 'Revisa tu contacto' }, 422);
  if (!body.consentimiento) return json({ error: 'Necesitamos tu permiso para escribirte' }, 422);

  let username: string | null = null, intereses: string | null = null, impulso: string | null = null;
  let invNombre: string | null = null, invCanal: Canal | null = null, invValor: string | null = null;
  let local: string | null = null;
  if (perfil === 'explorador') {
    username = txt(body.username, 20).toLowerCase() || null;
    if (username && !USER.test(username)) return json({ error: 'Tu @ necesita entre 3 y 20 letras, números, punto o guion bajo' }, 422);
    intereses = txt(body.intereses, 200).split(',').filter((i) => INTERESES.has(i)).join(',') || null;
    impulso = INTERESES.has(txt(body.impulso, 40)) ? txt(body.impulso, 40) : null;
    if (!intereses || !impulso) return json({ error: 'Elige al menos un interés y uno para impulsar' }, 422);
    invNombre = txt(body.invitado_nombre, 120) || null;
    const ic = canal(body.invitado_canal), iv = txt(body.invitado_valor, 190);
    if (invNombre && ic && iv) {
      if (!contactoValido({ canal: ic, valor: iv })) return json({ error: 'Revisa el contacto de quien invitas' }, 422);
      invCanal = ic; invValor = iv;
    }
  } else {
    local = txt(body.nombre_local, 160) || null;
    if (!local) return json({ error: 'Falta el nombre del local' }, 422);
    if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ error: 'Marca el punto en el mapa' }, 422);
  }

  try {
    // El @ es solo un deseo: no se reserva ni se garantiza. Duplicados se revisan a mano.
    await getPool().execute(
      `INSERT INTO registros (perfil, nombre_completo, contacto_canal, contacto_valor, username_deseado, intereses, impulso,
         invitado_nombre, invitado_canal, invitado_valor, nombre_local, referencia, lat, lng, fuente, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [perfil, nombre, cCanal, cValor, username, intereses, impulso, invNombre, invCanal, invValor,
       local, perfil === 'organizador' ? txt(body.referencia, 200) || null : null,
       perfil === 'organizador' ? lat : null, perfil === 'organizador' ? lng : null,
       txt(body.fuente, 60) || 'landing', clientAddress ?? null],
    );
    return json({ ok: true });
  } catch (e) {
    console.error('registro_error', e instanceof Error ? e.message : e);
    return json({ error: 'No pudimos guardar tu registro, intenta de nuevo en un momento' }, 500);
  }
};

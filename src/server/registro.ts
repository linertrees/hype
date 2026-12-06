import type { APIRoute } from 'astro';
import mysql from 'mysql2/promise';
import {
  AFORO, AMBIENTE, CON_QUIEN, CUANDO, ENTRADAS, INTERESES, MOSTRAR, ROLES_NEGOCIO, TIPOS_HOST,
  contactoValido, ids, limpiarUsuario, usuarioValido, type Canal,
} from '../lib/preregistro';
import { LEGAL } from '../lib/legal';

export const prerender = false;

// Credenciales SOLO por variables de entorno (panel de Hostinger). Nunca en el repo.
let pool: mysql.Pool | null = null;
let tablaLista = false;
function getPool() {
  if (!pool) {
    const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;
    if (!DB_HOST || !DB_USER || !DB_NAME) throw new Error('DB_NOT_CONFIGURED');
    pool = mysql.createPool({
      // En Node 17+ 'localhost' resuelve a ::1 y Hostinger solo acepta 127.0.0.1
      host: DB_HOST === 'localhost' ? '127.0.0.1' : DB_HOST, user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
      port: Number(DB_PORT || 3306), connectionLimit: 3, charset: 'utf8mb4',
    });
  }
  return pool;
}

// La tabla se crea sola la primera vez (mismo SQL que db/schema.sql)
const CREAR_TABLA = `CREATE TABLE IF NOT EXISTS preregistro (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  rol         ENUM('explorador','host') NOT NULL,
  nombre      VARCHAR(120) NOT NULL,
  canal       ENUM('whatsapp','correo') NOT NULL,
  contacto    VARCHAR(190) NOT NULL,
  usuario     VARCHAR(30)  NULL COMMENT 'Explorador: @ deseado (no garantizado). Host: Instagram del negocio',
  pais        VARCHAR(60)  NULL,
  ciudad      VARCHAR(80)  NULL,
  negocio     VARCHAR(160) NULL,
  tipo_host   ENUM('negocio','productora','ticketera') NULL,
  lat         DECIMAL(9,6) NULL,
  lng         DECIMAL(9,6) NULL,
  respuestas  TEXT         NOT NULL COMMENT 'JSON con el resto de respuestas del form',
  fuente      VARCHAR(60)  NOT NULL DEFAULT 'landing',
  ip          VARCHAR(64)  NULL,
  consentimiento_en TIMESTAMP NULL COMMENT 'Cuándo aceptó la Política de privacidad',
  politica_version  VARCHAR(20) NULL COMMENT 'Versión de la política que aceptó',
  creado_en   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_rol (rol),
  KEY idx_contacto (contacto),
  KEY idx_creado (creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

// Tablas creadas antes del 6 dic 2026 no tienen las columnas de consentimiento
const COLUMNAS_NUEVAS: [string, string][] = [
  ['consentimiento_en', "TIMESTAMP NULL COMMENT 'Cuándo aceptó la Política de privacidad'"],
  ['politica_version', "VARCHAR(20) NULL COMMENT 'Versión de la política que aceptó'"],
];
async function asegurarTabla(db: mysql.Pool) {
  await db.query(CREAR_TABLA);
  for (const [col, def] of COLUMNAS_NUEVAS) {
    const [filas] = await db.query<mysql.RowDataPacket[]>('SHOW COLUMNS FROM preregistro LIKE ?', [col]);
    if (!filas.length) await db.query(`ALTER TABLE preregistro ADD COLUMN ${col} ${def}`);
  }
}

// Solo se aceptan envíos desde la propia web
const ORIGENES = new Set(['https://aquihype.com', 'https://www.aquihype.com']);
const origenValido = (origin: string | null, host: string | null) => {
  if (!origin) return true; // algunos navegadores no la mandan en el mismo sitio
  if (ORIGENES.has(origin)) return true;
  try {
    const u = new URL(origin);
    return u.host === host || u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  } catch { return false; }
};
const MAX_BYTES = 8_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const uno = (v: unknown, valid: Set<string>) => (typeof v === 'string' && valid.has(v) ? v : null);
const varios = (v: unknown, valid: Set<string>) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && valid.has(x)))] : [];
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// Freno simple contra abuso: 8 envíos por IP cada 10 minutos
const visitas = new Map<string, number[]>();
function demasiados(ip: string) {
  const ahora = Date.now();
  const recientes = (visitas.get(ip) ?? []).filter((t) => ahora - t < 600_000);
  recientes.push(ahora);
  visitas.set(ip, recientes);
  if (visitas.size > 5000) visitas.clear();
  return recientes.length > 8;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!origenValido(request.headers.get('origin'), request.headers.get('host'))) return json({ error: 'Origen no permitido' }, 403);
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return json({ error: 'Solicitud inválida' }, 415);
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return json({ error: 'Solicitud muy grande' }, 413);

  let b: Record<string, unknown>;
  try {
    const crudo = await request.text();
    if (crudo.length > MAX_BYTES) return json({ error: 'Solicitud muy grande' }, 413);
    const p: unknown = JSON.parse(crudo);
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('forma');
    b = p as Record<string, unknown>;
  } catch { return json({ error: 'Solicitud inválida' }, 400); }

  // Honeypot: si un bot lo llena, respondemos OK sin guardar
  if (txt(b.website, 200)) return json({ ok: true, numero: 0 });

  // La última IP de x-forwarded-for la agrega el proxy de Hostinger; la primera la puede inventar cualquiera
  const ip = (request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || clientAddress || '').slice(0, 64);
  if (ip && demasiados(ip)) return json({ error: 'Demasiados intentos, prueba en unos minutos.' }, 429);

  // Consentimiento explícito: sin la casilla marcada no se guarda nada
  if (b.acepta !== true) return json({ error: 'Para seguir, acepta la Política de privacidad.' }, 422);

  const rol = b.rol === 'host' ? 'host' : 'explorador';
  const nombre = txt(b.nombre, 120);
  const canal = b.canal === 'correo' ? 'correo' : b.canal === 'whatsapp' ? 'whatsapp' : null;
  const contacto = txt(b.contacto, 190);
  if (nombre.length < 2) return json({ error: 'Escribe tu nombre.' }, 422);
  if (!canal || !contactoValido(canal as Canal, contacto)) return json({ error: 'Revisa tu contacto.' }, 422);

  let usuario: string | null = limpiarUsuario(txt(b.usuario, 40)) || null;
  if (usuario && !usuarioValido(usuario)) usuario = null;

  let pais: string | null = null, ciudad: string | null = null, negocio: string | null = null;
  let tipo: string | null = null, lat: number | null = null, lng: number | null = null;
  let respuestas: Record<string, unknown>;

  if (rol === 'explorador') {
    const validos = ids(INTERESES);
    const intereses: Record<string, number> = {};
    if (b.intereses && typeof b.intereses === 'object') {
      for (const [k, v] of Object.entries(b.intereses as Record<string, unknown>)) {
        const n = num(v);
        if (validos.has(k) && n !== null) intereses[k] = Math.max(0, Math.min(100, Math.round(n)));
      }
    }
    if (!Object.values(intereses).some((v) => v > 0)) return json({ error: 'Mueve al menos una barra.' }, 422);
    pais = txt(b.pais, 60) || null;
    ciudad = txt(b.ciudad, 80) || null;
    if (!ciudad) return json({ error: 'Falta tu ciudad.' }, 422);
    respuestas = {
      intereses,
      cuando: varios(b.cuando, ids(CUANDO)),
      con_quien: uno(b.con_quien, ids(CON_QUIEN)),
    };
  } else {
    tipo = uno(b.tipo_host, ids(TIPOS_HOST));
    negocio = txt(b.negocio, 160) || null;
    if (!tipo) return json({ error: 'Elige qué tipo de host eres.' }, 422);
    if (!negocio) return json({ error: 'Falta el nombre del negocio.' }, 422);
    const la = num(b.lat), ln = num(b.lng);
    if (tipo === 'negocio' && la !== null && ln !== null && Math.abs(la) <= 90 && Math.abs(ln) <= 180) { lat = la; lng = ln; }
    const aforo = num(b.aforo);
    respuestas = {
      rol_en_negocio: uno(b.rol_negocio, ids(ROLES_NEGOCIO)),
      zona: txt(b.zona, 160) || null,
      aforo: tipo === 'negocio' && aforo !== null && (AFORO as readonly number[]).includes(aforo) ? aforo : null,
      entradas: tipo !== 'negocio' ? varios(b.entradas, ids(ENTRADAS)) : [],
      mostrar: varios(b.mostrar, ids(MOSTRAR)),
      ambiente: uno(b.ambiente, ids(AMBIENTE)),
    };
  }

  try {
    const db = getPool();
    if (!tablaLista) { await asegurarTabla(db); tablaLista = true; }
    // El @ es solo un deseo: no se reserva ni se garantiza. Duplicados se revisan a mano.
    const [r] = await db.execute<mysql.ResultSetHeader>(
      `INSERT INTO preregistro (rol, nombre, canal, contacto, usuario, pais, ciudad, negocio, tipo_host, lat, lng, respuestas, fuente, ip, consentimiento_en, politica_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)`,
      [rol, nombre, canal, contacto, usuario, pais, ciudad, negocio, tipo, lat, lng,
       JSON.stringify(respuestas), txt(b.fuente, 60) || 'landing', ip || null, LEGAL.VERSION],
    );
    // Minimización: la IP solo sirve para frenar abusos y se borra a los 6 meses (Política de privacidad)
    db.query('UPDATE preregistro SET ip = NULL WHERE ip IS NOT NULL AND creado_en < NOW() - INTERVAL 180 DAY')
      .catch((e) => console.error('limpieza_ip', e instanceof Error ? e.message : e));
    return json({ ok: true, numero: r.insertId });
  } catch (e) {
    console.error('registro_error', e instanceof Error ? e.message : e);
    return json({ error: 'No pudimos guardar tu registro, intenta de nuevo en un momento.' }, 500);
  }
};

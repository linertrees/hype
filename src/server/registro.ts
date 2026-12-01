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

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: 'Solicitud inválida.' }, 400); }

  // Honeypot: si un bot lo llena, respondemos OK sin guardar.
  if (txt(body.website, 200)) return json({ ok: true });

  const tipo = body.tipo === 'host' ? 'host' : 'natural';
  const nombre = txt(body.nombre, 120);
  const email = txt(body.email, 190).toLowerCase();
  const zona = txt(body.zona, 80);
  const empresa = txt(body.empresa, 160);
  if (!nombre) return json({ error: 'Escribe tu nombre.' }, 422);
  if (!EMAIL.test(email)) return json({ error: 'Revisa tu correo.' }, 422);
  if (!zona) return json({ error: 'Elige una zona.' }, 422);
  if (tipo === 'host' && !empresa) return json({ error: 'Escribe la razón social o el nombre del local.' }, 422);
  if (!body.consentimiento) return json({ error: 'Necesitamos tu permiso para contactarte.' }, 422);

  try {
    await getPool().execute(
      `INSERT INTO registros (tipo, nombre, email, whatsapp, zona, empresa, rif, moods, fuente, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE actualizado_en = CURRENT_TIMESTAMP`,
      [tipo, nombre, email, txt(body.whatsapp, 40) || null, zona, empresa || null, txt(body.rif, 20) || null,
       txt(body.moods, 200) || null, txt(body.fuente, 60) || 'landing', clientAddress ?? null],
    );
    return json({ ok: true });
  } catch (e) {
    console.error('registro_error', e instanceof Error ? e.message : e);
    return json({ error: 'No pudimos guardar tu registro. Intenta de nuevo en un momento.' }, 500);
  }
};

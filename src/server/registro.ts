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

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: 'Solicitud inválida' }, 400); }

  // Honeypot: si un bot lo llena, respondemos OK sin guardar.
  if (txt(body.website, 200)) return json({ ok: true });

  const tipo = body.tipo === 'host' ? 'host' : 'natural';
  const nombre = txt(body.nombre, 80);
  const apellido = txt(body.apellido, 80);
  const email = txt(body.email, 190).toLowerCase();
  const whatsapp = txt(body.whatsapp, 40);
  const username = txt(body.username, 20).toLowerCase();
  const intereses = txt(body.intereses, 200)
    .split(',').filter((i) => INTERESES.has(i)).join(',');
  const impulso = INTERESES.has(txt(body.impulso, 40)) ? txt(body.impulso, 40) : '';
  if (!nombre || !apellido) return json({ error: 'Escribe tu nombre y apellido' }, 422);
  if (!EMAIL.test(email)) return json({ error: 'Revisa tu correo' }, 422);
  if (whatsapp.replace(/\D/g, '').length < 10) return json({ error: 'Revisa tu WhatsApp' }, 422);
  if (!USER.test(username)) return json({ error: 'Tu @ necesita entre 3 y 20 letras, números, punto o guion bajo' }, 422);
  if (!intereses || !impulso) return json({ error: 'Elige al menos un interés y uno para impulsar' }, 422);
  if (!body.consentimiento) return json({ error: 'Necesitamos tu permiso para escribirte' }, 422);

  try {
    const db = getPool();
    // El @ es único: si ya lo apartó otra persona, avisamos
    const [rows] = await db.execute('SELECT email FROM registros WHERE username = ? LIMIT 1', [username]);
    const dueño = (rows as { email: string }[])[0];
    if (dueño && dueño.email !== email) return json({ error: `@${username} ya está apartado, prueba otro` }, 409);

    await db.execute(
      `INSERT INTO registros (tipo, nombre, apellido, email, whatsapp, username, intereses, impulso, fuente, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), apellido = VALUES(apellido), whatsapp = VALUES(whatsapp),
         username = VALUES(username), intereses = VALUES(intereses), impulso = VALUES(impulso), tipo = VALUES(tipo)`,
      [tipo, nombre, apellido, email, whatsapp, username, intereses, impulso, txt(body.fuente, 60) || 'landing', clientAddress ?? null],
    );
    return json({ ok: true });
  } catch (e) {
    console.error('registro_error', e instanceof Error ? e.message : e);
    return json({ error: 'No pudimos guardar tu registro, intenta de nuevo en un momento' }, 500);
  }
};

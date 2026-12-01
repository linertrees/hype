import { useMemo, useState } from 'react';
import './HypeForm.css';

/**
 * Pre-registro en tres pasos (pedido de Gustavo, 2026-12-01):
 * 1. Jaipear intereses  2. Impulsar uno en particular  3. Datos + reservar su @ en Hype
 * Copy sin punto final en títulos ni botones.
 */

const INTERESES = [
  { id: 'conciertos', label: 'Conciertos' },
  { id: 'activismo', label: 'Activismo social' },
  { id: 'aire-libre', label: 'Actividades al aire libre' },
  { id: 'torneos', label: 'Torneos deportivos' },
  { id: 'lanzamientos', label: 'Inauguraciones o lanzamientos' },
] as const;

type InteresId = (typeof INTERESES)[number]['id'];
type Paso = 1 | 2 | 3 | 4;

const MAQUETA = import.meta.env.PUBLIC_MAQUETA === true || import.meta.env.PUBLIC_MAQUETA === 'true';
const API = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/registro`;
const USER_RE = /^[a-z0-9._]{3,20}$/;

const limpiarUser = (v: string) =>
  v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@+/, '').replace(/[^a-z0-9._]/g, '').slice(0, 20);

export default function HypeForm() {
  const [paso, setPaso] = useState<Paso>(1);
  const [elegidos, setElegidos] = useState<InteresId[]>([]);
  const [impulso, setImpulso] = useState<InteresId | null>(null);
  const [impulsado, setImpulsado] = useState(false);
  const [user, setUser] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const toggle = (id: InteresId) =>
    setElegidos((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  const nombreDe = (id: InteresId | null) => INTERESES.find((i) => i.id === id)?.label ?? '';
  // Barra personal (no son datos de la comunidad): se carga al elegir y se llena al impulsar
  const pulso = (id: InteresId) => (impulsado && impulso === id ? 100 : elegidos.includes(id) ? 60 : 6);

  const impulsar = () => {
    if (!impulso) return;
    setImpulsado(true);
    window.setTimeout(() => setPaso(3), 900);
  };

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    if (!f.nombre?.trim() || !f.apellido?.trim()) return setError('Escribe tu nombre y apellido');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email ?? '')) return setError('Revisa tu correo');
    if ((f.whatsapp ?? '').replace(/\D/g, '').length < 10) return setError('Revisa tu WhatsApp, faltan números');
    if (!USER_RE.test(user)) return setError('Tu @ necesita entre 3 y 20 letras, números, punto o guion bajo');
    if (!f.consentimiento) return setError('Necesitamos tu permiso para escribirte');

    const payload = {
      ...f,
      username: user,
      tipo: f.host ? 'host' : 'natural',
      intereses: elegidos.join(','),
      impulso,
    };

    if (MAQUETA) {
      setPaso(4);
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'No pudimos guardar tu registro');
      setPaso(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Intenta de nuevo en un momento');
    } finally {
      setEnviando(false);
    }
  }

  const progreso = useMemo(() => ({ 1: 33, 2: 66, 3: 90, 4: 100 })[paso], [paso]);

  return (
    <section className="hf" aria-live="polite">
      <div className="hf-progress" aria-hidden="true"><i style={{ width: `${progreso}%` }} /></div>

      {paso === 1 && (
        <div className="hf-step">
          <p className="hf-kicker">Paso 1 de 3</p>
          <h2>¿Qué te gustaría jaipear?</h2>
          <p className="hf-sub">Toca todo lo que te mueve</p>
          <ul className="hf-list">
            {INTERESES.map((i) => {
              const on = elegidos.includes(i.id);
              return (
                <li key={i.id}>
                  <button type="button" className={`hf-item${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggle(i.id)}>
                    <span className="hf-item-top">
                      <span>{i.label}</span>
                      <span className="hf-pct">{on ? 'Jaipeado' : ''}</span>
                    </span>
                    <span className="hf-bar"><i style={{ width: `${pulso(i.id)}%` }} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="hf-cta" disabled={!elegidos.length} onClick={() => { if (elegidos.length === 1) setImpulso(elegidos[0]); setPaso(2); }}>
            {elegidos.length ? 'Seguir' : 'Elige al menos uno'}
          </button>
        </div>
      )}

      {paso === 2 && (
        <div className="hf-step">
          <p className="hf-kicker">Paso 2 de 3</p>
          <h2>Ahora impulsa uno</h2>
          <p className="hf-sub">Tu Hype hace que ese plan llegue primero a tu ciudad</p>
          <div className="hf-chips" role="radiogroup" aria-label="Interés a impulsar">
            {elegidos.map((id) => (
              <button key={id} type="button" role="radio" aria-checked={impulso === id}
                className={`hf-chip${impulso === id ? ' on' : ''}`} onClick={() => { setImpulso(id); setImpulsado(false); }}>
                {nombreDe(id)}
              </button>
            ))}
          </div>
          {impulso && (
            <div className={`hf-meter${impulsado ? ' boom' : ''}`}>
              <span className="hf-item-top"><span>{nombreDe(impulso)}</span><span className="hf-pct">{impulsado ? '100% Hype' : 'Listo para impulsar'}</span></span>
              <span className="hf-bar big"><i style={{ width: `${pulso(impulso)}%` }} /></span>
            </div>
          )}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={() => setPaso(1)}>Volver</button>
            <button type="button" className="hf-cta" disabled={!impulso || impulsado} onClick={impulsar}>
              {impulsado ? '¡Impulsado!' : 'Hype it'}
            </button>
          </div>
        </div>
      )}

      {paso === 3 && (
        <form className="hf-step" onSubmit={enviar} noValidate>
          <p className="hf-kicker">Paso 3 de 3</p>
          <h2>Aparta tu lugar en Hype</h2>
          <div className="hf-grid">
            <label>Nombre<input name="nombre" autoComplete="given-name" required /></label>
            <label>Apellido<input name="apellido" autoComplete="family-name" required /></label>
            <label>Correo<input name="email" type="email" autoComplete="email" inputMode="email" required /></label>
            <label>WhatsApp<input name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" placeholder="0414 123 4567" required /></label>
          </div>
          <label className="hf-user">¿Cómo te gustaría llamarte en Hype?
            <span className="hf-at">
              <b>@</b>
              <input name="username" value={user} onChange={(e) => setUser(limpiarUser(e.target.value))}
                autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="tuusuario" required />
            </span>
            <small>Podrías ser el primer @Luis o la primera @María ¿Quién sabe? 👀</small>
          </label>
          <label className="hf-check"><input type="checkbox" name="host" value="1" /> Organizo eventos o tengo un local</label>
          <label className="hf-check"><input type="checkbox" name="consentimiento" value="1" /> Acepto que Hype me escriba sobre el lanzamiento</label>
          {/* Honeypot anti-spam */}
          <input name="website" tabIndex={-1} autoComplete="off" className="hf-hp" aria-hidden="true" />
          {error && <p className="hf-error" role="alert">{error}</p>}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={() => setPaso(2)}>Volver</button>
            <button type="submit" className="hf-cta" disabled={enviando}>{enviando ? 'Guardando…' : user ? `Apartar @${user}` : 'Apartar mi @'}</button>
          </div>
        </form>
      )}

      {paso === 4 && (
        <div className="hf-step hf-done">
          <p className="hf-big">@{user}</p>
          <h2>Es tuyo, nos vemos en 2027 🎉</h2>
          <p className="hf-sub">Impulsaste {nombreDe(impulso)}. Te avisamos primero cuando Hype abra en tu ciudad</p>
          {MAQUETA && <p className="hf-note">Modo maqueta: este registro no se guardó</p>}
        </div>
      )}
    </section>
  );
}

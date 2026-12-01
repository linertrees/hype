import { useState } from 'react';
import MapaPin from './MapaPin';
import './HypeForm.css';

/**
 * Pre-registro con dos caminos (Gustavo, 2026-12-01):
 *  - Encontrar planes: jaipear intereses → impulsar uno → datos + @ deseado
 *  - Organizar eventos: quién eres → tu negocio (RIF) → ubicación con punto en el mapa
 * Nunca se garantiza el @: solo se recibe y se revisa.
 * Copy sin punto final en títulos ni botones, sin nombrar la ciudad.
 */

const INTERESES = [
  { id: 'conciertos', label: 'Conciertos' },
  { id: 'activismo', label: 'Activismo social' },
  { id: 'aire-libre', label: 'Actividades al aire libre' },
  { id: 'torneos', label: 'Torneos deportivos' },
  { id: 'lanzamientos', label: 'Inauguraciones o lanzamientos' },
] as const;
type InteresId = (typeof INTERESES)[number]['id'];

const ROLES = [
  { id: 'dueno', label: 'Soy dueño o socio del local' },
  { id: 'empleado', label: 'Trabajo para un local o empresa' },
  { id: 'productor', label: 'Produzco u organizo eventos' },
  { id: 'ticketera', label: 'Tengo una ticketera' },
] as const;

const TIPOS_LOCAL = ['Bar o discoteca', 'Restaurante', 'Sala de conciertos o teatro', 'Espacio al aire libre', 'Centro deportivo', 'Galería o espacio cultural', 'Productora o ticketera sin local fijo', 'Otro'];

type Perfil = 'explorador' | 'organizador';
type Paso = 'inicio' | 'intereses' | 'impulso' | 'datos' | 'org-quien' | 'org-negocio' | 'org-ubicacion' | 'fin';
const RUTA: Record<Perfil, Paso[]> = {
  explorador: ['intereses', 'impulso', 'datos'],
  organizador: ['org-quien', 'org-negocio', 'org-ubicacion'],
};

const MAQUETA = import.meta.env.PUBLIC_MAQUETA === true || import.meta.env.PUBLIC_MAQUETA === 'true';
const API = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/registro`;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USER = /^[a-z0-9._]{3,20}$/;
const RIF = /^[JGVEPC]-?\d{8}-?\d$/i;

const limpiarUser = (v: string) =>
  v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@+/, '').replace(/[^a-z0-9._]/g, '').slice(0, 20);
const formatoRif = (v: string) => {
  const s = v.toUpperCase().replace(/[^JGVEPC0-9]/g, '');
  if (!s) return '';
  const letra = s[0].match(/[JGVEPC]/) ? s[0] : '';
  const num = s.replace(/\D/g, '').slice(0, 9);
  return [letra, num.slice(0, 8), num.slice(8)].filter(Boolean).join('-');
};
const nombreDe = (id: string | null) => INTERESES.find((i) => i.id === id)?.label ?? '';

export default function HypeForm() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [paso, setPaso] = useState<Paso>('inicio');
  const [datos, setDatos] = useState<Record<string, string>>({});
  const [elegidos, setElegidos] = useState<InteresId[]>([]);
  const [impulso, setImpulso] = useState<InteresId | null>(null);
  const [impulsado, setImpulsado] = useState(false);
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const ruta = perfil ? RUTA[perfil] : [];
  const idx = ruta.indexOf(paso);
  const progreso = paso === 'inicio' ? 8 : paso === 'fin' ? 100 : Math.round(((idx + 1) / (ruta.length + 1)) * 100);

  const set = (k: string, v: string) => setDatos((d) => ({ ...d, [k]: v }));
  const campo = (k: string) => ({ name: k, value: datos[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value) });
  const toggle = (id: InteresId) => setElegidos((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const barra = (id: InteresId) => (impulsado && impulso === id ? 100 : elegidos.includes(id) ? 60 : 6);

  const ir = (p: Paso) => { setError(''); setPaso(p); };
  const siguiente = () => ir(ruta[idx + 1] ?? 'fin');
  const atras = () => ir(idx > 0 ? ruta[idx - 1] : 'inicio');

  const elegirPerfil = (p: Perfil) => { setPerfil(p); ir(RUTA[p][0]); };

  const validarContacto = () => {
    if (!datos.nombre?.trim() || !datos.apellido?.trim()) return 'Escribe tu nombre y apellido';
    if (!EMAIL.test(datos.email ?? '')) return 'Revisa tu correo';
    if ((datos.whatsapp ?? '').replace(/\D/g, '').length < 10) return 'Revisa tu WhatsApp, faltan números';
    return '';
  };

  const continuarOrg = () => {
    let e = '';
    if (paso === 'org-quien') e = !datos.rol ? 'Cuéntanos cuál es tu relación con el local o los eventos' : validarContacto();
    if (paso === 'org-negocio') {
      if (!datos.nombre_comercial?.trim()) e = 'Escribe el nombre del local o la marca';
      else if (!datos.razon_social?.trim()) e = 'Escribe la razón social';
      else if (!RIF.test(datos.rif ?? '')) e = 'Revisa el RIF, debe verse así: J-12345678-9';
      else if (!datos.tipo_local) e = 'Elige el tipo de local o empresa';
    }
    if (e) return setError(e);
    siguiente();
  };

  async function enviar() {
    setError('');
    let e = '';
    if (perfil === 'explorador') {
      e = validarContacto();
      if (!e && !USER.test(datos.username ?? '')) e = 'Tu @ necesita entre 3 y 20 letras, números, punto o guion bajo';
    } else {
      if (!datos.municipio?.trim() || !datos.direccion?.trim()) e = 'Completa al menos el municipio y la dirección';
      else if (!punto) e = 'Marca en el mapa dónde está el local';
    }
    if (!e && !datos.consentimiento) e = 'Necesitamos tu permiso para escribirte';
    if (e) return setError(e);

    const payload = {
      ...datos,
      perfil,
      intereses: elegidos.join(','),
      impulso: impulso ?? '',
      lat: punto?.lat ?? null,
      lng: punto?.lng ?? null,
    };
    if (MAQUETA) return ir('fin');
    setEnviando(true);
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'No pudimos enviar tu información');
      ir('fin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Intenta de nuevo en un momento');
    } finally {
      setEnviando(false);
    }
  }

  const Contacto = (
    <div className="hf-grid">
      <label>Nombre<input {...campo('nombre')} autoComplete="given-name" /></label>
      <label>Apellido<input {...campo('apellido')} autoComplete="family-name" /></label>
      <label>Correo<input {...campo('email')} type="email" autoComplete="email" inputMode="email" /></label>
      <label>WhatsApp<input {...campo('whatsapp')} type="tel" autoComplete="tel" inputMode="tel" placeholder="0414 123 4567" /></label>
    </div>
  );
  const Consentimiento = (
    <label className="hf-check"><input type="checkbox" checked={!!datos.consentimiento} onChange={(e) => set('consentimiento', e.target.checked ? '1' : '')} /> Acepto que Hype me escriba sobre el lanzamiento</label>
  );
  const ErrorMsg = error ? <p className="hf-error" role="alert">{error}</p> : null;
  const Kicker = idx >= 0 ? <p className="hf-kicker">Paso {idx + 1} de {ruta.length}</p> : null;

  return (
    <section className="hf" aria-live="polite">
      <div className="hf-progress" aria-hidden="true"><i style={{ width: `${progreso}%` }} /></div>
      {/* Honeypot anti-spam */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hf-hp" aria-hidden="true" onChange={(e) => set('website', e.target.value)} />

      {paso === 'inicio' && (
        <div className="hf-step">
          <h2>¿Qué quieres hacer en Hype?</h2>
          <div className="hf-paths">
            <button type="button" className="hf-path" onClick={() => elegirPerfil('explorador')}>
              <b>Encontrar planes</b>
              <span>Descubre lo que está pasando cerca de ti y jaipea lo que te mueve</span>
            </button>
            <button type="button" className="hf-path alt" onClick={() => elegirPerfil('organizador')}>
              <b>Organizar eventos</b>
              <span>Tienes un local, trabajas para uno, produces eventos o tienes una ticketera</span>
            </button>
          </div>
        </div>
      )}

      {/* ---------- Encontrar planes ---------- */}
      {paso === 'intereses' && (
        <div className="hf-step">
          {Kicker}
          <h2>¿Qué te gustaría jaipear?</h2>
          <p className="hf-sub">Toca todo lo que te mueve</p>
          <ul className="hf-list">
            {INTERESES.map((i) => {
              const on = elegidos.includes(i.id);
              return (
                <li key={i.id}>
                  <button type="button" className={`hf-item${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggle(i.id)}>
                    <span className="hf-item-top"><span>{i.label}</span><span className="hf-pct">{on ? 'Jaipeado' : ''}</span></span>
                    <span className="hf-bar"><i style={{ width: `${barra(i.id)}%` }} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras}>Volver</button>
            <button type="button" className="hf-cta" disabled={!elegidos.length} onClick={() => { if (elegidos.length === 1) setImpulso(elegidos[0]); siguiente(); }}>
              {elegidos.length ? 'Seguir' : 'Elige al menos uno'}
            </button>
          </div>
        </div>
      )}

      {paso === 'impulso' && (
        <div className="hf-step">
          {Kicker}
          <h2>Ahora impulsa uno</h2>
          <p className="hf-sub">Tu Hype ayuda a que ese tipo de plan llegue primero</p>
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
              <span className="hf-bar big"><i style={{ width: `${barra(impulso)}%` }} /></span>
            </div>
          )}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras}>Volver</button>
            <button type="button" className="hf-cta" disabled={!impulso || impulsado}
              onClick={() => { setImpulsado(true); window.setTimeout(siguiente, 900); }}>
              {impulsado ? '¡Impulsado!' : 'Hype it'}
            </button>
          </div>
        </div>
      )}

      {paso === 'datos' && (
        <div className="hf-step">
          {Kicker}
          <h2>Cuéntanos de ti</h2>
          {Contacto}
          <label className="hf-user">¿Cómo te gustaría llamarte en Hype?
            <span className="hf-at"><b>@</b>
              <input name="username" value={datos.username ?? ''} onChange={(e) => set('username', limpiarUser(e.target.value))}
                autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="tuusuario" />
            </span>
            <small>Podrías ser el primer @Luis o la primera @María ¿Quién sabe? 👀</small>
          </label>
          {Consentimiento}
          {ErrorMsg}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras}>Volver</button>
            <button type="button" className="hf-cta" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : 'Enviar'}</button>
          </div>
        </div>
      )}

      {/* ---------- Organizar eventos ---------- */}
      {paso === 'org-quien' && (
        <div className="hf-step">
          {Kicker}
          <h2>¿Quién organiza?</h2>
          <div className="hf-radios" role="radiogroup" aria-label="Tu relación con los eventos">
            {ROLES.map((r) => (
              <button key={r.id} type="button" role="radio" aria-checked={datos.rol === r.id}
                className={`hf-chip${datos.rol === r.id ? ' on' : ''}`} onClick={() => set('rol', r.id)}>{r.label}</button>
            ))}
          </div>
          {datos.rol === 'empleado' && <label>Tu cargo<input {...campo('cargo')} placeholder="Gerente, marketing, eventos…" /></label>}
          {Contacto}
          {ErrorMsg}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras}>Volver</button>
            <button type="button" className="hf-cta" onClick={continuarOrg}>Seguir</button>
          </div>
        </div>
      )}

      {paso === 'org-negocio' && (
        <div className="hf-step">
          {Kicker}
          <h2>Tu local o empresa</h2>
          <div className="hf-grid">
            <label>Nombre del local o marca<input {...campo('nombre_comercial')} /></label>
            <label>Razón social<input {...campo('razon_social')} /></label>
            <label>RIF<input name="rif" value={datos.rif ?? ''} onChange={(e) => set('rif', formatoRif(e.target.value))} placeholder="J-12345678-9" autoCapitalize="characters" /></label>
            <label>Tipo
              <select {...campo('tipo_local')}>
                <option value="">Elige uno</option>
                {TIPOS_LOCAL.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Aforo aproximado<input {...campo('aforo')} inputMode="numeric" placeholder="Ej: 250" /></label>
            <label>Instagram<input {...campo('instagram')} placeholder="@tulocal" autoCapitalize="none" /></label>
          </div>
          <fieldset className="hf-fs">
            <legend>¿Qué tipo de eventos haces?</legend>
            <div className="hf-chips">
              {INTERESES.map((i) => (
                <button key={i.id} type="button" aria-pressed={elegidos.includes(i.id)}
                  className={`hf-chip${elegidos.includes(i.id) ? ' on' : ''}`} onClick={() => toggle(i.id)}>{i.label}</button>
              ))}
            </div>
          </fieldset>
          {ErrorMsg}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras}>Volver</button>
            <button type="button" className="hf-cta" onClick={continuarOrg}>Seguir</button>
          </div>
        </div>
      )}

      {paso === 'org-ubicacion' && (
        <div className="hf-step">
          {Kicker}
          <h2>¿Dónde queda?</h2>
          <div className="hf-grid">
            <label>Estado<input {...campo('estado')} placeholder="Distrito Capital, Miranda…" /></label>
            <label>Municipio<input {...campo('municipio')} placeholder="Chacao, Baruta…" /></label>
            <label>Urbanización o sector<input {...campo('sector')} /></label>
            <label>Avenida o calle<input {...campo('direccion')} /></label>
            <label>Edificio, local o piso<input {...campo('edificio')} /></label>
            <label>Punto de referencia<input {...campo('referencia')} placeholder="Frente a…" /></label>
          </div>
          <MapaPin onChange={setPunto} />
          {Consentimiento}
          {ErrorMsg}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras}>Volver</button>
            <button type="button" className="hf-cta" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : 'Enviar'}</button>
          </div>
        </div>
      )}

      {paso === 'fin' && (
        <div className="hf-step hf-done">
          <p className="hf-big">¡Felicidades{datos.nombre ? `, ${datos.nombre.trim().split(' ')[0]}` : ''}!</p>
          <h2>Recibimos tu información</h2>
          <p className="hf-sub">
            {perfil === 'organizador'
              ? 'La estaremos revisando y te escribiremos para verificar tu local antes del lanzamiento'
              : 'La estaremos revisando y te escribiremos cuando Hype esté cerca'}
          </p>
          {MAQUETA && <p className="hf-note">Modo maqueta: esta información no se guardó</p>}
        </div>
      )}
    </section>
  );
}

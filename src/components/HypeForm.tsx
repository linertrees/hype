import { useState } from 'react';
import MapaPin from './MapaPin';
import Icono from './Icono';
import Contacto, { contactoValido, mensajeContacto, type ValorContacto } from './Contacto';
import './HypeForm.css';

/**
 * Pre-registro corto e interactivo (Gustavo, 2026-12-01)
 *  - Encontrar planes: jaipear → impulsar → con quién saldrías (opcional) → nombre, contacto y @ opcional
 *  - Organizar eventos: nombre, contacto y nombre del local → punto en el mapa
 * Nunca se garantiza el @ ni la aprobación. Copy sin punto final y sin nombrar la ciudad
 */

const INTERESES = [
  { id: 'conciertos', label: 'Conciertos' },
  { id: 'activismo', label: 'Activismo social' },
  { id: 'aire-libre', label: 'Actividades al aire libre' },
  { id: 'torneos', label: 'Torneos deportivos' },
  { id: 'lanzamientos', label: 'Inauguraciones o lanzamientos' },
] as const;
type InteresId = (typeof INTERESES)[number]['id'];

type Perfil = 'explorador' | 'organizador';
type Paso = 'inicio' | 'intereses' | 'impulso' | 'crew' | 'datos' | 'org-datos' | 'org-mapa' | 'fin';
const RUTA: Record<Perfil, Paso[]> = {
  explorador: ['intereses', 'impulso', 'crew', 'datos'],
  organizador: ['org-datos', 'org-mapa'],
};

const MAQUETA = import.meta.env.PUBLIC_MAQUETA === true || import.meta.env.PUBLIC_MAQUETA === 'true';
const API = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/registro`;
const USER = /^[a-z0-9._]{3,20}$/;
const VACIO: ValorContacto = { canal: 'whatsapp', valor: '' };

const limpiarUser = (v: string) =>
  v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@+/, '').replace(/[^a-z0-9._]/g, '').slice(0, 20);
const nombreDe = (id: string | null) => INTERESES.find((i) => i.id === id)?.label ?? '';
const nombreValido = (n: string) => n.trim().split(/\s+/).filter((p) => p.length >= 2).length >= 2;

export default function HypeForm() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [paso, setPaso] = useState<Paso>('inicio');
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState<ValorContacto>(VACIO);
  const [user, setUser] = useState('');
  const [elegidos, setElegidos] = useState<InteresId[]>([]);
  const [impulso, setImpulso] = useState<InteresId | null>(null);
  const [impulsado, setImpulsado] = useState(false);
  const [amigo, setAmigo] = useState('');
  const [amigoContacto, setAmigoContacto] = useState<ValorContacto>(VACIO);
  const [local, setLocal] = useState('');
  const [referencia, setReferencia] = useState('');
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(null);
  const [ok, setOk] = useState(false);
  const [hp, setHp] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const ruta = perfil ? RUTA[perfil] : [];
  const idx = ruta.indexOf(paso);
  const progreso = paso === 'inicio' ? 6 : paso === 'fin' ? 100 : Math.round(((idx + 1) / (ruta.length + 1)) * 100);
  const ir = (p: Paso) => { setError(''); setPaso(p); };
  const siguiente = () => ir(ruta[idx + 1] ?? 'fin');
  const atras = () => ir(idx > 0 ? ruta[idx - 1] : 'inicio');
  const toggle = (id: InteresId) => setElegidos((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const barra = (id: InteresId) => (impulsado && impulso === id ? 100 : elegidos.includes(id) ? 60 : 6);

  const validarBase = () => {
    if (!nombreValido(nombre)) return 'Escribe tu nombre y apellido';
    if (!contactoValido(contacto)) return mensajeContacto(contacto.canal);
    return '';
  };

  const seguirCrew = () => {
    if (amigo.trim() && amigoContacto.valor.trim() && !contactoValido(amigoContacto)) return setError(mensajeContacto(amigoContacto.canal));
    siguiente();
  };
  const seguirOrg = () => {
    const e = validarBase() || (!local.trim() ? 'Escribe el nombre del local o la marca' : '');
    if (e) return setError(e);
    siguiente();
  };

  async function enviar() {
    let e = perfil === 'explorador' ? validarBase() : !punto ? 'Marca en el mapa dónde está el local' : '';
    if (!e && perfil === 'explorador' && user && !USER.test(user)) e = 'Tu @ necesita entre 3 y 20 letras, números, punto o guion bajo';
    if (!e && !ok) e = 'Necesitamos tu permiso para escribirte';
    if (e) return setError(e);
    setError('');

    const payload = {
      perfil, nombre_completo: nombre.trim(),
      contacto_canal: contacto.canal, contacto_valor: contacto.valor.trim(),
      username: user, intereses: elegidos.join(','), impulso: impulso ?? '',
      invitado_nombre: amigo.trim(),
      invitado_canal: amigo.trim() && amigoContacto.valor.trim() ? amigoContacto.canal : '',
      invitado_valor: amigo.trim() ? amigoContacto.valor.trim() : '',
      nombre_local: local.trim(), referencia: referencia.trim(),
      lat: punto?.lat ?? null, lng: punto?.lng ?? null,
      consentimiento: ok, website: hp,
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

  const Kicker = idx >= 0 ? <p className="hf-kicker">Paso {idx + 1} de {ruta.length}</p> : null;
  const Aviso = error ? <p className="hf-error" role="alert">{error}</p> : null;
  const Nombre = (
    <label>Nombre y apellido
      <span className={`hf-field${nombreValido(nombre) ? ' ok' : ''}`}>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="María Pérez" />
        <i aria-hidden="true">{nombreValido(nombre) ? '✓' : ''}</i>
      </span>
    </label>
  );
  const Permiso = (
    <label className="hf-check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> Acepto que Hype me escriba sobre el lanzamiento</label>
  );

  return (
    <section className="hf" aria-live="polite">
      <div className="hf-progress" aria-hidden="true"><i style={{ width: `${progreso}%` }} /></div>
      <input tabIndex={-1} autoComplete="off" className="hf-hp" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />

      {paso === 'inicio' && (
        <div className="hf-step">
          <h2>¿Qué vas a hacer hoy?</h2>
          <p className="hf-sub">Descubre planes en tu ciudad, presentes o futuros, cerca de ti. Decide qué hacer y con quién compartirlo</p>
          <div className="hf-paths">
            <button type="button" className="hf-path" onClick={() => { setPerfil('explorador'); ir('intereses'); }}>
              <span className="hf-path-ico"><Icono n="explorar" size={26} /></span>
              <span className="hf-path-txt"><small>Explorador</small><b>Encontrar planes</b><span>Jaipea lo que te mueve y entérate primero</span></span>
              <Icono n="flecha" size={20} />
            </button>
            <button type="button" className="hf-path alt" onClick={() => { setPerfil('organizador'); ir('org-datos'); }}>
              <span className="hf-path-ico"><Icono n="organizar" size={26} /></span>
              <span className="hf-path-txt"><small>Host</small><b>Organizar eventos</b><span>Tienes un local, produces eventos o vendes entradas</span></span>
              <Icono n="flecha" size={20} />
            </button>
          </div>
        </div>
      )}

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
                    <span className="hf-item-top"><Icono n={i.id} /><span className="hf-item-label">{i.label}</span><span className="hf-pct">{on ? <Icono n="check" size={18} /> : ''}</span></span>
                    <span className="hf-bar"><i style={{ width: `${barra(i.id)}%` }} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras} aria-label="Volver"><Icono n="atras" size={20} /></button>
            <button type="button" className="hf-cta" disabled={!elegidos.length}
              onClick={() => { if (elegidos.length === 1) setImpulso(elegidos[0]); siguiente(); }}>
              {elegidos.length ? 'Seguir' : 'Elige al menos uno'}
            </button>
          </div>
        </div>
      )}

      {paso === 'impulso' && (
        <div className="hf-step">
          {Kicker}
          <h2>Ahora impulsa uno</h2>
          <p className="hf-sub">Tu Hype ayuda a que ese plan llegue primero</p>
          <div className="hf-chips" role="radiogroup" aria-label="Interés a impulsar">
            {elegidos.map((id) => (
              <button key={id} type="button" role="radio" aria-checked={impulso === id}
                className={`hf-chip${impulso === id ? ' on' : ''}`} onClick={() => { setImpulso(id); setImpulsado(false); }}>
                <Icono n={id} size={18} />{nombreDe(id)}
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
            <button type="button" className="hf-ghost" onClick={atras} aria-label="Volver"><Icono n="atras" size={20} /></button>
            <button type="button" className="hf-cta" disabled={!impulso || impulsado}
              onClick={() => { setImpulsado(true); window.setTimeout(siguiente, 900); }}>
              {impulsado ? '¡Impulsado!' : 'Hype it'}
            </button>
          </div>
        </div>
      )}

      {paso === 'crew' && (
        <div className="hf-step">
          {Kicker}
          <h2 className="hf-h-ico"><Icono n="crew" size={28} />¿Con quién irías?</h2>
          <p className="hf-sub">Le avisamos de tu parte para que no se pierda nada</p>
          <label>Su nombre<input value={amigo} onChange={(e) => setAmigo(e.target.value)} autoComplete="off" placeholder="Luis" /></label>
          {amigo.trim() && <Contacto id="amigo" label="¿Cómo le escribimos?" value={amigoContacto} onChange={setAmigoContacto} />}
          {Aviso}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={() => { setAmigo(''); setAmigoContacto(VACIO); siguiente(); }}>Ahora no</button>
            <button type="button" className="hf-cta" disabled={!amigo.trim()} onClick={seguirCrew}>Seguir</button>
          </div>
        </div>
      )}

      {paso === 'datos' && (
        <div className="hf-step">
          {Kicker}
          <h2>Ya casi estás dentro</h2>
          {Nombre}
          <Contacto value={contacto} onChange={setContacto} />
          <label className="hf-user"><span>¿Cómo te gustaría llamarte en Hype? <em>Opcional</em></span>
            <span className="hf-at"><b>@</b>
              <input value={user} onChange={(e) => setUser(limpiarUser(e.target.value))}
                autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="tuusuario" />
            </span>
            <small>Podrías ser el primer @Luis o la primera @María ¿Quién sabe? 👀</small>
          </label>
          {Permiso}
          {Aviso}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras} aria-label="Volver"><Icono n="atras" size={20} /></button>
            <button type="button" className="hf-cta" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : <><span className="hf-year">2027</span>Avísenme</>}</button>
          </div>
        </div>
      )}

      {paso === 'org-datos' && (
        <div className="hf-step">
          {Kicker}
          <h2>Cuéntanos de tu local</h2>
          {Nombre}
          <Contacto value={contacto} onChange={setContacto} />
          <label>Nombre del local o marca<input value={local} onChange={(e) => setLocal(e.target.value)} placeholder="La Terraza" /></label>
          {Aviso}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras} aria-label="Volver"><Icono n="atras" size={20} /></button>
            <button type="button" className="hf-cta" onClick={seguirOrg}>Seguir</button>
          </div>
        </div>
      )}

      {paso === 'org-mapa' && (
        <div className="hf-step">
          {Kicker}
          <h2 className="hf-h-ico"><Icono n="pin" size={28} />¿Dónde queda {local.trim() || 'tu local'}?</h2>
          <MapaPin onChange={setPunto} />
          <label><span>Punto de referencia <em>Opcional</em></span><input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Frente a la plaza, piso 2" /></label>
          {Permiso}
          {Aviso}
          <div className="hf-row">
            <button type="button" className="hf-ghost" onClick={atras} aria-label="Volver"><Icono n="atras" size={20} /></button>
            <button type="button" className="hf-cta" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : <><span className="hf-year">2027</span>Avísenme</>}</button>
          </div>
        </div>
      )}

      {paso === 'fin' && (
        <div className="hf-step hf-done">
          <p className="hf-big">¡Felicidades{nombre ? `, ${nombre.trim().split(/\s+/)[0]}` : ''}!</p>
          <h2>Recibimos tu información</h2>
          <p className="hf-sub">
            {perfil === 'organizador'
              ? 'La estaremos revisando y te escribiremos para conocer tu local antes del lanzamiento'
              : amigo.trim()
                ? `La estaremos revisando y ${amigo.trim().split(/\s+/)[0]} también se va a enterar`
                : 'La estaremos revisando y te escribiremos cuando Hype esté cerca'}
          </p>
          {MAQUETA && <p className="hf-note">Modo maqueta: esta información no se guardó</p>}
        </div>
      )}
    </section>
  );
}

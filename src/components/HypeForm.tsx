import { useEffect, useRef, useState, type FormEvent } from 'react';
import MapaPin from './MapaPin';
import Icono from './Icono';
import Contacto, { contactoValido, mensajeContacto, type ValorContacto } from './Contacto';
import './HypeForm.css';

/**
 * Pre-registro mobile first (Gustavo, 2026-12-01)
 *  Explorador: 1 datos → 2 jaipear (e impulsar uno) → 3 con quién irías → 4 Avísenme
 *  Host:       1 datos y local → 2 punto en el mapa → 3 Avísenme
 * Un solo registro por persona. El consentimiento es el texto sobre el botón final, sin casilla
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
type Paso = 'inicio' | 'datos' | 'jaipear' | 'crew' | 'org-datos' | 'org-mapa' | 'listo' | 'fin';
const RUTA: Record<Perfil, Paso[]> = {
  explorador: ['datos', 'jaipear', 'crew', 'listo'],
  organizador: ['org-datos', 'org-mapa', 'listo'],
};

const MAQUETA = import.meta.env.PUBLIC_MAQUETA === true || import.meta.env.PUBLIC_MAQUETA === 'true';
const API = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/registro`;
const USER = /^[a-z0-9._]{3,20}$/;
const VACIO: ValorContacto = { canal: 'whatsapp', valor: '' };

const limpiarUser = (v: string) =>
  v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@+/, '').replace(/[^a-z0-9._]/g, '').slice(0, 20);
const nombreValido = (n: string) => n.trim().split(/\s+/).filter((p) => p.length >= 2).length >= 2;
const primerNombre = (n: string) => n.trim().split(/\s+/)[0] ?? '';

/** Scramble: los dígitos giran al azar y se fijan uno a uno. Sin movimiento si la persona lo pidió */
function Scramble({ texto }: { texto: string }) {
  const [v, setV] = useState(texto);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t = 0;
    const id = window.setInterval(() => {
      t += 1;
      const fijos = Math.floor(t / 4);
      setV(texto.split('').map((c, i) => (i < fijos ? c : String(Math.floor(Math.random() * 10)))).join(''));
      if (fijos >= texto.length) window.clearInterval(id);
    }, 55);
    return () => window.clearInterval(id);
  }, [texto]);
  return <span aria-hidden="true">{v}</span>;
}

export default function HypeForm() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [paso, setPaso] = useState<Paso>('inicio');
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState<ValorContacto>(VACIO);
  const [user, setUser] = useState('');
  const [elegidos, setElegidos] = useState<InteresId[]>([]);
  const [impulso, setImpulso] = useState<InteresId | null>(null);
  const [amigo, setAmigo] = useState('');
  const [amigoContacto, setAmigoContacto] = useState<ValorContacto>(VACIO);
  const [local, setLocal] = useState('');
  const [referencia, setReferencia] = useState('');
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(null);
  const [hp, setHp] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [campo, setCampo] = useState(''); // campo con error, para mostrarlo junto al campo
  const tarjeta = useRef<HTMLElement>(null);

  const ruta = perfil ? RUTA[perfil] : [];
  const idx = ruta.indexOf(paso);
  const ir = (p: Paso, historial = true) => {
    setError(''); setCampo(''); setPaso(p);
    // Cada paso entra al historial: el botón atrás del teléfono vuelve un paso en vez de salir de la página
    if (historial && typeof window !== 'undefined') window.history.pushState({ hfPaso: p }, '');
  };
  const siguiente = () => ir(ruta[idx + 1] ?? 'fin');
  const atras = () => window.history.back();

  useEffect(() => {
    const alVolver = (e: PopStateEvent) => {
      const p = (e.state?.hfPaso as Paso | undefined) ?? 'inicio';
      setError(''); setCampo('');
      setPaso((actual) => (actual === 'fin' ? 'fin' : p)); // tras enviar no se vuelve al form
    };
    window.addEventListener('popstate', alVolver);
    return () => window.removeEventListener('popstate', alVolver);
  }, []);

  // Al cambiar de paso, la tarjeta queda a la vista y el foco va al título (lectores de pantalla)
  useEffect(() => {
    if (paso === 'inicio') return;
    const t = tarjeta.current;
    t?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    t?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [paso]);

  // El error se va apenas la persona corrige
  useEffect(() => { setError(''); setCampo(''); }, [nombre, contacto, user, local, amigo, amigoContacto, elegidos]);

  const toggle = (id: InteresId) => {
    const quitar = elegidos.includes(id);
    const nuevos = quitar ? elegidos.filter((x) => x !== id) : [...elegidos, id];
    setElegidos(nuevos);
    if (quitar && impulso === id) setImpulso(nuevos[0] ?? null);
    if (!quitar && !impulso) setImpulso(id);
  };
  const barra = (id: InteresId) => (impulso === id ? 100 : elegidos.includes(id) ? 60 : 0);

  const errorDatos = (): [string, string] => {
    if (!nombreValido(nombre)) return ['nombre', 'Escribe tu nombre y apellido'];
    if (!contactoValido(contacto)) return ['contacto', contacto.valor.trim() ? mensajeContacto(contacto.canal) : 'Escribe cómo te contactamos'];
    if (perfil === 'explorador' && user && !USER.test(user)) return ['user', 'Tu @ necesita entre 3 y 20 letras, números, punto o guion bajo'];
    if (perfil === 'organizador' && !local.trim()) return ['local', 'Escribe el nombre del local o la marca'];
    return ['', ''];
  };

  const avanzar = (e: FormEvent) => {
    e.preventDefault();
    let [c, msg] = ['', ''];
    if (paso === 'datos' || paso === 'org-datos') [c, msg] = errorDatos();
    if (paso === 'jaipear' && !elegidos.length) [c, msg] = ['', 'Toca al menos uno'];
    if (paso === 'crew' && amigo.trim() && amigoContacto.valor.trim() && !contactoValido(amigoContacto)) [c, msg] = ['amigo', mensajeContacto(amigoContacto.canal)];
    if (paso === 'org-mapa' && !punto) [c, msg] = ['mapa', 'Toca el mapa donde está tu local'];
    setCampo(c);
    if (msg) {
      setError(msg);
      if (c) window.setTimeout(() => tarjeta.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setError('');
    if (paso === 'listo') return enviar();
    siguiente();
  };

  async function enviar() {
    const conAmigo = amigo.trim() && amigoContacto.valor.trim();
    const payload = {
      perfil, nombre_completo: nombre.trim(),
      contacto_canal: contacto.canal, contacto_valor: contacto.valor.trim(),
      username: user, intereses: elegidos.join(','), impulso: impulso ?? '',
      invitado_nombre: amigo.trim(),
      invitado_canal: conAmigo ? amigoContacto.canal : '',
      invitado_valor: conAmigo ? amigoContacto.valor.trim() : '',
      nombre_local: local.trim(), referencia: referencia.trim(),
      lat: punto?.lat ?? null, lng: punto?.lng ?? null,
      consentimiento: true, website: hp,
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

  const Aviso = error && !campo ? <p className="hf-error" role="alert">{error}</p> : null;
  const Junto = (c: string) => (error && campo === c ? <small className="hf-hint-bad" role="alert">{error}</small> : null);
  const Nombre = (
    <label>Nombre y apellido
      <span className={`hf-field${nombreValido(nombre) ? ' ok' : ''}${campo === 'nombre' ? ' bad' : ''}`}>
        <input aria-invalid={campo === 'nombre'} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="María Pérez" />
        <i aria-hidden="true">{nombreValido(nombre) ? '✓' : ''}</i>
      </span>
      {Junto('nombre')}
    </label>
  );
  const crewLleno = amigo.trim() !== '';

  if (paso === 'inicio') {
    return (
      <div className="hf-inicio">
        <header className="hf-hero">
          <h1>¿Qué vas a hacer hoy?</h1>
          <p>Descubre planes en tu ciudad, presentes o futuros, cerca de ti. Decide qué hacer y con quién compartirlo</p>
        </header>
        <div className="hf hf-auto">
          <div className="hf-paths">
            <button type="button" className="hf-path" onClick={() => { setPerfil('explorador'); ir('datos'); }}>
              <span className="hf-path-ico"><Icono n="explorar" size={26} /></span>
              <span className="hf-path-txt"><b>Explorador</b><span>Encuentra planes, jaipea lo que te mueve y entérate primero</span></span>
              <Icono n="chevron" size={20} />
            </button>
            <button type="button" className="hf-path alt" onClick={() => { setPerfil('organizador'); ir('org-datos'); }}>
              <span className="hf-path-ico"><Icono n="organizar" size={26} /></span>
              <span className="hf-path-txt"><b>Host</b><span>Organiza eventos: tienes un local, produces o vendes entradas</span></span>
              <Icono n="chevron" size={20} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section ref={tarjeta} className="hf" aria-live="polite">
      {paso !== 'fin' && (
        <div className="hf-top">
          <button type="button" className="hf-back" onClick={atras} aria-label="Volver"><Icono n="atras" size={22} /></button>
          <ol className="hf-steps" aria-label={`Paso ${idx + 1} de ${ruta.length}`}>
            {ruta.map((p, i) => <li key={p} className={i <= idx ? 'on' : ''} />)}
          </ol>
          <span className="hf-count" aria-hidden="true">{idx + 1}/{ruta.length}</span>
        </div>
      )}
      <input tabIndex={-1} autoComplete="off" className="hf-hp" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />

      <form className="hf-step" key={paso} onSubmit={avanzar} noValidate>
        {paso === 'datos' && (
          <>
            <h2 tabIndex={-1}>Cuéntanos quién eres</h2>
            {Nombre}
            <Contacto value={contacto} onChange={setContacto} error={campo === 'contacto' ? error : ''} />
            <label className="hf-user"><span>Tu @ en Hype <em>Opcional</em></span>
              <span className="hf-at"><b>@</b>
                <input aria-invalid={campo === 'user'} value={user} onChange={(e) => setUser(limpiarUser(e.target.value))} enterKeyHint="next"
                  autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="tuusuario" />
              </span>
              {Junto('user') ?? <small>Podrías ser el primer @Luis o la primera @María ¿Quién sabe? 👀</small>}
            </label>
          </>
        )}

        {paso === 'jaipear' && (
          <>
            <h2 tabIndex={-1}>¿Qué te gustaría jaipear?</h2>
            <p className="hf-sub">Toca lo que te mueve y dale Hype al que más quieres</p>
            <ul className="hf-list">
              {INTERESES.map((i) => {
                const on = elegidos.includes(i.id);
                const top = impulso === i.id;
                return (
                  <li key={i.id} className={`hf-item${on ? ' on' : ''}${top ? ' top' : ''}`}>
                    <button type="button" className="hf-item-main" aria-pressed={on} onClick={() => toggle(i.id)}>
                      <Icono n={i.id} />
                      <span className="hf-item-label">{i.label}</span>
                      <span className="hf-bar"><i style={{ width: `${barra(i.id)}%` }} /></span>
                    </button>
                    {on && (
                      <button type="button" className="hf-hype" aria-pressed={top} onClick={() => setImpulso(i.id)}>
                        {top && <Icono n="fuego" size={16} />}Hype
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {paso === 'crew' && (
          <>
            <h2 tabIndex={-1}>¿Con quién irías?</h2>
            <p className="hf-sub">Le avisamos de tu parte para que no se pierda nada</p>
            <label>Su nombre<input value={amigo} onChange={(e) => setAmigo(e.target.value)} autoComplete="off" autoCapitalize="words" placeholder="Luis" /></label>
            {crewLleno && <Contacto id="amigo" label="¿Cómo le escribimos?" value={amigoContacto} onChange={setAmigoContacto} error={campo === 'amigo' ? error : ''} />}
          </>
        )}

        {paso === 'org-datos' && (
          <>
            <h2 tabIndex={-1}>Cuéntanos de tu local</h2>
            {Nombre}
            <Contacto value={contacto} onChange={setContacto} error={campo === 'contacto' ? error : ''} />
            <label>Nombre del local o marca<input aria-invalid={campo === 'local'} value={local} onChange={(e) => setLocal(e.target.value)} autoComplete="organization" placeholder="La Terraza" />{Junto('local')}</label>
          </>
        )}

        {paso === 'org-mapa' && (
          <>
            <h2 tabIndex={-1}>¿Dónde queda {local.trim() || 'tu local'}?</h2>
            <MapaPin onChange={(p) => { setPunto(p); if (campo === 'mapa') { setCampo(''); setError(''); } }} />
            {Junto('mapa')}
            <label><span>Punto de referencia <em>Opcional</em></span><input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Frente a la plaza, piso 2" /></label>
          </>
        )}

        {paso === 'listo' && (
          <div className="hf-listo">
            <h2 tabIndex={-1}>Ya casi estamos listos, {primerNombre(nombre)}</h2>
            <p className="hf-sub">
              {perfil === 'organizador'
                ? `Te avisamos antes que nadie para que ${local.trim() || 'tu local'} esté en Hype desde el primer día`
                : 'Te avisamos antes que nadie cuando Hype esté en tu ciudad'}
            </p>
          </div>
        )}

        {paso === 'fin' && (
          <div className="hf-fin" role="status">
            <p className="hf-year-big" aria-label="2027"><Scramble texto="2027" /> <span className="hf-wink" aria-hidden="true">😉</span></p>
            <h2 tabIndex={-1}>¡Felicidades, {primerNombre(nombre)}!</h2>
            <p className="hf-sub">
              {perfil === 'organizador'
                ? 'Recibimos tu información. La estaremos revisando y te escribiremos para conocer tu local'
                : amigo.trim()
                  ? `Recibimos tu información y la estaremos revisando. ${primerNombre(amigo)} también se va a enterar`
                  : 'Recibimos tu información y la estaremos revisando. Te escribimos cuando Hype esté cerca'}
            </p>
            {MAQUETA && <p className="hf-note">Modo maqueta: esta información no se guardó</p>}
          </div>
        )}

        {paso !== 'fin' && (
          <div className="hf-actions">
            {Aviso}
            {paso === 'listo' && (
              <p className="hf-legal">Al tocar Avísenme aceptas que Hype te escriba sobre el lanzamiento</p>
            )}
            <button type="submit" className={`hf-cta${paso === 'crew' && !crewLleno ? ' soft' : ''}`} disabled={enviando}>
              {paso === 'listo'
                ? (enviando ? 'Enviando…' : 'Avísenme')
                : paso === 'crew' && !crewLleno ? 'Ahora no' : 'Seguir'}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

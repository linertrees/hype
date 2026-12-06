import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type KeyboardEvent as TeclaReact } from 'react';
import {
  AFORO, AMBIENTE, CON_QUIEN, CUANDO, ENTRADAS, INTERESES, MOSTRAR, ROLES_NEGOCIO, TIPOS_HOST,
  contactoValido, limpiarUsuario, type Canal, type Rol,
} from '../lib/preregistro';
import { BANDERAS, PAISES, formatearTelefono, paisDe, telefonoValido } from '../lib/paises';
import CiudadFondo from './CiudadFondo';
import './Preregistro.css';

const MapaPin = lazy(() => import('./MapaPin'));

/**
 * Preregistro Alta v2 (Figma, página "06 · Alta v2", secciones Form · Explorador y Form · Host).
 * Se abre desde la pantalla partida de la landing con el rol ya elegido.
 * Copy: títulos, labels y botones sin punto final; cuerpos de texto con punto final.
 */

type Paso =
  | 'e-intereses' | 'e-cuando' | 'e-quien' | 'e-donde' | 'e-contacto'
  | 'h-tipo' | 'h-datos' | 'h-lugar' | 'h-entradas' | 'h-mostrar' | 'h-ambiente' | 'h-contacto'
  | 'pase';

// Tema de cada paso: noche (n) o claro (c), alternado como en Figma
const TEMA: Record<Paso, 'n' | 'c'> = {
  'e-intereses': 'n', 'e-cuando': 'c', 'e-quien': 'n', 'e-donde': 'c', 'e-contacto': 'n',
  'h-tipo': 'n', 'h-datos': 'c', 'h-lugar': 'n', 'h-entradas': 'c', 'h-mostrar': 'c', 'h-ambiente': 'n', 'h-contacto': 'c',
  pase: 'n',
};

const MAQUETA = import.meta.env.PUBLIC_MAQUETA === true || import.meta.env.PUBLIC_MAQUETA === 'true';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/registro`;

// Íconos de línea rosa del form v37 (trazo 1.8, sin rellenos)
const ICONOS: Record<string, string> = {
  conciertos: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  bares: '<path d="M5 4h14l-7 8z"/><path d="M12 12v8M8 20h8"/>',
  'aire-libre': '<path d="M3 20l6-10 4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>',
  deportes: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>',
  cultura: '<path d="M3 9l9-5 9 5"/><path d="M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',
  religion: '<path d="M8 21h8M10 21V11h4v10"/><path d="M12 8c-1.3-1-1.3-2.7 0-4.2 1.3 1.5 1.3 3.2 0 4.2z"/>',
  causas: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
  aforo: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14a5 5 0 0 1 5 6"/>',
  chat: '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/><path d="M9 11h.01M12.5 11h.01M16 11h.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 5.5 8-5.5"/>',
  flecha: '<path d="M9 5l7 7-7 7"/>',
};
const Icono = ({ n, s = 20, className }: { n: string; s?: number; className?: string }) => (
  <svg className={className} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONOS[n] }} />
);
const Bandera = ({ c }: { c: string }) =>
  BANDERAS[c]
    ? <svg className="pr-bandera" viewBox="0 0 24 16" width="24" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BANDERAS[c] }} />
    : <svg className="pr-bandera globo" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></svg>;

const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const lista = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const toggle = (xs: string[], id: string) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]);

export default function Preregistro() {
  const [abierto, setAbierto] = useState(false);
  const [rol, setRol] = useState<Rol>('explorador');
  const [paso, setPaso] = useState<Paso>('e-intereses');
  const [dir, setDir] = useState<1 | -1>(1);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [numero, setNumero] = useState(0);
  const [compartido, setCompartido] = useState('');
  const [hp, setHp] = useState('');

  // Explorador
  const [intereses, setIntereses] = useState<Record<string, number>>(() => Object.fromEntries(INTERESES.map((i) => [i.id, 0])));
  const [cuando, setCuando] = useState<string[]>([]);
  const [quien, setQuien] = useState('');
  const [pais, setPais] = useState('VE');
  const [ciudad, setCiudad] = useState('');
  const [usuario, setUsuario] = useState('');
  // Host
  const [tipo, setTipo] = useState('');
  const [negocio, setNegocio] = useState('');
  const [rolNegocio, setRolNegocio] = useState('');
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(null);
  const [zona, setZona] = useState('');
  const [aforo, setAforo] = useState(4);
  const [entradas, setEntradas] = useState<string[]>([]);
  const [mostrar, setMostrar] = useState<string[]>([]);
  const [ambiente, setAmbiente] = useState('');
  const [instagram, setInstagram] = useState('');
  // Ambos
  const [nombre, setNombre] = useState('');
  const [canal, setCanal] = useState<Canal>('whatsapp');
  const [contacto, setContacto] = useState('');

  const ruta: Paso[] = useMemo(
    () =>
      rol === 'explorador'
        ? ['e-intereses', 'e-cuando', 'e-quien', 'e-donde', 'e-contacto', 'pase']
        : ['h-tipo', 'h-datos', tipo && tipo !== 'negocio' ? 'h-entradas' : 'h-lugar', 'h-mostrar', 'h-ambiente', 'h-contacto', 'pase'],
    [rol, tipo],
  );
  const PCT = rol === 'explorador' ? [15, 30, 45, 60, 80, 100] : [15, 30, 45, 60, 75, 90, 100];
  const idx = Math.max(0, ruta.indexOf(paso));
  const pct = PCT[idx] ?? 0;
  const tema = TEMA[paso];
  const codigo = rol === 'host' ? '58' : paisDe(pais)[2];
  const contactoOk = canal === 'whatsapp' ? telefonoValido(contacto, codigo) : contactoValido(canal, contacto);
  const telefonoCompleto = () => (codigo ? `+${codigo} ${contacto.trim()}` : contacto.trim());

  // La barra de progreso destella verde, amarillo y coral cada vez que carga, y el número cuenta
  const barra = useRef<HTMLDivElement>(null);
  const pctPrevio = useRef(0);
  const [pctVisto, setPctVisto] = useState(0);
  useEffect(() => {
    if (!abierto) return;
    const desde = pctPrevio.current;
    if (pct > desde && barra.current && !calma()) {
      const b = barra.current; b.classList.remove('boost'); void b.offsetWidth; b.classList.add('boost');
    }
    pctPrevio.current = pct;
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min((t - t0) / 500, 1); setPctVisto(Math.round(desde + (pct - desde) * k)); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pct, abierto]);

  // Abrir desde la landing
  useEffect(() => {
    const abrir = (e: Event) => {
      const r = (e as CustomEvent<Rol>).detail === 'host' ? 'host' : 'explorador';
      if (r !== rol || paso === 'pase') { setPaso(r === 'host' ? 'h-tipo' : 'e-intereses'); setNumero(0); }
      setRol(r);
      setError('');
      setAbierto(true);
    };
    window.addEventListener('hype:rol', abrir);
    return () => window.removeEventListener('hype:rol', abrir);
  }, [rol, paso]);

  // Al cerrar, la landing sabe si la persona terminó (para dejarla seguir al cierre)
  const cerrar = () => {
    setAbierto(false);
    window.dispatchEvent(new CustomEvent('hype:cerrado', { detail: { completo: paso === 'pase' } }));
  };

  useEffect(() => {
    document.body.classList.toggle('form-abierto', abierto);
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [abierto, paso]);

  const cuerpo = useRef<HTMLDivElement>(null);
  useEffect(() => { cuerpo.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); }, [paso, abierto]);

  const ir = (p: Paso, d: 1 | -1) => { setError(''); setDir(d); setPaso(p); };
  const atras = () => (idx === 0 || paso === 'pase' ? cerrar() : ir(ruta[idx - 1], -1));

  // Qué falta en cada paso (vacío = se puede seguir)
  const falta = (): string => {
    switch (paso) {
      case 'e-intereses': return Object.values(intereses).some((v) => v > 0) ? '' : 'Mueve al menos una barra.';
      case 'e-cuando': return cuando.length ? '' : 'Elige al menos una.';
      case 'e-quien': return quien ? '' : 'Elige una.';
      case 'e-donde': return ciudad.trim().length >= 2 ? '' : 'Escribe tu ciudad.';
      case 'h-tipo': return tipo ? '' : 'Elige una.';
      case 'h-datos':
        if (!negocio.trim()) return `Escribe el nombre de tu ${tipo === 'negocio' ? 'negocio' : tipo}.`;
        if (nombre.trim().length < 2) return 'Escribe tu nombre.';
        return rolNegocio ? '' : 'Elige tu rol.';
      case 'h-lugar': return '';
      case 'h-entradas': return entradas.length ? '' : 'Elige al menos una.';
      case 'h-mostrar': return mostrar.length ? '' : 'Elige al menos una.';
      case 'h-ambiente': return ambiente ? '' : 'Elige una.';
      case 'e-contacto':
      case 'h-contacto':
        if (nombre.trim().length < 2) return 'Escribe tu nombre.';
        if (!contactoOk) return canal === 'whatsapp' ? 'Revisa el número, faltan dígitos.' : 'Ese correo no parece completo.';
        return '';
      default: return '';
    }
  };
  const listo = falta() === '';

  // El botón se llena de rosa cuando el paso queda listo
  const cta = useRef<HTMLButtonElement>(null);
  const listoPrevio = useRef(listo);
  useEffect(() => {
    if (listo && !listoPrevio.current && cta.current && !calma()) {
      const b = cta.current; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit');
    }
    listoPrevio.current = listo;
  }, [listo, paso]);

  const enviar = async () => {
    setEnviando(true);
    setError('');
    const fuente = new URLSearchParams(location.search).get('utm_source') || new URLSearchParams(location.search).get('ref') || 'landing';
    const datos = {
      rol, nombre: nombre.trim(), canal, contacto: canal === 'whatsapp' ? telefonoCompleto() : contacto.trim(), fuente, website: hp,
      ...(rol === 'explorador'
        ? { intereses, cuando, con_quien: quien, pais: pais === 'XX' ? 'Otro' : paisDe(pais)[1], ciudad: ciudad.trim(), usuario: limpiarUsuario(usuario) }
        : {
            tipo_host: tipo, negocio: negocio.trim(), rol_negocio: rolNegocio, usuario: limpiarUsuario(instagram), mostrar, ambiente,
            ...(tipo === 'negocio' ? { lat: punto?.lat, lng: punto?.lng, zona: zona.trim(), aforo: AFORO[aforo] } : { entradas }),
          }),
    };
    try {
      if (MAQUETA) {
        await new Promise((r) => setTimeout(r, 700));
        setNumero(100 + Math.floor(Math.random() * 400));
      } else {
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'No pudimos guardar tu registro, intenta de nuevo en un momento.');
        setNumero(j.numero || 0);
      }
      ir('pase', 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar tu registro, intenta de nuevo en un momento.');
    } finally {
      setEnviando(false);
    }
  };

  const seguir = () => {
    const f = falta();
    if (f) return setError(f);
    if (paso === 'e-contacto' || paso === 'h-contacto') return enviar();
    if (paso === 'pase') return invitar();
    ir(ruta[idx + 1], 1);
  };

  const invitar = async () => {
    const url = location.origin + BASE + '/';
    const text = rol === 'explorador' ? 'Me anoté en Hype. Entra y arma planes conmigo.' : 'Nos anotamos en Hype. Súmate al staff.';
    try {
      if (navigator.share) { await navigator.share({ title: 'Hype', text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCompartido('Enlace copiado.');
    } catch { /* la persona canceló */ }
  };

  if (!abierto) return null;

  const boton = paso === 'pase' ? (rol === 'explorador' ? 'Invita a tu crew' : 'Invita a tu staff')
    : paso === 'e-contacto' || paso === 'h-contacto' ? (enviando ? 'Enviando' : 'Avísenme') : 'Seguir';
  const esContacto = paso === 'e-contacto' || paso === 'h-contacto';
  const nombreTipo = tipo === 'productora' ? 'productora' : tipo === 'ticketera' ? 'ticketera' : 'negocio';

  return (
    <div className={`pr pr-${tema}`} role="dialog" aria-modal="true" aria-label="Preregistro en Hype">
      <CiudadFondo avance={idx} />

      <header className="pr-header">
        <button type="button" className="pr-atras" onClick={atras} aria-label={idx === 0 || paso === 'pase' ? 'Cerrar' : 'Atrás'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <img className="pr-logo" src={`${BASE}/brand/${tema === 'c' ? 'hype-logo-tinta' : 'hype-logo'}.svg`} alt="Hype" width="32" height="18" />
        <span className="pr-pct" aria-hidden="true">{pctVisto}%</span>
        <div className="pr-barra" ref={barra} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso">
          <span style={{ width: `${pct}%` }} />
        </div>
      </header>

      <div className="pr-cuerpo" ref={cuerpo}>
        <div key={paso} className={`pr-paso ${dir === 1 ? 'adelante' : 'atras'}`}>
          {paso === 'e-intereses' && (
            <Paso titulo="¿Qué te llama?" sub="Mueve cada barra según cuánto te gusta">
              <div className="pr-barras">
                {INTERESES.map((i) => (
                  <Deslizador key={i.id} icono={i.id} label={i.label} valor={intereses[i.id]} texto={`${intereses[i.id]}%`}
                    min={0} max={100} paso={5} onChange={(v) => setIntereses((s) => ({ ...s, [i.id]: v }))} />
                ))}
              </div>
            </Paso>
          )}

          {paso === 'e-cuando' && (
            <Paso titulo="¿Cuándo sueles salir?" sub="Elige todas las que apliquen">
              <Grilla>{CUANDO.map((o) => <Opcion key={o.id} multi on={cuando.includes(o.id)} label={o.label} onClick={() => setCuando((x) => toggle(x, o.id))} />)}</Grilla>
            </Paso>
          )}

          {paso === 'e-quien' && (
            <Paso titulo="¿Con quién sales más?" sub="Elige una">
              <Grilla radio>{CON_QUIEN.map((o) => <Opcion key={o.id} on={quien === o.id} label={o.label} onClick={() => setQuien(o.id)} />)}</Grilla>
            </Paso>
          )}

          {paso === 'e-donde' && (
            <Paso titulo="¿Desde dónde te unes?" sub="Así sabremos cuándo llega Hype a tu ciudad">
              <div className="pr-pila">
                <SelectorPais valor={pais} onChange={(c) => { setPais(c); if (canal === 'whatsapp') setContacto(''); }} />
                <Campo label="Ciudad" valor={ciudad} onChange={setCiudad} autoComplete="address-level2" />
              </div>
            </Paso>
          )}

          {paso === 'h-tipo' && (
            <Paso titulo="¿Qué tipo de host eres?" sub="Elige una">
              <Filas opciones={TIPOS_HOST} valor={tipo} onChange={setTipo} />
            </Paso>
          )}

          {paso === 'h-datos' && (
            <Paso titulo={`Cuéntanos de tu ${nombreTipo}`}>
              <div className="pr-pila">
                <Campo label={`Nombre ${tipo === 'negocio' ? 'del negocio' : `de la ${tipo}`}`} valor={negocio} onChange={setNegocio} autoComplete="organization" />
                <Campo label="Tu nombre" valor={nombre} onChange={setNombre} autoComplete="given-name" />
              </div>
              <p className="pr-label">Tu rol</p>
              <Grilla radio>{ROLES_NEGOCIO.map((o) => <Opcion key={o.id} on={rolNegocio === o.id} label={o.label} onClick={() => setRolNegocio(o.id)} />)}</Grilla>
            </Paso>
          )}

          {paso === 'h-lugar' && (
            <Paso titulo="¿Dónde queda?" sub="Busca la zona y mueve el mapa hasta tu puerta">
              <Suspense fallback={<div className="pr-mapa-caja" />}>
                <MapaPin onChange={setPunto} onZona={setZona} />
              </Suspense>
              <div className="pr-aforo">
                <Deslizador icono="aforo" label="¿Cuánta gente cabe?" valor={aforo} min={0} max={AFORO.length - 1} paso={1}
                  texto={aforo === AFORO.length - 1 ? `${AFORO[aforo]} o más` : `${AFORO[aforo]} personas`} onChange={setAforo} />
              </div>
            </Paso>
          )}

          {paso === 'h-entradas' && (
            <Paso titulo="¿Dónde vendes tus entradas?" sub="Elige todas las que apliquen">
              <Grilla>{ENTRADAS.map((o) => <Opcion key={o.id} multi on={entradas.includes(o.id)} label={o.label} onClick={() => setEntradas((x) => toggle(x, o.id))} />)}</Grilla>
            </Paso>
          )}

          {paso === 'h-mostrar' && (
            <Paso titulo="¿Qué te gustaría mostrar?" sub="Elige todas las que apliquen">
              <Grilla>{MOSTRAR.map((o) => <Opcion key={o.id} multi on={mostrar.includes(o.id)} label={o.label} onClick={() => setMostrar((x) => toggle(x, o.id))} />)}</Grilla>
            </Paso>
          )}

          {paso === 'h-ambiente' && (
            <Paso titulo="¿Tu equipo podría marcar el ambiente?" sub="Con un toque, desde el negocio">
              <Filas opciones={AMBIENTE} valor={ambiente} onChange={setAmbiente} />
            </Paso>
          )}

          {esContacto && (
            <Paso titulo="¿Cómo te avisamos?" sub="Solo te escribimos cuando Hype esté listo">
              <div className="pr-pila">
                {rol === 'explorador' && <Campo label="Tu nombre" valor={nombre} onChange={setNombre} autoComplete="given-name" />}
                <Grilla radio>
                  <Opcion icono="chat" on={canal === 'whatsapp'} label="WhatsApp" onClick={() => { setCanal('whatsapp'); setContacto(''); }} />
                  <Opcion icono="mail" on={canal === 'correo'} label="Correo" onClick={() => { setCanal('correo'); setContacto(''); }} />
                </Grilla>
                <Campo key={canal + codigo} label={canal === 'whatsapp' ? 'WhatsApp' : 'Correo'} valor={contacto}
                  onChange={(v) => setContacto(canal === 'whatsapp' ? formatearTelefono(v, codigo) : v)}
                  tipo={canal === 'whatsapp' ? 'tel' : 'email'} autoComplete={canal === 'whatsapp' ? (codigo ? 'tel-national' : 'tel') : 'email'}
                  prefijo={canal === 'whatsapp' && codigo ? `+${codigo}` : undefined}
                  placeholder={canal === 'whatsapp' ? (codigo === '58' ? '412 555 0123' : codigo ? 'Tu número' : '+44 7700 900123') : ''}
                  ok={contactoOk} />
                {rol === 'explorador'
                  ? <Campo label="@ que te gustaría, opcional" valor={usuario} onChange={(v) => setUsuario(limpiarUsuario(v))} soloPlaceholder />
                  : <Campo label="Instagram del negocio, opcional" valor={instagram} onChange={(v) => setInstagram(limpiarUsuario(v))} soloPlaceholder />}
                <input className="pr-hp" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} aria-hidden="true" name="website" />
              </div>
            </Paso>
          )}

          {paso === 'pase' && (
            <Paso titulo={`Listo, ${nombre.trim().split(/\s+/)[0]}`} sub="Te escribimos antes del lanzamiento.">
              <Pase
                rol={rol}
                titulo={rol === 'explorador' ? nombre.trim() : negocio.trim()}
                linea1={rol === 'explorador'
                  ? (usuario ? `@${usuario}, por confirmar` : `Desde ${ciudad.trim()}`)
                  : [nombre.trim().split(/\s+/)[0], ROLES_NEGOCIO.find((r) => r.id === rolNegocio)?.corto].filter(Boolean).join(', ')}
                linea2={rol === 'explorador'
                  ? (() => {
                      const top = INTERESES.filter((i) => intereses[i.id] > 0).sort((a, b) => intereses[b.id] - intereses[a.id]).slice(0, 3).map((i) => i.corto);
                      const t = lista(top);
                      return t.charAt(0).toUpperCase() + t.slice(1);
                    })()
                  : `${TIPOS_HOST.find((t) => t.id === tipo)?.label ?? 'Host'}${mostrar.length ? ` con ${lista(MOSTRAR.filter((m) => mostrar.includes(m.id)).slice(0, 2).map((m) => m.corto))}` : ''}`}
                numero={numero}
                activo={paso === 'pase'}
              />
              {compartido && <p className="pr-nota">{compartido}</p>}
            </Paso>
          )}
        </div>
      </div>

      <footer className="pr-pie">
        {esContacto && <p className="pr-legal">Al tocar Avísenme aceptas que Hype<br />te escriba sobre el lanzamiento.</p>}
        {error && <p className="pr-error" role="alert">{error}</p>}
        <button type="button" ref={cta} className={`pr-cta${listo ? '' : ' apagado'}`} onClick={seguir} disabled={enviando} aria-disabled={!listo}>
          {boton}
        </button>
      </footer>
    </div>
  );
}

/* ---------- Piezas ---------- */

function Paso({ titulo, sub, children }: { titulo: string; sub?: string; children: ReactNode }) {
  return (
    <>
      <h2 className="pr-titulo" tabIndex={-1}>{titulo}</h2>
      {sub && <p className="pr-sub">{sub}</p>}
      <div className="pr-contenido">{children}</div>
    </>
  );
}

function Grilla({ children, radio }: { children: ReactNode; radio?: boolean }) {
  return <div className="pr-grilla" role={radio ? 'radiogroup' : 'group'}>{children}</div>;
}

function Opcion({ on, label, onClick, multi, icono }: { on: boolean; label: string; onClick: () => void; multi?: boolean; icono?: string }) {
  return (
    <button type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} className={`pr-opcion${on ? ' on' : ''}${icono ? ' con-icono' : ''}`} onClick={onClick}>
      {icono
        ? <span className="pr-opcion-ico"><Icono n={icono} s={18} /></span>
        : <span className="pr-check" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M6 10.4l2.6 2.6L14 7.6" /></svg></span>}
      {label}
    </button>
  );
}

function Filas({ opciones, valor, onChange }: { opciones: readonly { id: string; label: string; desc: string }[]; valor: string; onChange: (v: string) => void }) {
  return (
    <div className="pr-filas" role="radiogroup">
      {opciones.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={valor === o.id} className={`pr-fila${valor === o.id ? ' on' : ''}`} onClick={() => onChange(o.id)}>
          <span><b>{o.label}</b><small>{o.desc}</small></span>
          <i aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

function Campo({ label, valor, onChange, tipo = 'text', autoComplete = 'off', soloPlaceholder, ok, prefijo, placeholder }: {
  label: string; valor: string; onChange: (v: string) => void; tipo?: string; autoComplete?: string; soloPlaceholder?: boolean; ok?: boolean;
  prefijo?: string; placeholder?: string;
}) {
  return (
    <label className={`pr-campo${valor ? ' lleno' : ''}${soloPlaceholder && !valor ? ' solo' : ''}${ok ? ' ok' : ''}${prefijo ? ' con-prefijo' : ''}`}
      style={prefijo ? { ['--pre' as string]: `${prefijo.length * 8.6}px` } : undefined}>
      {(!soloPlaceholder || valor) && <span>{label}</span>}
      {prefijo && <b className="pr-prefijo" aria-hidden="true">{prefijo}</b>}
      <input type={tipo} value={valor} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete}
        inputMode={tipo === 'tel' ? 'tel' : tipo === 'email' ? 'email' : undefined}
        autoCapitalize={tipo === 'text' && !soloPlaceholder ? 'words' : 'none'} spellCheck={false}
        placeholder={soloPlaceholder ? label : placeholder ?? ''} aria-label={prefijo ? `${label}, ${prefijo}` : label} />
      {ok && <svg className="pr-ok" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 10.4l2.6 2.6L14 7.6" /></svg>}
    </label>
  );
}

/* Selector de país propio (v37): bandera, cristal con blur, se superpone sin mover nada,
   lo que no cabe se funde y el scroll es una línea fina con un punto rosa */
function SelectorPais({ valor, onChange }: { valor: string; onChange: (c: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const punto = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const [, nombre] = paisDe(valor);

  const moverPunto = () => {
    const l = lista.current, d = punto.current;
    if (!l || !d) return;
    const k = l.scrollTop / Math.max(1, l.scrollHeight - l.clientHeight);
    d.style.top = `calc((100% - 10px) * ${k})`;
    l.classList.toggle('mt', l.scrollTop > 2);
    l.classList.toggle('mb', l.scrollTop < l.scrollHeight - l.clientHeight - 2);
  };

  useEffect(() => {
    if (!abierto) return;
    lista.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    moverPunto();
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto]);

  const teclas = (e: TeclaReact) => {
    if (!abierto) return;
    if (e.key === 'Escape') { e.stopPropagation(); setAbierto(false); boton.current?.focus(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const o = [...(lista.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
      const i = o.indexOf(document.activeElement as HTMLButtonElement);
      (o[e.key === 'ArrowDown' ? Math.min(i + 1, o.length - 1) : Math.max(i - 1, 0)] ?? o[0])?.focus();
    }
  };

  return (
    <div className="pr-pais" ref={caja} onKeyDown={teclas}>
      <button type="button" ref={boton} className={`pr-campo pr-pais-boton${abierto ? ' abierto' : ''}`} aria-haspopup="listbox" aria-expanded={abierto}
        aria-label={`País: ${nombre}`} onClick={() => setAbierto((a) => !a)}>
        <Bandera c={valor} /><span>{nombre}</span><Icono n="flecha" s={18} className="pr-pais-flecha" />
      </button>
      {abierto && (
        <div className="pr-pais-cristal">
          <div className="pr-pais-lista" role="listbox" aria-label="País" ref={lista} onScroll={moverPunto}>
            {PAISES.map(([c, n, k]) => (
              <button key={c} type="button" role="option" aria-selected={valor === c}
                onClick={() => { onChange(c); setAbierto(false); boton.current?.focus(); }}>
                <span className="pr-pais-n"><Bandera c={c} /><span>{n}</span></span><em>{k ? `+${k}` : ''}</em>
              </button>
            ))}
          </div>
          <span className="pr-pais-riel" aria-hidden="true"><i ref={punto} /></span>
        </div>
      )}
    </div>
  );
}

/* Barras del v37: tocar posiciona, arrastrar ajusta con la manito rosa (el scroll vertical sigue libre),
   vibran cada 25 % y el ícono salta al llegar al 100 % */
function Deslizador({ label, icono, valor, texto, min, max, paso, onChange }: {
  label: string; icono?: string; valor: number; texto: string; min: number; max: number; paso: number; onChange: (v: number) => void;
}) {
  const p = ((valor - min) / (max - min)) * 100;
  const pista = useRef<HTMLDivElement>(null);
  const toque = useRef<{ x0: number; y0: number; id: number; drag: boolean } | null>(null);
  const [arrastra, setArrastra] = useState(false);
  const [salto, setSalto] = useState(0);

  const poner = (v: number) => {
    v = Math.max(min, Math.min(max, Math.round((v - min) / paso) * paso + min));
    if (v === valor) return;
    const pv = ((v - min) / (max - min)) * 100;
    if (Math.floor(pv / 25) !== Math.floor(p / 25) && navigator.vibrate && !calma()) navigator.vibrate(pv === 100 ? 14 : 7);
    if (v === max) setSalto((n) => n + 1);
    onChange(v);
  };
  const desdeX = (x: number) => {
    const r = pista.current!.getBoundingClientRect();
    return min + ((x - r.left - 8) / (r.width - 16)) * (max - min);
  };
  const tecla = (e: TeclaReact) => {
    const k = Math.max(paso, (max - min) / 10);
    const d = ({ ArrowRight: k, ArrowUp: k, ArrowLeft: -k, ArrowDown: -k } as Record<string, number>)[e.key];
    if (d) { e.preventDefault(); poner(valor + d); }
    else if (e.key === 'Home') { e.preventDefault(); poner(min); }
    else if (e.key === 'End') { e.preventDefault(); poner(max); }
  };

  return (
    <div className={`pr-sl${valor > min ? ' on' : ''}${arrastra ? ' drag' : ''}`} role="slider" tabIndex={0} aria-label={label}
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={valor} aria-valuetext={texto} onKeyDown={tecla}
      onPointerDown={(e) => { toque.current = { x0: e.clientX, y0: e.clientY, id: e.pointerId, drag: false }; }}
      onPointerMove={(e) => {
        const t = toque.current;
        if (!t || e.pointerId !== t.id) return;
        const dx = e.clientX - t.x0, dy = e.clientY - t.y0;
        if (!t.drag && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
          t.drag = true; setArrastra(true);
          try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* sin captura */ }
        }
        if (t.drag) { e.preventDefault(); poner(desdeX(e.clientX)); }
      }}
      onPointerUp={(e) => {
        const t = toque.current;
        if (t && e.pointerId === t.id && !t.drag && Math.abs(e.clientY - t.y0) < 8) poner(desdeX(e.clientX));
        toque.current = null; setArrastra(false);
      }}
      onPointerCancel={() => { toque.current = null; setArrastra(false); }}>
      <div className="pr-sl-lab">
        {icono && <Icono key={salto} n={icono} className={salto ? 'pop' : ''} />}
        <span>{label}</span>
        <span className="pr-dato">{texto}</span>
      </div>
      <div className="pr-sl-pista" ref={pista} style={{ ['--v' as string]: p }}><i /><b /></div>
    </div>
  );
}

/* Pase (v36/v37): se traza su borde rosa con muescas, un pulso traslúcido recorre la pantalla,
   se revela de desenfocado a nítido, cromado iridiscente lento y se inclina con mouse o giroscopio */
function Pase({ rol, titulo, linea1, linea2, numero, activo }: { rol: Rol; titulo: string; linea1: string; linea2: string; numero: number; activo: boolean }) {
  const marco = useRef<HTMLDivElement>(null);
  const trazo = useRef<SVGSVGElement>(null);
  const pase = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pr = marco.current, tr = trazo.current, pa = pase.current;
    if (!pr || !tr || !pa || !activo) return;
    const w = pr.offsetWidth, h = pr.offsetHeight, r = 20, n = w - 64, k = 9;
    tr.setAttribute('width', String(w)); tr.setAttribute('height', String(h));
    const d = `M${r} 0H${n - k}A${k} ${k} 0 0 0 ${n + k} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${n + k}A${k} ${k} 0 0 0 ${n - k} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
    const path = tr.querySelector('path')!;
    path.setAttribute('d', d);
    tr.style.setProperty('--len', String(Math.ceil(path.getTotalLength())));
    if (calma()) return;

    const timers: number[] = [];
    timers.push(window.setTimeout(() => {
      const b = pa.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const size = 2 * Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
      const raiz = pr.closest('.pr');
      [0, 220].forEach((t) => timers.push(window.setTimeout(() => {
        const o = document.createElement('i');
        o.className = 'pr-onda';
        o.style.cssText = `left:${cx}px;top:${cy}px;--s:${size}px`;
        raiz?.append(o);
        timers.push(window.setTimeout(() => o.remove(), 1600));
      }, t)));
    }, 900));

    const inclinar = (nx: number, ny: number) => {
      nx = Math.max(-1, Math.min(1, nx)); ny = Math.max(-1, Math.min(1, ny));
      pa.style.setProperty('--ry', (nx * 7).toFixed(2) + 'deg');
      pa.style.setProperty('--rx', (-ny * 7).toFixed(2) + 'deg');
    };
    const mouse = (e: PointerEvent) => {
      const b = pa.getBoundingClientRect();
      inclinar((e.clientX - b.left - b.width / 2) / (b.width / 1.4), (e.clientY - b.top - b.height / 2) / (b.height * 1.6));
    };
    const salir = () => inclinar(0, 0);
    const giro = (e: DeviceOrientationEvent) => { if (e.gamma != null && e.beta != null) inclinar(e.gamma / 25, (e.beta - 45) / 30); };
    document.addEventListener('pointermove', mouse);
    document.documentElement.addEventListener('pointerleave', salir);
    addEventListener('deviceorientation', giro);
    return () => {
      timers.forEach(clearTimeout);
      document.removeEventListener('pointermove', mouse);
      document.documentElement.removeEventListener('pointerleave', salir);
      removeEventListener('deviceorientation', giro);
    };
  }, [activo]);

  return (
    <div className="pr-pase-marco" ref={marco}>
      <svg className="pr-pase-trazo" ref={trazo} aria-hidden="true"><path /></svg>
      <div className="pr-pase" ref={pase}>
        <span className="pr-pase-brillo" aria-hidden="true" />
        <div className="pr-pase-izq">
          <div className="pr-pase-top">
            <img src={`${BASE}/brand/hype-logo-tinta.svg`} alt="" width="29" height="16" />
            <span className="pr-pase-rol">{rol === 'explorador' ? 'Explorador' : 'Host'}</span>
          </div>
          <p className="pr-pase-nombre">{titulo}</p>
          <p className="pr-pase-l1">{linea1}</p>
          <p className="pr-pase-l2">{linea2}</p>
          <p className="pr-pase-num">Registro N° {String(numero).padStart(6, '0')}</p>
        </div>
        <span className="pr-pase-corte" aria-hidden="true" />
        <span className="pr-pase-anio">2027</span>
      </div>
    </div>
  );
}

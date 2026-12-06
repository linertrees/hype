import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type KeyboardEvent as TeclaReact } from 'react';
import {
  AFORO, AMBIENTE, CON_QUIEN, CUANDO, ENTRADAS, INTERESES, MOSTRAR, ROLES_NEGOCIO, TIPOS_HOST,
  contactoValido, limpiarUsuario, type Canal, type Rol,
} from '../lib/preregistro';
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

// Íconos de línea rosa de las barras (trazo 1.8, sin rellenos)
const ICONOS: Record<string, string> = {
  conciertos: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  bares: '<path d="M5 4h14l-7 8z"/><path d="M12 12v8M8 20h8"/>',
  'aire-libre': '<path d="M3 20l6-10 4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>',
  deportes: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>',
  cultura: '<path d="M3 9l9-5 9 5"/><path d="M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',
  religion: '<path d="M8 21h8M10 21V11h4v10"/><path d="M12 8c-1.3-1-1.3-2.7 0-4.2 1.3 1.5 1.3 3.2 0 4.2z"/>',
  causas: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
  aforo: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14a5 5 0 0 1 5 6"/>',
};
const Icono = ({ n }: { n: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONOS[n] }} />
);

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
  const [acepta, setAcepta] = useState(false);

  // Explorador
  const [intereses, setIntereses] = useState<Record<string, number>>(() => Object.fromEntries(INTERESES.map((i) => [i.id, 0])));
  const [cuando, setCuando] = useState<string[]>([]);
  const [quien, setQuien] = useState('');
  const [pais, setPais] = useState('Venezuela');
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

  // Linterna: en escritorio el cursor ilumina la retícula con una luz tenue
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = raiz.current;
    if (!abierto || !el || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mover = (e: PointerEvent) => {
      el.style.setProperty('--lx', `${e.clientX}px`);
      el.style.setProperty('--ly', `${e.clientY}px`);
      el.classList.add('con-luz');
    };
    const salir = () => el.classList.remove('con-luz');
    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerleave', salir);
    return () => { el.removeEventListener('pointermove', mover); el.removeEventListener('pointerleave', salir); };
  }, [abierto]);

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
        if (!contactoValido(canal, contacto)) return canal === 'whatsapp' ? 'Revisa el número, faltan dígitos.' : 'Ese correo no parece completo.';
        if (!acepta) return 'Para seguir, acepta la Política de privacidad.';
        return '';
      default: return '';
    }
  };
  const listo = falta() === '';

  const enviar = async () => {
    setEnviando(true);
    setError('');
    const fuente = new URLSearchParams(location.search).get('utm_source') || new URLSearchParams(location.search).get('ref') || 'landing';
    const datos = {
      rol, nombre: nombre.trim(), canal, contacto: contacto.trim(), fuente, website: hp, acepta,
      ...(rol === 'explorador'
        ? { intereses, cuando, con_quien: quien, pais: pais.trim(), ciudad: ciudad.trim(), usuario: limpiarUsuario(usuario) }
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
    <div ref={raiz} className={`pr pr-${tema}`} role="dialog" aria-modal="true" aria-label="Preregistro en Hype">
      <div className="pr-reticula" aria-hidden="true" />
      <div className="pr-velo" aria-hidden="true" />
      <div className="pr-luz" aria-hidden="true" />

      <header className="pr-header">
        <button type="button" className="pr-atras" onClick={atras} aria-label={idx === 0 || paso === 'pase' ? 'Cerrar' : 'Atrás'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <img className="pr-logo" src={`${BASE}/brand/${tema === 'c' ? 'hype-logo-tinta' : 'hype-logo'}.svg`} alt="Hype" width="32" height="18" />
        <span className="pr-pct" aria-hidden="true">{pct}%</span>
        <div className="pr-barra" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso">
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
                <Campo label="País" valor={pais} onChange={setPais} autoComplete="country-name" />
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
                  <Opcion on={canal === 'whatsapp'} label="WhatsApp" onClick={() => { setCanal('whatsapp'); setContacto(''); }} />
                  <Opcion on={canal === 'correo'} label="Correo" onClick={() => { setCanal('correo'); setContacto(''); }} />
                </Grilla>
                <Campo key={canal} label={canal === 'whatsapp' ? 'WhatsApp' : 'Correo'} valor={contacto} onChange={setContacto}
                  tipo={canal === 'whatsapp' ? 'tel' : 'email'} autoComplete={canal === 'whatsapp' ? 'tel' : 'email'}
                  ok={contactoValido(canal, contacto)} />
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
              />
              {compartido && <p className="pr-nota">{compartido}</p>}
            </Paso>
          )}
        </div>
      </div>

      <footer className="pr-pie">
        {esContacto && (
          <div className={`pr-acepto${acepta ? ' on' : ''}`}>
            <button type="button" role="checkbox" aria-checked={acepta} aria-labelledby="pr-acepto-txt" className="pr-check"
              onClick={() => { setAcepta(!acepta); setError(''); }}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 10.4l2.6 2.6L14 7.6" /></svg>
            </button>
            <span id="pr-acepto-txt" onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) { setAcepta(!acepta); setError(''); } }}>
              Acepto la <a href={`${BASE}/privacidad`} target="_blank" rel="noopener">Política de privacidad</a> y
              los <a href={`${BASE}/terminos`} target="_blank" rel="noopener">Términos</a>. Hype solo te escribirá sobre el lanzamiento.
            </span>
          </div>
        )}
        {error && <p className="pr-error" role="alert">{error}</p>}
        <button type="button" className={`pr-cta${listo ? '' : ' apagado'}`} onClick={seguir} disabled={enviando} aria-disabled={!listo}>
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

function Opcion({ on, label, onClick, multi }: { on: boolean; label: string; onClick: () => void; multi?: boolean }) {
  return (
    <button type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} className={`pr-opcion${on ? ' on' : ''}`} onClick={onClick}>
      <span className="pr-check" aria-hidden="true">
        <svg viewBox="0 0 20 20"><path d="M6 10.4l2.6 2.6L14 7.6" /></svg>
      </span>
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

function Campo({ label, valor, onChange, tipo = 'text', autoComplete = 'off', soloPlaceholder, ok }: {
  label: string; valor: string; onChange: (v: string) => void; tipo?: string; autoComplete?: string; soloPlaceholder?: boolean; ok?: boolean;
}) {
  return (
    <label className={`pr-campo${valor ? ' lleno' : ''}${soloPlaceholder && !valor ? ' solo' : ''}${ok ? ' ok' : ''}`}>
      {(!soloPlaceholder || valor) && <span>{label}</span>}
      <input type={tipo} value={valor} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete}
        inputMode={tipo === 'tel' ? 'tel' : tipo === 'email' ? 'email' : undefined}
        autoCapitalize={tipo === 'text' && !soloPlaceholder ? 'words' : 'none'} spellCheck={false}
        placeholder={soloPlaceholder ? label : tipo === 'tel' ? '0412 555 0123' : ''} aria-label={label} />
      {ok && <svg className="pr-ok" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 10.4l2.6 2.6L14 7.6" /></svg>}
    </label>
  );
}

/* Barras propias: tocar posiciona y arrastrar ajusta con la manito rosa; el scroll vertical sigue libre */
function Deslizador({ label, icono, valor, texto, min, max, paso, onChange }: {
  label: string; icono?: string; valor: number; texto: string; min: number; max: number; paso: number; onChange: (v: number) => void;
}) {
  const p = ((valor - min) / (max - min)) * 100;
  const pista = useRef<HTMLDivElement>(null);
  const toque = useRef<{ x0: number; y0: number; id: number; drag: boolean } | null>(null);
  const [arrastra, setArrastra] = useState(false);

  const poner = (v: number) => {
    v = Math.max(min, Math.min(max, Math.round((v - min) / paso) * paso + min));
    if (v !== valor) onChange(v);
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
      <span className="pr-desliza-top">
        {icono && <Icono n={icono} />}
        <span>{label}</span>
        <span className="pr-dato">{texto}</span>
      </span>
      <div className="pr-sl-pista" ref={pista} style={{ ['--v' as string]: p }}><i /><b /></div>
    </div>
  );
}

function Pase({ rol, titulo, linea1, linea2, numero }: { rol: Rol; titulo: string; linea1: string; linea2: string; numero: number }) {
  return (
    <div className="pr-pase">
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
  );
}

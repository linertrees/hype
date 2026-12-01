import { useState } from 'react';

type Tipo = 'natural' | 'host';
type Estado = 'idle' | 'enviando' | 'ok' | 'error';

const ZONAS = ['Las Mercedes', 'Chacao / El Rosal', 'Altamira / Los Palos Grandes', 'Chacaíto / Sabana Grande', 'La Castellana', 'El Hatillo', 'Otra zona'];
const MAQUETA = import.meta.env.PUBLIC_MAQUETA === true || import.meta.env.PUBLIC_MAQUETA === 'true';

/**
 * Formulario base de pre-registro. Campos y diseño definitivos se cierran en el wireframe.
 * Persona natural vs Host (persona jurídica) según decisión de Gustavo (2026-12-01).
 */
export default function RegistroForm() {
  const [tipo, setTipo] = useState<Tipo>('natural');
  const [estado, setEstado] = useState<Estado>('idle');
  const [mensaje, setMensaje] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    if (MAQUETA) {
      setEstado('ok');
      setMensaje('Modo maqueta: el registro no se guardó.');
      return;
    }
    setEstado('enviando');
    try {
      const res = await fetch('/api/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, tipo }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'No pudimos guardar tu registro.');
      setEstado('ok');
      setMensaje('¡Listo! Estás en la lista de espera de Hype.');
    } catch (err) {
      setEstado('error');
      setMensaje(err instanceof Error ? err.message : 'Intenta de nuevo en un momento.');
    }
  }

  if (estado === 'ok') return <p role="status">{mensaje}</p>;

  return (
    <form onSubmit={onSubmit} noValidate>
      <fieldset>
        <legend>Me registro como</legend>
        <label><input type="radio" name="_tipo" checked={tipo === 'natural'} onChange={() => setTipo('natural')} /> Persona natural</label>
        <label><input type="radio" name="_tipo" checked={tipo === 'host'} onChange={() => setTipo('host')} /> Host (local o empresa)</label>
      </fieldset>

      {tipo === 'host' && (
        <>
          <label>Razón social o nombre del local <input name="empresa" required /></label>
          <label>RIF (opcional) <input name="rif" placeholder="J-12345678-9" /></label>
        </>
      )}
      <label>{tipo === 'host' ? 'Persona de contacto' : 'Nombre'} <input name="nombre" required autoComplete="name" /></label>
      <label>Correo <input name="email" type="email" required autoComplete="email" /></label>
      <label>WhatsApp (opcional) <input name="whatsapp" type="tel" autoComplete="tel" /></label>
      <label>Zona
        <select name="zona" required defaultValue="">
          <option value="" disabled>Elige una zona</option>
          {ZONAS.map((z) => <option key={z}>{z}</option>)}
        </select>
      </label>
      {/* Honeypot anti-spam: los humanos no lo ven */}
      <input name="website" tabIndex={-1} autoComplete="off" style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true" />
      <label><input type="checkbox" name="consentimiento" value="1" required /> Acepto que Hype me contacte sobre el lanzamiento.</label>
      {estado === 'error' && <p role="alert">{mensaje}</p>}
      <button type="submit" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Guardando…' : 'Quiero entrar'}</button>
    </form>
  );
}

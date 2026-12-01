import Icono from './Icono';

/**
 * Selector de canal de contacto: la persona elige uno y lo escribe.
 * Validación en vivo según el canal.
 */
export type Canal = 'whatsapp' | 'correo' | 'instagram' | 'tiktok';
export type ValorContacto = { canal: Canal; valor: string };

export const CANALES: { id: Canal; label: string; placeholder: string; inputMode: 'tel' | 'email' | 'text'; type: string }[] = [
  { id: 'whatsapp', label: 'WhatsApp', placeholder: '0414 123 4567', inputMode: 'tel', type: 'tel' },
  { id: 'correo', label: 'Correo', placeholder: 'tu@correo.com', inputMode: 'email', type: 'email' },
  { id: 'instagram', label: 'Instagram', placeholder: '@tuusuario', inputMode: 'text', type: 'text' },
  { id: 'tiktok', label: 'TikTok', placeholder: '@tuusuario', inputMode: 'text', type: 'text' },
];

export function contactoValido({ canal, valor }: ValorContacto) {
  const v = valor.trim();
  if (canal === 'whatsapp') return /^\+?[\d\s-]{10,16}$/.test(v) && v.replace(/\D/g, '').length >= 10;
  if (canal === 'correo') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  return /^@?[a-zA-Z0-9._]{2,30}$/.test(v);
}

export function mensajeContacto(canal: Canal) {
  return {
    whatsapp: 'Revisa el número, faltan dígitos',
    correo: 'Ese correo no parece completo',
    instagram: 'Escribe solo tu usuario de Instagram',
    tiktok: 'Escribe solo tu usuario de TikTok',
  }[canal];
}

export default function Contacto({ value, onChange, label = '¿Cómo te contactamos?', id = 'c', error = '' }: {
  value: ValorContacto; onChange: (v: ValorContacto) => void; label?: string; id?: string; error?: string;
}) {
  const actual = CANALES.find((c) => c.id === value.canal)!;
  const ok = value.valor.trim() !== '' && contactoValido(value);
  const mal = !ok && (value.valor.trim().length > 3 || !!error);
  return (
    <fieldset className="hf-fs">
      <legend>{label}</legend>
      <div className="hf-seg" role="radiogroup" aria-label="Canal de contacto">
        {CANALES.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={value.canal === c.id}
            className={value.canal === c.id ? 'on' : ''} onClick={() => onChange({ canal: c.id, valor: '' })}>
            <Icono n={c.id} size={20} /><span>{c.label}</span>
          </button>
        ))}
      </div>
      <span className={`hf-field${ok ? ' ok' : ''}${mal ? ' bad' : ''}`}>
        <input id={`${id}-valor`} aria-invalid={mal} aria-label={actual.label} type={actual.type} inputMode={actual.inputMode}
          autoComplete={value.canal === 'correo' ? 'email' : value.canal === 'whatsapp' ? 'tel' : 'off'}
          autoCapitalize="none" autoCorrect="off" spellCheck={false}
          placeholder={actual.placeholder} value={value.valor} onChange={(e) => onChange({ ...value, valor: e.target.value })} />
        <i aria-hidden="true">{ok ? '✓' : ''}</i>
      </span>
      {mal && <small className="hf-hint-bad" role={error ? 'alert' : undefined}>{error || mensajeContacto(value.canal)}</small>}
    </fieldset>
  );
}

import type { ReactNode } from 'react';

/**
 * Íconos de línea propios (sin librerías): 24x24, trazo 1.75, heredan el color del texto
 */
const P: Record<string, ReactNode> = {
  explorar: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  organizar: <><path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" /><path d="M14 7v10" strokeDasharray="2 2" /></>,
  conciertos: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  activismo: <><path d="M3 10v4h3l8 4V6l-8 4z" /><path d="M18 9a4 4 0 0 1 0 6" /></>,
  'aire-libre': <><path d="M2.5 19l6.5-10 4 6 2.5-3.5 6 7.5z" /><circle cx="17" cy="5.5" r="2" /></>,
  torneos: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7" /></>,
  lanzamientos: <><path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z" /><path d="M19 15v5M16.5 17.5h5" /></>,
  whatsapp: <><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" /></>,
  correo: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" /></>,
  instagram: <><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></>,
  tiktok: <><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 4a4.5 4.5 0 0 0 4.5 4.5" /></>,
  crew: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19a6 6 0 0 1 12 0" /><circle cx="17" cy="9" r="2.4" /><path d="M16.5 14a4.5 4.5 0 0 1 4.5 5" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  ubicar: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
  fuego: <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.4-5.4 3.8-7.8.5 1.7 1.4 2.8 2.6 3.4C12 7.4 13.1 5 15.2 3c.2 3.1 3.3 5.4 3.3 10.2C18.5 17.9 15.9 21 12 21z" fill="currentColor" stroke="none" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  atras: <path d="M19 12H5M11 6l-6 6 6 6" />,
  campana: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
};

export default function Icono({ n, size = 22 }: { n: string; size?: number }) {
  return (
    <svg className="hf-ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {P[n]}
    </svg>
  );
}

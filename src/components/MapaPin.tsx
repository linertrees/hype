import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

/**
 * Mapa para ubicar el negocio (OpenStreetMap + Leaflet, sin API key ni costo).
 * El Punto Hype queda fijo al centro: se mueve el mapa hasta la puerta.
 * La búsqueda de zona usa Nominatim (gratis, uso bajo).
 */
export type Punto = { lat: number; lng: number };
const INICIO: Punto = { lat: 10.4917, lng: -66.8538 }; // solo referencia inicial, el usuario lo mueve

export default function MapaPin({ onChange, onZona }: { onChange: (p: Punto) => void; onZona: (z: string) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<import('leaflet').Map | null>(null);
  const [zona, setZona] = useState('');
  const [aviso, setAviso] = useState('');
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    let vivo = true;
    import('leaflet').then((L) => {
      if (!vivo || !caja.current || mapa.current) return;
      const m = L.map(caja.current, { zoomControl: false, attributionControl: true }).setView([INICIO.lat, INICIO.lng], 14);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      m.on('moveend', () => {
        const c = m.getCenter();
        onChange({ lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) });
      });
      mapa.current = m;
      window.setTimeout(() => m.invalidateSize(), 60);
    });
    return () => {
      vivo = false;
      mapa.current?.remove();
      mapa.current = null;
    };
  }, []);

  const buscar = async () => {
    const q = zona.trim();
    if (q.length < 3) return;
    setBuscando(true);
    setAviso('');
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=es&q=${encodeURIComponent(q)}`);
      const [hit] = (await r.json()) as { lat: string; lon: string }[];
      if (!hit) setAviso('No encontramos esa zona, prueba con otra referencia.');
      else mapa.current?.setView([+hit.lat, +hit.lon], 16);
    } catch {
      setAviso('No pudimos buscar ahora, mueve el mapa a mano.');
    } finally {
      setBuscando(false);
    }
  };

  return (
    <div className="pr-mapa">
      <label className={`pr-campo solo${zona ? ' lleno' : ''}`}>
        <input value={zona} placeholder="Busca tu zona" enterKeyHint="search" autoComplete="off"
          onChange={(e) => { setZona(e.target.value); onZona(e.target.value); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); buscar(); } }}
          onBlur={buscar} aria-label="Busca tu zona" />
        {buscando && <span className="pr-cargando" aria-hidden="true" />}
      </label>
      <div className="pr-mapa-caja">
        <div ref={caja} className="pr-mapa-lienzo" role="application" aria-label="Mapa, muévelo hasta tu puerta" />
        <span className="pr-mapa-punto" aria-hidden="true"><i /></span>
      </div>
      {aviso && <p className="pr-error">{aviso}</p>}
    </div>
  );
}

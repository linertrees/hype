import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import Icono from './Icono';

/**
 * Selector de punto en el mapa (OpenStreetMap + Leaflet, sin API key ni costo).
 * Arrastra el mapa o toca para mover el pin. "Usar mi ubicación" pide permiso al navegador.
 */
type Punto = { lat: number; lng: number };
const INICIO: Punto = { lat: 10.4917, lng: -66.8538 }; // centro de referencia; el usuario lo mueve

export default function MapaPin({ onChange }: { onChange: (p: Punto | null) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<import('leaflet').Map | null>(null);
  const pin = useRef<import('leaflet').Marker | null>(null);
  const [marcado, setMarcado] = useState(false);
  const [aviso, setAviso] = useState('');
  const avisar = useRef(onChange);
  avisar.current = onChange; // el mapa se crea una sola vez: siempre llamar al onChange más reciente

  useEffect(() => {
    let vivo = true;
    import('leaflet').then((L) => {
      if (!vivo || !caja.current || mapa.current) return;
      const m = L.map(caja.current, { zoomControl: true, attributionControl: true }).setView([INICIO.lat, INICIO.lng], 13);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(m);
      const icono = L.divIcon({ className: 'hf-pin', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28] });
      const colocar = (p: Punto) => {
        if (!pin.current) {
          pin.current = L.marker([p.lat, p.lng], { icon: icono, draggable: true }).addTo(m);
          pin.current.on('dragend', () => {
            const ll = pin.current!.getLatLng();
            avisar.current({ lat: ll.lat, lng: ll.lng });
          });
        } else pin.current.setLatLng([p.lat, p.lng]);
        setMarcado(true);
        avisar.current(p);
      };
      m.on('click', (e) => colocar({ lat: e.latlng.lat, lng: e.latlng.lng }));
      (m as unknown as { _colocar: typeof colocar })._colocar = colocar;
      mapa.current = m;
      window.setTimeout(() => m.invalidateSize(), 50);
    });
    return () => {
      vivo = false;
      mapa.current?.remove();
      mapa.current = null;
      pin.current = null;
    };
  }, []);

  const miUbicacion = () => {
    setAviso('');
    if (!navigator.geolocation) return setAviso('Tu navegador no permite ubicar, toca el mapa para marcar el punto');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        mapa.current?.setView([p.lat, p.lng], 17);
        (mapa.current as unknown as { _colocar?: (p: Punto) => void })?._colocar?.(p);
      },
      () => setAviso('No pudimos ubicarte, toca el mapa para marcar el punto'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="hf-map">
      <div ref={caja} className="hf-map-box" role="application" aria-label="Mapa para marcar la ubicación del local" />
      <div className="hf-map-bar">
        <span>{marcado ? 'Arrastra el pin para ajustar' : 'Toca el mapa para marcarlo'}</span>
        <button type="button" className="hf-ghost sm" onClick={miUbicacion}><Icono n="ubicar" size={18} />Usar mi ubicación</button>
      </div>
      {aviso && <p className="hf-error">{aviso}</p>}
    </div>
  );
}

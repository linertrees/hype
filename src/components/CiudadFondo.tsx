import { useEffect, useRef } from 'react';

/**
 * Fondo del form v37 aprobado: retícula aérea de ciudad dibujada en código, con una autopista
 * diagonal que cruza la columna del form y puntos rosa que laten al centro de algunas manzanas.
 * Se funde hacia arriba (nada de manchas detrás del contenido) y avanza por la autopista en cada paso.
 */
const COLUMNA = 420;

export default function CiudadFondo({ avance }: { avance: number }) {
  const caja = useRef<HTMLDivElement>(null);
  const via = useRef<[number, number]>([0.78, -0.62]);
  const recorrido = useRef(0);
  const espera = useRef<number>();

  const columna = () => {
    const w = Math.min(innerWidth, COLUMNA);
    const left = (innerWidth - w) / 2;
    return { left, right: left + w };
  };

  // Puntos en zigzag: tres clave en la columna (móvil) y otros hacia afuera en escritorio
  const ponerPuntos = () => {
    const c = caja.current;
    const g = c?.querySelector<SVGGElement>('#pr-puntos');
    const sv = c?.querySelector<SVGSVGElement>('svg');
    if (!g || !sv) return;
    const app = columna(), vh = innerHeight, vw = innerWidth;
    const L = app.left + 24, w = app.right - 24 - L;
    const manzanas = [...sv.querySelectorAll<SVGRectElement>('.b')]
      .map((el) => { const b = el.getBoundingClientRect(); return { el, x: b.x + b.width / 2, y: b.y + b.height / 2, s: Math.min(b.width, b.height) }; })
      .filter((m) => m.s > 24);
    const clave: [number, number][] = [[L + w * 0.16, vh - 215], [L + w * 0.84, vh - 190], [L + w * 0.5, vh - 118]];
    const fuera: [number, number][] = [];
    [140, 330, 520, 720].forEach((d, k) => { const y = vh * [0.62, 0.8, 0.7, 0.86][k]; fuera.push([app.left - d, y], [app.right + d, vh * 1.48 - y]); });
    const usadas = new Set<Element>();
    const elegidas: [SVGRectElement, boolean][] = [];
    [...clave.map((t) => [t, true] as const), ...fuera.filter(([x]) => x > 20 && x < vw - 20).map((t) => [t, false] as const)].forEach(([[tx, ty], grande]) => {
      let mejor: (typeof manzanas)[number] | null = null, bd = 95;
      manzanas.forEach((m) => { const d = Math.hypot(m.x - tx, m.y - ty); if (d < bd && !usadas.has(m.el)) { bd = d; mejor = m; } });
      if (mejor) { usadas.add((mejor as (typeof manzanas)[number]).el); elegidas.push([(mejor as (typeof manzanas)[number]).el, grande]); }
    });
    g.innerHTML = elegidas.map(([el, grande], i) => {
      const bb = el.getBBox(), x = (bb.x + bb.width / 2).toFixed(1), y = (bb.y + bb.height / 2).toFixed(1);
      return `<circle class="anillo" cx="${x}" cy="${y}" r="${grande ? 7 : 5.5}" style="animation-delay:${(i * 0.55) % 2.8}s"/><circle class="ev" cx="${x}" cy="${y}" r="${grande ? 6 : 4.5}"/>`;
    }).join('');
  };

  const construir = () => {
    const c = caja.current;
    if (!c) return;
    let semilla = 7;
    const rnd = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;
    const W = 1400, H = 760, f = (n: number) => n.toFixed(1);
    let out = '';
    c.innerHTML = `<svg viewBox="0 0 ${W} ${H}"></svg>`;
    const sv = c.querySelector('svg')!;
    const ctm = sv.getScreenCTM();
    if (!ctm) return;
    const app = columna();
    const pt = sv.createSVGPoint(); pt.x = (app.left + app.right) / 2; pt.y = innerHeight - 160;
    const A = pt.matrixTransform(ctm.inverse()), px = A.x, py = A.y;
    const D = (X: number, Y: number) => (X - px) * 0.4175 + (Y - py) * 0.9087;
    type P = [number, number];
    const recortar = (poly: P[], g: (p: P) => number) => {
      const o: P[] = [];
      poly.forEach((a, k) => {
        const b = poly[(k + 1) % poly.length], fa = g(a), fb = g(b);
        if (fa >= 0) o.push(a);
        if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      });
      return o;
    };
    const area = (Pp: P[]) => Math.abs(Pp.reduce((s, a, k) => { const b = Pp[(k + 1) % Pp.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
    const poli = (Pp: P[]) => `<path d="M${Pp.map((q) => f(q[0]) + ' ' + f(q[1])).join('L')}Z"/>`;
    const cols: P[] = [], filas: P[] = [];
    for (let x = 0; x < W;) { const w = 54 + rnd() * 70; cols.push([x, w]); x += w; }
    for (let y = 0; y < H;) { const h = 40 + rnd() * 46; filas.push([y, h]); y += h; }
    cols.forEach(([x, w], ci) => filas.forEach(([y, h], ri) => {
      const gx = ci % 5 === 0 ? 9 : 4.5, gy = ri % 4 === 0 ? 9 : 4.5;
      const partes: P[] = rnd() < 0.3 ? [[x + gx, x + w / 2 - 2], [x + w / 2 + 2, x + w - gx]] : [[x + gx, x + w - gx]];
      const y0 = y + gy, y1 = y + h - gy;
      partes.forEach(([x0, x1]) => {
        const R: P[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ds = R.map((q) => D(...q));
        if (Math.min(...ds) < 22 && Math.max(...ds) > -22) {
          // La autopista corta la manzana en diagonal
          [(q: P) => D(...q) - 22, (q: P) => -D(...q) - 22].forEach((g) => { const Pp = recortar(R, g); if (Pp.length > 2 && area(Pp) > 260) out += poli(Pp); });
          return;
        }
        out += `<rect class="b" x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}" rx="3"/>`;
      });
    }));
    const borde = (d: number) => `<path stroke-width="1.9" d="M${f(px - 1817 + 0.4175 * d)} ${f(py + 835 + 0.9087 * d)}L${f(px + 1817 + 0.4175 * d)} ${f(py - 835 + 0.9087 * d)}"/>`;
    const q = (sx: number, d: number) => `${f(px + sx * 1817 + 0.4175 * d)} ${f(py - sx * 835 + 0.9087 * d)}`;
    const calzada = `<path stroke="none" fill="currentColor" fill-opacity=".28" d="M${q(-1, -13)}L${q(1, -13)}L${q(1, 13)}L${q(-1, 13)}Z"/>`;
    const a1 = Object.assign(sv.createSVGPoint(), { x: px, y: py }).matrixTransform(ctm);
    const a2 = Object.assign(sv.createSVGPoint(), { x: px + 90.87, y: py - 41.75 }).matrixTransform(ctm);
    const len = Math.hypot(a2.x - a1.x, a2.y - a1.y) || 1;
    via.current = [(a2.x - a1.x) / len, (a2.y - a1.y) / len];
    sv.outerHTML = `<svg viewBox="0 0 ${W} ${H}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${out}${calzada}${borde(-13)}${borde(13)}<g stroke="none" id="pr-puntos"></g></svg>`;
    ponerPuntos();
  };

  useEffect(() => {
    construir();
    let t: number | undefined;
    const alCambiar = () => { clearTimeout(t); t = window.setTimeout(construir, 200); };
    addEventListener('resize', alCambiar);
    return () => { removeEventListener('resize', alCambiar); clearTimeout(t); clearTimeout(espera.current); };
  }, []);

  // En cada paso la ciudad avanza por la autopista; los puntos se apagan y vuelven a caer en manzanas
  useEffect(() => {
    const c = caja.current;
    const d = avance * 42;
    if (!c || d === recorrido.current) return;
    recorrido.current = d;
    const g = c.querySelector('#pr-puntos');
    g?.classList.add('fuera');
    c.style.setProperty('--tx', (-via.current[0] * d).toFixed(1) + 'px');
    c.style.setProperty('--ty', (-via.current[1] * d).toFixed(1) + 'px');
    const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearTimeout(espera.current);
    espera.current = window.setTimeout(() => { ponerPuntos(); c.querySelector('#pr-puntos')?.classList.remove('fuera'); }, calma ? 0 : 1250);
  }, [avance]);

  return <div className="pr-ciudad" ref={caja} aria-hidden="true" />;
}

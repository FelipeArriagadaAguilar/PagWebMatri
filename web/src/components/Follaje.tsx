/**
 * Ilustración de línea propia para la portada: ramas con hojas, florcitas amarillas y una lámpara de velas.
 * Inspirada en el estilo del parte; dibujada desde cero en SVG (no copia ninguna ilustración).
 */

type P = [number, number]

function bezier(t: number, a: P, b: P, c: P, d: P): { x: number; y: number; ang: number } {
  const u = 1 - t
  const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0]
  const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]
  const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0])
  const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1])
  return { x, y, ang: (Math.atan2(dy, dx) * 180) / Math.PI }
}

function Hoja({ x, y, ang, s = 1 }: { x: number; y: number; ang: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${s})`}>
      <path d="M0 0C5 -7 13 -7 18 0C13 7 5 7 0 0Z" fill="#cfe0b8" fillOpacity="0.55" />
      <path d="M0 0C5 -7 13 -7 18 0C13 7 5 7 0 0Z M2 0H14" />
    </g>
  )
}

function Flor({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#d4a23a" strokeWidth="0.8">
      {[0, 72, 144, 216, 288].map((a) => (
        <circle
          key={a}
          cx={Math.cos((a * Math.PI) / 180) * 4.2}
          cy={Math.sin((a * Math.PI) / 180) * 4.2}
          r="3.6"
          fill="#f8e3a0"
        />
      ))}
      <circle r="1.8" fill="#e6ad3c" stroke="none" />
    </g>
  )
}

/** Rama: curva con hojas alternadas a lo largo. */
function Rama({ a, b, c, d, n, s = 1 }: { a: P; b: P; c: P; d: P; n: number; s?: number }) {
  const hojas = Array.from({ length: n }, (_, i) => {
    const p = bezier((i + 1) / (n + 1), a, b, c, d)
    return <Hoja key={i} x={p.x} y={p.y} ang={p.ang + (i % 2 ? 55 : -55)} s={s} />
  })
  return (
    <g>
      <path d={`M${a} C${b} ${c} ${d}`} fill="none" />
      {hojas}
    </g>
  )
}

function Lampara() {
  const brazos = [-72, -46, -22, 22, 46, 72]
  return (
    <g stroke="#dfa184" strokeWidth="1.1" fill="none">
      <path d="M200 0V38" />
      <circle cx="200" cy="43" r="4" fill="#f6ddd0" />
      <path d="M200 47V80" />
      <path d="M168 80Q200 100 232 80" />
      <ellipse cx="200" cy="82" rx="9" ry="4" fill="#f6ddd0" />
      {brazos.map((dx) => {
        const x = 200 + dx
        return (
          <g key={dx}>
            <path d={`M200 84C${200 + dx * 0.35} 106 ${x} 104 ${x} 72`} />
            <path d={`M${x - 6} 72H${x + 6}L${x + 4} 76H${x - 4}Z`} fill="#f6ddd0" />
            <rect x={x - 2.5} y="53" width="5" height="19" fill="#fbf1e8" />
            <path d={`M${x} 52C${x - 3} 47 ${x} 43 ${x} 41C${x} 43 ${x + 3} 47 ${x} 52Z`} fill="#f3c25a" stroke="#e6a43a" />
            <path d={`M${200 + dx * 0.55} 100V${118 + Math.abs(dx) / 6}`} />
            <path
              d={`M${200 + dx * 0.55} ${118 + Math.abs(dx) / 6}l3 5-3 5-3-5z`}
              fill="#f6ddd0"
            />
          </g>
        )
      })}
      <path d="M200 92V128" />
      <path d="M200 128l3.5 6-3.5 6-3.5-6z" fill="#f6ddd0" />
    </g>
  )
}

export function Follaje({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 220" aria-hidden className={className} strokeLinecap="round" strokeLinejoin="round">
      <g stroke="#3f7a3c" strokeWidth="1" fill="none">
        {/* Rama izquierda y sus colgantes */}
        <Rama a={[-10, 14]} b={[40, 22]} c={[78, 40]} d={[118, 88]} n={9} />
        <Rama a={[30, 22]} b={[26, 50]} c={[34, 80]} d={[22, 120]} n={6} s={0.85} />
        <Rama a={[72, 40]} b={[70, 70]} c={[80, 100]} d={[70, 140]} n={6} s={0.8} />
        {/* Rama derecha, más gruesa, como un brazo de árbol */}
        <path d="M412 -4C380 26 352 40 300 46" stroke="#4a5a3a" strokeWidth="2.2" />
        <Rama a={[396, 8]} b={[392, 50]} c={[402, 90]} d={[388, 150]} n={8} />
        <Rama a={[346, 36]} b={[340, 70]} c={[352, 104]} d={[340, 140]} n={6} s={0.85} />
        <Rama a={[300, 46]} b={[286, 60]} c={[280, 74]} d={[270, 96]} n={4} s={0.8} />
      </g>
      <Flor x={44} y={26} />
      <Flor x={96} y={70} s={0.8} />
      <Flor x={28} y={96} s={0.7} />
      <Flor x={360} y={56} />
      <Flor x={392} y={118} s={0.8} />
      <Flor x={318} y={92} s={0.7} />
      <Lampara />
    </svg>
  )
}

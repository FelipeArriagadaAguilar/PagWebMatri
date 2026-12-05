import { coupleNames, dateParts, wedding } from '../config/wedding.ts'
import { Countdown } from './Countdown.tsx'
import { Follaje } from './Follaje.tsx'
import { Hojita } from './Section.tsx'

/** "texto **negrita** texto" -> negritas en los trozos entre dos asteriscos. */
function conNegritas(texto: string) {
  return texto.split('**').map((t, i) => (i % 2 ? <strong key={i} className="font-semibold">{t}</strong> : t))
}

/** Fecha con hojitas entre las cifras: 06 ◊ 03 ◊ 2027. */
function Fecha({ className = '' }: { className?: string }) {
  return (
    <p className={`flex items-center justify-center gap-3 font-title ${className}`}>
      {dateParts.map((p, i) => (
        <span key={p} className="flex items-center gap-3">
          {i > 0 && <Hojita className="h-4 w-3 opacity-70" />}
          {p}
        </span>
      ))}
    </p>
  )
}

const links = [
  { href: '#lugar', label: 'Lugar' },
  { href: '#cronograma', label: 'Horario' },
  { href: '#vestimenta', label: 'Vestimenta' },
  { href: '#confirmar', label: 'Confirmar' },
  { href: '#regalos', label: 'Regalos' },
]

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-paper/90 backdrop-blur">
      <nav aria-label="Secciones" className="flex h-12 items-center justify-between gap-3 px-4">
        <a href="#inicio" className="font-title text-sm text-rose">
          J <span className="text-forest">&amp;</span> F
        </a>
        <ul className="flex gap-3 overflow-x-auto text-[0.62rem] font-medium tracking-[0.14em] whitespace-nowrap text-forest uppercase sm:gap-4">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="transition-colors hover:text-rose">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

/** Hoja 1 · Save the Date. */
export function Portada() {
  const { ilustracion } = wedding.imagenes
  return (
    <section id="inicio" aria-label="Portada" className="hoja bg-paper pb-12">
      <Follaje className="pointer-events-none absolute inset-x-0 top-0 w-full" />
      <div className="relative px-4 pt-[34%] text-center">
        <p className="font-script text-6xl leading-none text-forest sm:text-7xl">Save the Date</p>
        <h1 className="mt-4 font-title text-[clamp(1.55rem,8.2vw,3rem)] leading-tight tracking-wide whitespace-nowrap text-rose">
          {coupleNames}
        </h1>
        <div className="mx-auto mt-1 h-px w-3/5 bg-forest/70" />
        <Fecha className="mt-3 text-2xl text-forest sm:text-3xl" />
      </div>
      <img
        src={ilustracion.src}
        alt={ilustracion.alt}
        width={1032}
        height={1524}
        fetchPriority="high"
        className="fade-edges relative mx-auto -mt-2 w-[78%] mix-blend-darken"
      />
      <div className="relative mt-2 flex justify-center">
        <Countdown isoDate={wedding.fecha.iso} />
      </div>
    </section>
  )
}

/** Hoja 2 · Lugar, sobre la pintura de la pradera. */
export function Lugar() {
  const { lugar } = wedding
  const fondo = wedding.imagenes.lugar
  return (
    <section id="lugar" aria-labelledby="lugar-title" className="hoja sobre-pintura flex flex-col text-paper">
      <img src={fondo.src} alt={fondo.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/35" aria-hidden />
      <div className="relative flex flex-1 flex-col justify-between px-6 py-8 sm:px-8">
        <div>
          <h2 id="lugar-title" className="font-title text-6xl sm:text-7xl">
            Lugar
          </h2>
          <p className="mt-6 text-right font-title text-3xl leading-tight sm:text-4xl">{lugar.nombre}</p>
        </div>
        <div>
          <p className="font-title text-xl leading-snug sm:text-2xl">
            {lugar.direccion},
            <br />
            {lugar.comuna}
          </p>
          <a
            href={lugar.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-block rounded-full border border-paper/80 bg-black/15 px-7 py-2.5 text-xs font-medium tracking-[0.2em] uppercase backdrop-blur-sm transition-colors hover:bg-paper hover:text-forest"
          >
            Cómo llegar
          </a>
        </div>
      </div>
    </section>
  )
}

/** Hoja 3 · Cronograma: río impresionista a la izquierda, horario a la derecha. */
export function Cronograma() {
  const fondo = wedding.imagenes.cronograma
  return (
    <section id="cronograma" aria-labelledby="cronograma-title" className="hoja bg-paper">
      <img
        src={fondo.src}
        alt={fondo.alt}
        loading="lazy"
        className="absolute inset-y-0 left-0 h-full w-[72%] object-cover [mask-image:linear-gradient(to_right,#000_75%,transparent)]"
      />
      <div className="relative flex min-h-[inherit] flex-col px-5 py-8 text-right sm:px-8">
        <h2 id="cronograma-title" className="font-title text-[2.6rem] leading-none text-forest sm:text-6xl">
          Cronograma
        </h2>
        <ol className="mt-auto mb-auto flex flex-col gap-8 py-10 sm:gap-10">
          {wedding.cronograma.map((item) => (
            <li key={item.hora} className="text-lg font-medium tracking-[0.08em] text-rose uppercase sm:text-xl">
              <time className="tabular-nums">{item.hora}</time> {item.titulo}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/**
 * Hoja 4 · Vestimenta: réplica de la página del parte. Todo se posiciona en % de una hoja con la
 * proporción del parte (924 × 1308) y el texto escala con el ancho (cqw), así se ve igual en
 * celular y computador.
 */
export function Vestimenta() {
  const { vestimenta: v, imagenes: im } = wedding
  const texto = 'sobre-pintura absolute text-paper leading-[1.42] [font-size:max(10.5px,2.62cqw)]'
  return (
    <section
      id="vestimenta"
      aria-labelledby="vestimenta-title"
      className="relative aspect-[924/1308] overflow-hidden [container-type:inline-size]"
    >
      <img src={im.vestimentaFondo.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <img
        src={im.vestimentaNovia.src}
        alt={im.vestimentaNovia.alt}
        loading="lazy"
        className="absolute top-0 left-[52%] h-[41.4%] w-[48%] object-cover"
      />
      <img
        src={im.vestimentaNovio.src}
        alt={im.vestimentaNovio.alt}
        loading="lazy"
        className="absolute bottom-0 left-0 h-[42%] w-[40%] object-cover object-top"
      />
      <img
        src={im.vestimentaFlores.src}
        alt=""
        aria-hidden
        loading="lazy"
        className="absolute right-0 bottom-0 h-[14.2%] w-[60%] object-cover"
      />
      <h2
        id="vestimenta-title"
        className="absolute top-[2.6%] left-[2.2%] z-10 font-title leading-none text-rose [font-size:10.2cqw]"
      >
        Vestimenta
      </h2>
      <div className={`${texto} top-[12.2%] left-[3.8%] w-[45%]`}>
        <p>{v.intro}</p>
        <p className="mt-[1.1em]">{conNegritas(v.mujeres)}</p>
      </div>
      <div className={`${texto} top-[60.5%] left-[43%] w-[52.5%] text-justify`}>
        <p>{conNegritas(v.hombres)}</p>
        <p className="mt-[1.1em]">{v.cierre}</p>
      </div>
    </section>
  )
}

/** Hoja 6 · Importante: atardecer impresionista con velo rosado arriba. */
export function Importante() {
  const { importante: t, rsvp } = wedding
  const fondo = wedding.imagenes.importante
  return (
    <section id="importante" aria-labelledby="importante-title" className="hoja">
      <img src={fondo.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-paper/80 via-paper/55 to-transparent" aria-hidden />
      <div className="relative px-6 pt-8 pb-16 text-rose sm:px-8">
        <h2 id="importante-title" className="font-title text-[2.6rem] leading-none sm:text-6xl">
          Importante
        </h2>
        <div className="mt-6 grid gap-5 text-[0.95rem] leading-relaxed sm:grid-cols-2 sm:gap-8">
          <div className="space-y-4">
            <p>{t.intro}</p>
            <p>
              <strong className="font-semibold">{t.adultos.titulo}</strong>
              <br />
              {t.adultos.texto}
            </p>
            <p>
              <strong className="font-semibold">{t.acompanante.titulo}</strong>
              <br />
              {t.acompanante.texto}
            </p>
          </div>
          <div className="space-y-4">
            <p>{t.estacionamiento}</p>
            <p>
              Agradecemos confirmar tu asistencia a más tardar el <strong className="font-semibold">{rsvp.fechaLimite}</strong>,
              para poder organizar cada detalle de nuestra celebración.
            </p>
            <a
              href="#confirmar"
              className="inline-block rounded-full bg-rose px-7 py-2.5 text-xs font-medium tracking-[0.2em] text-paper uppercase transition-colors hover:bg-forest"
            >
              Confirmar asistencia
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

/**
 * Hoja 7 · Nos vemos para celebrar: réplica de la última página del parte (794 × 1123).
 * Los textos van en un SVG con las mismas posiciones, tamaños y colores del PDF, así escalan juntos.
 */
export function Cierre() {
  const fondo = wedding.imagenes.cierre
  const fecha = dateParts.join('. ')
  return (
    <footer aria-label={`Nos vemos para celebrar, ${fecha}`} className="relative aspect-[794/1123] overflow-hidden">
      <img src={fondo.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <svg viewBox="0 0 794 1123" aria-hidden className="absolute inset-0 h-full w-full font-title">
        <text transform="translate(132.1 678.6) rotate(-90)" fontSize="108" fill="#b52f5f">
          NOS VEMOS
        </text>
        <text x="208.5" y="583.3" fontSize="74.66" fill="#64715d" style={{ fontFamily: "'Cinzel Decorative', 'Cinzel', serif" }}>
          {fecha}
        </text>
        <text transform="translate(760.6 1104) rotate(-90)" fontSize="108" fill="#075300">
          PARA CELEBRAR
        </text>
      </svg>
    </footer>
  )
}

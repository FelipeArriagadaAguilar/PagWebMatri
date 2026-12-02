import { longDate, startTime, wedding } from '../config/wedding.ts'
import { Countdown } from './Countdown.tsx'
import { Sprig } from './Section.tsx'

export function Hero() {
  const { pareja, lugar, imagenes } = wedding
  const place = [lugar.nombre, lugar.comuna].filter(Boolean).join(' · ')

  return (
    <section
      id="inicio"
      aria-label="Portada"
      className="relative overflow-hidden px-4 pt-10 pb-20 sm:px-6 md:pt-16 md:pb-28"
    >
      {/* Manchas de acuarela de fondo, en los tonos de la paleta */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-light-blue/50 blur-3xl" />
        <div className="absolute top-1/3 -right-20 h-72 w-72 rounded-full bg-light-pink/40 blur-3xl" />
        <div className="absolute -bottom-16 left-1/4 h-64 w-64 rounded-full bg-light-green/30 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <div className="order-2 text-center md:order-1 md:text-left">
          <p className="eyebrow text-dark-pink">Nos casamos</p>

          <h1 className="mt-5 font-display leading-[0.95] font-light">
            <span className="block text-6xl sm:text-7xl lg:text-8xl">{pareja.novia}</span>
            <span className="block py-1 text-4xl text-dark-pink italic sm:text-5xl">&amp;</span>
            <span className="block text-6xl sm:text-7xl lg:text-8xl">{pareja.novio}</span>
          </h1>

          <Sprig className="mx-auto mt-6 w-32 text-medium-green md:mx-0" />

          <div className="mt-6 space-y-1">
            <p className="font-display text-2xl first-letter:uppercase sm:text-3xl">{longDate}</p>
            <p className="text-sm tracking-[0.15em] text-dark-green/80 uppercase">
              {startTime} hrs · {place || 'Lugar por confirmar'}
            </p>
          </div>

          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-dark-pink/30 bg-light-pink/40 px-4 py-1.5 text-xs font-medium tracking-[0.15em] text-dark-pink uppercase">
            <span aria-hidden>✦</span> Evento solo para adultos
          </p>

          <div className="mt-10 flex justify-center md:justify-start">
            <Countdown isoDate={wedding.fecha.iso} />
          </div>
        </div>

        <div className="order-1 md:order-2">
          <img
            src={imagenes.ilustracion.src}
            alt={imagenes.ilustracion.alt}
            width={1032}
            height={1524}
            fetchPriority="high"
            className="fade-edges mx-auto w-full max-w-[17rem] mix-blend-darken sm:max-w-sm md:max-w-none"
          />
        </div>
      </div>
    </section>
  )
}

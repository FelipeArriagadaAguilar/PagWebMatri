import { longDate, startTime, wedding } from '../config/wedding.ts'
import { Section } from './Section.tsx'

export function Venue() {
  const { nombre, direccion, comuna, mapsUrl, nota } = wedding.lugar
  const address = [direccion, comuna].filter(Boolean).join(', ')

  return (
    <Section id="lugar" eyebrow="Dónde y cuándo" title="El lugar">
      <div className="mx-auto max-w-2xl rounded-3xl border border-medium-green/20 bg-white/40 px-6 py-12 text-center sm:px-12">
        <h3 className="font-display text-3xl sm:text-4xl">{nombre ?? 'Lugar por confirmar'}</h3>
        <p className="mt-3 text-dark-green/80">
          {address || 'Muy pronto les compartiremos la dirección.'}
        </p>

        <dl className="mx-auto mt-8 flex max-w-md flex-col items-center justify-center gap-6 border-y border-medium-green/20 py-6 sm:flex-row sm:gap-14">
          <div>
            <dt className="eyebrow text-dark-pink">Fecha</dt>
            <dd className="mt-2 font-display text-xl first-letter:uppercase">{longDate}</dd>
          </div>
          <div>
            <dt className="eyebrow text-dark-pink">Hora</dt>
            <dd className="mt-2 font-display text-xl">{startTime} hrs</dd>
          </div>
        </dl>

        {nota && <p className="mt-6 text-sm text-dark-green/75">{nota}</p>}

        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-8 inline-block rounded-full bg-dark-green px-8 py-3 text-xs font-medium tracking-[0.2em] text-cream uppercase transition-colors hover:bg-medium-green"
          >
            Cómo llegar
          </a>
        )}
      </div>
    </Section>
  )
}

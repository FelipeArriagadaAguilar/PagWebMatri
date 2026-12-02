import { wedding } from '../config/wedding.ts'
import { Section } from './Section.tsx'

export function Schedule() {
  const photo = wedding.imagenes.cascada
  return (
    <Section id="cronograma" eyebrow="El gran día" title="Cronograma">
      <div className="grid items-center gap-12 md:grid-cols-[1fr_1.15fr] md:gap-16">
        <img
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          className="mx-auto aspect-[3/4] w-full max-w-xs rounded-t-full object-cover object-[45%_50%] md:max-w-sm"
        />

        <ol className="relative mx-auto w-full max-w-md border-l border-medium-green/30 pl-8">
          {wedding.cronograma.map((item) => (
            <li key={`${item.hora}-${item.titulo}`} className="relative pb-8 last:pb-0">
              <span
                aria-hidden
                className="absolute top-2 -left-[calc(2rem+4.5px)] h-2 w-2 rounded-full bg-dark-pink ring-4 ring-cream"
              />
              <p className="font-display text-2xl leading-none text-dark-pink tabular-nums">
                <time>{item.hora}</time>
              </p>
              <h3 className="mt-1.5 font-display text-2xl">{item.titulo}</h3>
              {item.detalle && <p className="mt-1 text-sm text-dark-green/75">{item.detalle}</p>}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}

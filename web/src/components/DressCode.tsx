import { wedding } from '../config/wedding.ts'
import { Section } from './Section.tsx'

export function DressCode() {
  const { estilo, intro, grupos, abrigo, cierre } = wedding.dressCode
  const photo = wedding.imagenes.mirador

  return (
    <Section id="dresscode" eyebrow={estilo} title="Dress code" className="bg-light-blue">
      <p className="mx-auto max-w-2xl text-center font-display text-2xl leading-snug italic sm:text-3xl">
        {intro}
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {grupos.map((grupo) => (
          <article key={grupo.titulo} className="rounded-3xl bg-cream/80 px-7 py-9 sm:px-9">
            <h3 className="font-display text-3xl">{grupo.titulo}</h3>
            <p className="mt-3 leading-relaxed text-dark-green/85">{grupo.texto}</p>
            <p className="eyebrow mt-6 leading-relaxed tracking-[0.18em] text-dark-pink">{grupo.destacado}</p>
          </article>
        ))}
      </div>

      <div className="mt-12 grid items-center gap-8 md:grid-cols-[auto_1fr] md:gap-12">
        <img
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          className="mx-auto aspect-square w-48 rounded-full object-cover object-[50%_30%] sm:w-56"
        />
        <div className="space-y-4 text-center leading-relaxed text-dark-green/85 md:text-left">
          <p>{abrigo}</p>
          <p className="font-display text-xl text-dark-green italic">{cierre}</p>
        </div>
      </div>
    </Section>
  )
}

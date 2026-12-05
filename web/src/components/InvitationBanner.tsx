import { wedding } from '../config/wedding.ts'
import { esDemo, type Invitacion } from '../rsvp/api.ts'

/** Saludo personal que aparece bajo la portada cuando se abre la web con un link de invitación. */
export function InvitationBanner({ invitacion }: { invitacion: Invitacion }) {
  const invitados = invitacion.personas.filter((p) => p.tipo === 'INVITADO')
  const acompanantes = invitacion.personas.length - invitados.length
  const plural = invitados.length > 1

  let detalle: string
  if (invitados.length === 1 && acompanantes === 0) detalle = wedding.invitacion.sinAcompanante
  else if (invitados.length === 1 && acompanantes === 1) detalle = wedding.invitacion.conAcompanante
  else detalle = `Hemos reservado ${invitacion.cupos} lugares especialmente para ustedes.`

  return (
    <section aria-label="Tu invitación" className="px-4 pb-16 sm:px-6">
      <div className="mx-auto max-w-2xl rounded-3xl border border-medium-green/25 bg-white/50 px-6 py-10 text-center shadow-[0_1px_0_rgba(13,43,15,0.04)] sm:px-12">
        {esDemo(invitacion.codigo) && (
          <p className="mx-auto mb-5 w-fit rounded-full bg-light-pink/60 px-4 py-1 text-xs text-dark-pink">
            Invitación de ejemplo · las respuestas no se guardan
          </p>
        )}
        <p className="eyebrow text-dark-pink">Invitación personal</p>
        <h2 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
          Hola, {invitacion.saludo}
        </h2>
        <p className="mx-auto mt-5 max-w-lg leading-relaxed text-dark-green/85">
          Nos encantaría que {plural ? 'nos acompañen' : 'nos acompañes'} en este día tan especial. {detalle}
        </p>
        {invitados.length > 1 && (
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {invitados.map((p) => (
              <li
                key={p.nombre}
                className="rounded-full border border-medium-green/25 px-4 py-1 font-display text-lg"
              >
                {p.nombre}
              </li>
            ))}
          </ul>
        )}
        <a
          href="#confirmar"
          className="mt-8 inline-block rounded-full bg-dark-green px-8 py-3 text-xs font-medium tracking-[0.2em] text-cream uppercase transition-colors hover:bg-medium-green"
        >
          {invitacion.respuesta ? 'Ver mi confirmación' : 'Confirmar asistencia'}
        </a>
        <p className="mt-3 text-xs text-dark-green/65">
          Por favor {plural ? 'confirmen' : 'confirma'} antes del {wedding.rsvp.fechaLimite}.
        </p>
      </div>
    </section>
  )
}

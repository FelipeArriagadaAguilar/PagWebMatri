import { useState, type FormEvent } from 'react'
import { wedding } from '../config/wedding.ts'
import { enviarRespuesta, type Invitacion, type Respuesta } from '../rsvp/api.ts'
import type { EstadoInvitacion } from '../rsvp/useInvitacion.ts'
import { Section } from './Section.tsx'

const card = 'mx-auto rounded-3xl border border-medium-green/20 bg-paper/90 px-5 py-8 shadow-[0_8px_30px_rgb(0_0_0/0.08)] backdrop-blur-sm sm:px-7'
const primaryBtn =
  'rounded-full bg-dark-green px-8 py-3 text-xs font-medium tracking-[0.2em] text-cream uppercase transition-colors hover:bg-medium-green disabled:cursor-wait disabled:opacity-60'
const inputCls =
  'w-full rounded-2xl border border-medium-green/30 bg-cream/70 px-4 py-3 text-base text-dark-green placeholder:text-dark-green/45 focus:border-dark-green focus:outline-none'

interface RsvpProps {
  state: EstadoInvitacion
  onBuscar: (nombre: string) => void
  onRespondida: (respuesta: Respuesta) => void
}

/** "Ustedes" solo cuando la invitación nombra a más de una persona; con acompañante sin nombre se le habla de tú. */
export function esPlural(inv: Invitacion) {
  return inv.personas.filter((p) => p.tipo === 'INVITADO').length > 1
}

export function Rsvp({ state, onBuscar, onRespondida }: RsvpProps) {
  const plural = state.estado === 'lista' && esPlural(state.invitacion)
  return (
    <Section id="confirmar" fondo={wedding.imagenes.cierre} eyebrow={`Antes del ${wedding.rsvp.fechaLimite}`} title={plural ? '¿Nos acompañan?' : '¿Nos acompañas?'}>
      {state.estado === 'lista' ? (
        <RsvpInvitacion key={state.invitacion.codigo} invitacion={state.invitacion} onRespondida={onRespondida} />
      ) : (
        <BuscarNombre state={state} onBuscar={onBuscar} />
      )}
    </Section>
  )
}

/** Solo aparece si alguien abre la web sin su link personal. */
function BuscarNombre({ state, onBuscar }: { state: EstadoInvitacion; onBuscar: (n: string) => void }) {
  const [nombre, setNombre] = useState('')
  const cargando = state.estado === 'cargando'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (nombre.trim()) onBuscar(nombre)
  }

  return (
    <div className={`${card} text-center`}>
      {cargando ? (
        <p className="font-display text-2xl" role="status">
          Buscando tu invitación…
        </p>
      ) : (
        <>
          <p className="font-display text-2xl leading-snug sm:text-3xl">Busca tu invitación</p>
          <p className="mx-auto mt-4 max-w-md text-dark-green/80">
            Escribe tu nombre y apellido para confirmar tu asistencia.
          </p>
          <form onSubmit={submit} className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
            <label htmlFor="nombre-invitado" className="sr-only">
              Nombre y apellido
            </label>
            <input
              id="nombre-invitado"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Antonia Fuentes"
              autoComplete="name"
              className={inputCls}
            />
            <button type="submit" className={primaryBtn}>
              Buscar
            </button>
          </form>
          {state.estado === 'error' && (
            <p className="mt-5 text-sm text-dark-pink" role="alert">
              {state.error}
            </p>
          )}
          <p className="mt-6 text-xs text-dark-green/60">¿Problemas con tu link? {wedding.rsvp.contacto}.</p>
        </>
      )}
    </div>
  )
}

interface Fila {
  nombre: string
  asiste: boolean | null
  dieta: string
}

function filasIniciales(inv: Invitacion): Fila[] {
  return inv.personas.map((p, i) => {
    const previa = inv.respuesta?.personas[i]
    const nombre = p.tipo === 'ACOMPAÑANTE' ? (previa && previa.nombre !== p.nombre ? previa.nombre : '') : p.nombre
    return { nombre, asiste: previa ? previa.asiste : null, dieta: previa?.dieta ?? '' }
  })
}

function RsvpInvitacion({ invitacion, onRespondida }: { invitacion: Invitacion; onRespondida: (r: Respuesta) => void }) {
  const [editando, setEditando] = useState(!invitacion.respuesta)
  const [filas, setFilas] = useState<Fila[]>(() => filasIniciales(invitacion))
  const [restriccion, setRestriccion] = useState<boolean | null>(invitacion.respuesta ? invitacion.respuesta.restriccion : null)
  const [mensaje, setMensaje] = useState(invitacion.respuesta?.mensaje ?? '')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const plural = esPlural(invitacion)

  if (invitacion.respuesta && !editando) {
    return <Resumen respuesta={invitacion.respuesta} plural={plural} onEditar={() => setEditando(true)} />
  }

  const actualizar = (i: number, cambio: Partial<Fila>) =>
    setFilas((fs) => fs.map((f, j) => (j === i ? { ...f, ...cambio } : f)))

  const faltan = filas.filter((f) => f.asiste === null).length
  const asistentes = filas.map((f, i) => ({ ...f, i })).filter((f) => f.asiste)
  const alguienAsiste = asistentes.length > 0
  const preguntaDieta = plural
    ? '¿Alguno de ustedes tiene alguna restricción alimentaria o alergia?'
    : asistentes.length > 1
      ? '¿Tú o tu acompañante tienen alguna restricción alimentaria o alergia?'
      : '¿Tienes alguna restricción alimentaria o alergia?'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (faltan > 0) {
      setError(faltan === 1 ? 'Falta indicar si asiste una persona.' : `Falta indicar si asisten ${faltan} personas.`)
      return
    }
    if (alguienAsiste && restriccion === null) {
      setError('Falta indicar si hay alguna restricción alimentaria.')
      return
    }
    if (alguienAsiste && restriccion && !asistentes.some((f) => f.dieta.trim())) {
      setError('Cuéntanos cuál es la restricción alimentaria (o marca «No»).')
      return
    }
    setError('')
    setEnviando(true)
    const conRestriccion = alguienAsiste && restriccion === true
    try {
      const respuesta = await enviarRespuesta({
        code: invitacion.codigo,
        personas: filas.map((f, i) => ({
          nombre: invitacion.personas[i].tipo === 'ACOMPAÑANTE'
              ? f.nombre.trim() || invitacion.personas[i].nombre
              : invitacion.personas[i].nombre,
          asiste: f.asiste === true,
          dieta: conRestriccion && f.asiste ? f.dieta.trim() : '',
        })),
        restriccion: conRestriccion,
        mensaje,
      })
      onRespondida(respuesta)
      setEditando(false)
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : `No pudimos enviar tu respuesta. Intenta de nuevo en un momento o ${wedding.rsvp.contacto.toLowerCase()}.`,
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={submit} className={card} noValidate>
      <p className="text-center text-dark-green/80">
        {plural
          ? 'Marquen quiénes podrán venir. Pueden cambiar su respuesta cuando quieran hasta la fecha límite.'
          : 'Cuéntanos si podrás venir. Puedes cambiar tu respuesta cuando quieras hasta la fecha límite.'}
      </p>

      <ul className="mt-8 space-y-4">
        {invitacion.personas.map((p, i) => {
          const fila = filas[i]
          const esAcomp = p.tipo === 'ACOMPAÑANTE'
          return (
            <li key={i} className="rounded-2xl border border-medium-green/20 bg-cream/60 px-4 py-4 sm:px-5">
              <fieldset>
                <legend className="font-display text-xl sm:text-2xl">{p.nombre}</legend>
                <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup">
                  <Opcion activa={fila.asiste === true} onClick={() => actualizar(i, { asiste: true })}>
                    Asiste
                  </Opcion>
                  <Opcion activa={fila.asiste === false} onClick={() => actualizar(i, { asiste: false })} negativa>
                    No podrá
                  </Opcion>
                </div>
                {esAcomp && fila.asiste && (
                  <div className="mt-3">
                    <label htmlFor={`acomp-${i}`} className="text-sm text-dark-green/75">
                      Nombre de tu acompañante (opcional)
                    </label>
                    <input
                      id={`acomp-${i}`}
                      value={fila.nombre}
                      onChange={(e) => actualizar(i, { nombre: e.target.value })}
                      maxLength={80}
                      autoComplete="off"
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                )}
              </fieldset>
            </li>
          )
        })}
      </ul>

      {alguienAsiste && (
        <fieldset className="mt-6 rounded-2xl border border-medium-green/20 bg-cream/60 px-4 py-4 sm:px-5">
          <legend className="sr-only">Restricción alimentaria</legend>
          <p className="text-sm font-medium">{preguntaDieta}</p>
          <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup">
            <Opcion activa={restriccion === true} onClick={() => setRestriccion(true)}>
              Sí
            </Opcion>
            <Opcion activa={restriccion === false} onClick={() => setRestriccion(false)}>
              No
            </Opcion>
          </div>
          {restriccion && (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-dark-green/75">
                {asistentes.length > 1
                  ? 'Escribe la restricción de cada persona (deja en blanco a quien no tenga).'
                  : 'Cuéntanos cuál es.'}
              </p>
              {asistentes.map((f) => {
                const esAcomp = invitacion.personas[f.i].tipo === 'ACOMPAÑANTE'
                const nombre = esAcomp ? f.nombre.trim() || 'Tu acompañante' : invitacion.personas[f.i].nombre
                return (
                  <div key={f.i}>
                    <label htmlFor={`dieta-${f.i}`} className="text-sm text-dark-green/75">
                      {nombre}
                    </label>
                    <input
                      id={`dieta-${f.i}`}
                      value={f.dieta}
                      onChange={(e) => actualizar(f.i, { dieta: e.target.value })}
                      maxLength={200}
                      placeholder="Ej: vegetariana, celíaco, alergia al maní…"
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                )
              })}
            </div>
          )}
        </fieldset>
      )}

      <div className="mt-6">
        <label htmlFor="mensaje" className="text-sm font-medium">
          Un mensaje para los novios (opcional)
        </label>
        <textarea
          id="mensaje"
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          maxLength={1000}
          rows={3}
          className={`${inputCls} mt-1 resize-y`}
        />
      </div>

      {error && (
        <p className="mt-5 text-center text-sm text-dark-pink" role="alert">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3">
        <button type="submit" disabled={enviando} className={primaryBtn}>
          {enviando ? 'Enviando…' : invitacion.respuesta ? 'Guardar cambios' : 'Enviar respuesta'}
        </button>
        {invitacion.respuesta && (
          <button type="button" onClick={() => setEditando(false)} className="text-sm underline underline-offset-4">
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}

function Opcion({
  activa,
  negativa = false,
  onClick,
  children,
}: {
  activa: boolean
  negativa?: boolean
  onClick: () => void
  children: string
}) {
  const on = negativa ? 'border-dark-pink bg-dark-pink text-cream' : 'border-dark-green bg-dark-green text-cream'
  return (
    <button
      type="button"
      role="radio"
      aria-checked={activa}
      onClick={onClick}
      className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
        activa ? on : 'border-medium-green/35 bg-white/60 hover:border-dark-green'
      }`}
    >
      {children}
    </button>
  )
}

function Resumen({ respuesta, plural, onEditar }: { respuesta: Respuesta; plural: boolean; onEditar: () => void }) {
  const asisten = respuesta.personas.filter((p) => p.asiste)
  const titulo = asisten.length === 0 ? '¡Gracias por avisarnos!' : '¡Qué alegría! Nos vemos pronto'
  return (
    <div className={`${card} text-center`} role="status">
      <p className="font-display text-3xl sm:text-4xl">{titulo}</p>
      <p className="mt-3 text-sm text-dark-green/70">Respuesta recibida el {respuesta.fecha}</p>
      <ul className="mx-auto mt-8 max-w-sm space-y-2 text-left">
        {respuesta.personas.map((p, i) => (
          <li key={i} className="border-b border-medium-green/15 pb-2">
            <div className="flex items-center justify-between gap-4">
              <span className="font-display text-xl">{p.nombre}</span>
              <span className={`text-sm font-medium ${p.asiste ? 'text-dark-green' : 'text-dark-pink'}`}>
                {p.asiste ? 'Asiste' : 'No podrá'}
              </span>
            </div>
            {p.asiste && p.dieta && <p className="mt-0.5 text-sm text-dark-green/75">Alimentación: {p.dieta}</p>}
          </li>
        ))}
      </ul>
      {asisten.length > 0 && !respuesta.restriccion && (
        <p className="mt-5 text-sm text-dark-green/70">Sin restricciones alimentarias.</p>
      )}
      {asisten.length === 0 && (
        <p className="mx-auto mt-6 max-w-md text-dark-green/80">
          {plural ? 'Los vamos a extrañar.' : 'Te vamos a extrañar.'} Si cambian los planes, puedes actualizar tu
          respuesta aquí mismo.
        </p>
      )}
      <button type="button" onClick={onEditar} className="mt-8 text-sm underline underline-offset-4">
        Cambiar respuesta
      </button>
    </div>
  )
}

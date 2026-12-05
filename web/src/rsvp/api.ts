import { wedding } from '../config/wedding.ts'

export type TipoPersona = 'INVITADO' | 'ACOMPAÑANTE'

export interface Persona {
  nombre: string
  tipo: TipoPersona
}

export interface Respuesta {
  fecha: string
  /** dieta: restricción o alergia de esa persona ('' si no tiene). */
  personas: { nombre: string; asiste: boolean; tipo: string; dieta: string }[]
  /** Si respondieron que alguien tiene una restricción alimentaria. */
  restriccion: boolean
  mensaje: string
}

export interface Invitacion {
  codigo: string
  saludo: string
  cupos: number
  personas: Persona[]
  respuesta: Respuesta | null
}

export interface EnvioRespuesta {
  code: string
  personas: { nombre: string; asiste: boolean; dieta: string }[]
  restriccion: boolean
  mensaje: string
}

type ApiResult<T> = ({ ok: true } & T) | { ok: false; error: string }

/** Links de ejemplo (?i=DEMO, ?i=DEMOFAM, ?i=DEMOSOLO): se ven como una invitación real pero no tocan la planilla. */
export function esDemo(code: string) {
  return /^DEMO/.test(code)
}

export function normalizarCodigo(code: string) {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export async function obtenerInvitacion(code: string): Promise<Invitacion> {
  const { apiUrl } = wedding.rsvp
  if (!apiUrl || esDemo(code)) return demo.obtener(code)

  const res = await fetch(`${apiUrl}?code=${encodeURIComponent(code)}`)
  const data = (await res.json()) as ApiResult<Invitacion>
  if (!data.ok) throw new Error(data.error)
  return data
}

/** Para quien abre la web sin su link: busca su invitación por nombre y apellido. */
export async function buscarInvitacionPorNombre(nombre: string): Promise<Invitacion> {
  const { apiUrl } = wedding.rsvp
  if (!apiUrl) return demo.buscarPorNombre(nombre)

  const res = await fetch(`${apiUrl}?nombre=${encodeURIComponent(nombre)}`)
  const data = (await res.json()) as ApiResult<Invitacion>
  if (!data.ok) throw new Error(data.error)
  return data
}

export async function enviarRespuesta(envio: EnvioRespuesta): Promise<Respuesta> {
  const { apiUrl } = wedding.rsvp
  if (!apiUrl || esDemo(envio.code)) return demo.enviar(envio)

  // text/plain evita la consulta previa de CORS, que Apps Script no responde.
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(envio),
  })
  const data = (await res.json()) as ApiResult<{ respuesta: Respuesta }>
  if (!data.ok) throw new Error(data.error)
  return data.respuesta
}

/**
 * Invitaciones de prueba mientras rsvp.apiUrl está en null:
 *   ?i=DEMO      una persona con acompañante
 *   ?i=DEMOFAM   una familia
 *   ?i=DEMOSOLO  una persona sin acompañante
 * Los nombres son inventados: este archivo es público (repo y web publicada).
 */
const demo = (() => {
  const invitaciones: Record<string, Omit<Invitacion, 'respuesta'>> = {
    DEMO: {
      codigo: 'DEMO',
      saludo: 'Antonia',
      cupos: 2,
      personas: [
        { nombre: 'Antonia Fuentes', tipo: 'INVITADO' },
        { nombre: 'Acompañante de Antonia', tipo: 'ACOMPAÑANTE' },
      ],
    },
    DEMOFAM: {
      codigo: 'DEMOFAM',
      saludo: 'Familia Pérez',
      cupos: 4,
      personas: [
        { nombre: 'Andrés Pérez', tipo: 'INVITADO' },
        { nombre: 'Marta Soto', tipo: 'INVITADO' },
        { nombre: 'Lucas Pérez', tipo: 'INVITADO' },
        { nombre: 'Sofía Pérez', tipo: 'INVITADO' },
      ],
    },
    DEMOSOLO: {
      codigo: 'DEMOSOLO',
      saludo: 'Tomás',
      cupos: 1,
      personas: [{ nombre: 'Tomás Fuentes', tipo: 'INVITADO' }],
    },
  }
  const respuestas: Record<string, Respuesta> = {}
  const esperar = () => new Promise((r) => setTimeout(r, 600))

  return {
    async obtener(code: string): Promise<Invitacion> {
      await esperar()
      const inv = invitaciones[code]
      if (!inv) {
        throw new Error('No encontramos tu invitación. Busca tu nombre más abajo o usa el link que te enviamos.')
      }
      return { ...inv, respuesta: respuestas[code] ?? null }
    },
    async buscarPorNombre(nombre: string): Promise<Invitacion> {
      const buscado = nombre.trim().toLowerCase()
      const code = Object.keys(invitaciones).find((k) =>
        invitaciones[k].personas.some((p) => p.tipo === 'INVITADO' && p.nombre.toLowerCase() === buscado),
      )
      if (!code) throw new Error('No encontramos ese nombre. (Demo: prueba "Antonia Fuentes" o "Tomás Fuentes").')
      return this.obtener(code)
    },
    async enviar(envio: EnvioRespuesta): Promise<Respuesta> {
      await esperar()
      const inv = invitaciones[envio.code]
      const respuesta: Respuesta = {
        fecha: new Date().toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }),
        personas: envio.personas.map((p, i) => ({ ...p, tipo: inv.personas[i].tipo })),
        restriccion: envio.restriccion,
        mensaje: envio.mensaje,
      }
      respuestas[envio.code] = respuesta
      return respuesta
    },
  }
})()

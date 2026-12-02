import { useCallback, useEffect, useState } from 'react'
import {
  buscarInvitacionPorNombre,
  normalizarCodigo,
  obtenerInvitacion,
  type Invitacion,
  type Respuesta,
} from './api.ts'

const STORAGE_KEY = 'matrimonio-invitacion'

export type EstadoInvitacion =
  | { estado: 'sin-invitacion' }
  | { estado: 'cargando' }
  | { estado: 'error'; error: string }
  | { estado: 'lista'; invitacion: Invitacion }

/** Invitación del link (?i=...) o, si no viene, la última abierta en este dispositivo. */
function codigoInicial() {
  const desdeUrl = new URLSearchParams(window.location.search).get('i')
  if (desdeUrl) return normalizarCodigo(desdeUrl)
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function recordar(codigo: string) {
  try {
    localStorage.setItem(STORAGE_KEY, codigo)
  } catch {
    // Sin almacenamiento: solo se pierde recordar la invitación en la próxima visita.
  }
}

const mensajeDe = (err: unknown) => (err instanceof Error ? err.message : 'No pudimos cargar tu invitación.')

export function useInvitacion() {
  const [state, setState] = useState<EstadoInvitacion>(() =>
    codigoInicial() ? { estado: 'cargando' } : { estado: 'sin-invitacion' },
  )

  useEffect(() => {
    const codigo = codigoInicial()
    if (!codigo) return
    let vigente = true
    obtenerInvitacion(codigo)
      .then((invitacion) => {
        if (!vigente) return
        recordar(invitacion.codigo)
        setState({ estado: 'lista', invitacion })
      })
      .catch((err: unknown) => vigente && setState({ estado: 'error', error: mensajeDe(err) }))
    return () => {
      vigente = false
    }
  }, [])

  const buscarPorNombre = useCallback(async (nombre: string) => {
    setState({ estado: 'cargando' })
    try {
      const invitacion = await buscarInvitacionPorNombre(nombre)
      recordar(invitacion.codigo)
      setState({ estado: 'lista', invitacion })
    } catch (err) {
      setState({ estado: 'error', error: mensajeDe(err) })
    }
  }, [])

  const guardarRespuesta = useCallback((respuesta: Respuesta) => {
    setState((s) => (s.estado === 'lista' ? { estado: 'lista', invitacion: { ...s.invitacion, respuesta } } : s))
  }, [])

  return { state, buscarPorNombre, guardarRespuesta }
}

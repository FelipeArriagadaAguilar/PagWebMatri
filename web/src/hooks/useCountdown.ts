import { useEffect, useState } from 'react'

export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  /** true cuando ya llegó la fecha. */
  done: boolean
}

function partsUntil(target: number, now: number): CountdownParts {
  const diff = Math.max(0, target - now)
  const totalSeconds = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    done: diff === 0,
  }
}

/** Cuenta regresiva hasta `isoDate`, actualizada cada segundo. */
export function useCountdown(isoDate: string): CountdownParts {
  const target = new Date(isoDate).getTime()
  const [parts, setParts] = useState(() => partsUntil(target, Date.now()))

  useEffect(() => {
    const tick = () => setParts(partsUntil(target, Date.now()))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [target])

  return parts
}

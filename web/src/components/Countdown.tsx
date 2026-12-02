import { useCountdown } from '../hooks/useCountdown.ts'

const pad = (n: number) => String(n).padStart(2, '0')

export function Countdown({ isoDate }: { isoDate: string }) {
  const { days, hours, minutes, seconds, done } = useCountdown(isoDate)

  if (done) {
    return <p className="font-display text-3xl text-dark-pink italic">¡Llegó el gran día!</p>
  }

  const units = [
    { value: String(days), label: days === 1 ? 'día' : 'días' },
    { value: pad(hours), label: 'horas' },
    { value: pad(minutes), label: 'min' },
    { value: pad(seconds), label: 'seg' },
  ]

  return (
    <div role="timer" aria-label={`Faltan ${days} días, ${hours} horas y ${minutes} minutos`}>
      <p className="eyebrow mb-4 text-dark-pink" aria-hidden>
        Faltan
      </p>
      <div className="flex items-start gap-2 sm:gap-4" aria-hidden>
        {units.map((unit, i) => (
          <div key={unit.label} className="flex items-start gap-2 sm:gap-4">
            {i > 0 && (
              <span className="font-display text-3xl leading-none text-medium-green/60 sm:text-4xl">·</span>
            )}
            <div className="flex min-w-[2.6ch] flex-col items-center">
              <span className="font-display text-4xl leading-none font-light tabular-nums sm:text-5xl">
                {unit.value}
              </span>
              <span className="mt-2 text-[0.68rem] tracking-[0.2em] text-dark-green/70 uppercase">
                {unit.label}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

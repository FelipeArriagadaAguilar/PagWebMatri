import type { ReactNode } from 'react'

/** Ramita de olivo de línea fina, inspirada en las referencias botánicas (REF/ y TIPOGRAFIA/3.jpg). */
export function Sprig({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      aria-hidden
      className={className}
    >
      <path d="M4 12h112" />
      {[24, 42, 60, 78, 96].map((x) => (
        <g key={x}>
          <path d={`M${x} 12c3-6 9-8 13-7-2 5-8 8-13 7z`} />
          <path d={`M${x} 12c3 6 9 8 13 7-2-5-8-8-13-7z`} />
        </g>
      ))}
    </svg>
  )
}

interface SectionProps {
  id: string
  eyebrow: string
  title: string
  children: ReactNode
  className?: string
}

export function Section({ id, eyebrow, title, children, className = '' }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`px-4 py-20 sm:px-6 sm:py-28 ${className}`}>
      <div className="mx-auto max-w-5xl">
        <header className="mb-12 text-center sm:mb-16">
          <p className="eyebrow text-dark-pink">{eyebrow}</p>
          <h2 id={`${id}-title`} className="mt-3 font-display text-4xl font-light sm:text-5xl">
            {title}
          </h2>
          <Sprig className="mx-auto mt-5 w-28 text-medium-green" />
        </header>
        {children}
      </div>
    </section>
  )
}

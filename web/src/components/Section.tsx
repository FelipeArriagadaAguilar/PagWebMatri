import type { ReactNode } from 'react'
import type { Photo } from '../config/wedding.ts'

/** Hojita de línea fina, como las de la fecha del parte ("06 ◊ 03 ◊ 2027"). */
export function Hojita({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 20" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M6 1C10 6 10 13 6 19C2 13 2 6 6 1Z M6 5V17" />
    </svg>
  )
}

interface SectionProps {
  id: string
  eyebrow?: string
  title: string
  children: ReactNode
  /** Pintura de fondo, suavizada para que el contenido se lea. */
  fondo?: Photo
  className?: string
}

/** Hoja con título en mayúsculas romanas, para las secciones con formularios (confirmar, regalos). */
export function Section({ id, eyebrow, title, children, fondo, className = '' }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`hoja bg-paper px-6 py-16 sm:px-10 ${className}`}>
      {fondo && (
        <img src={fondo.src} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-30" />
      )}
      <div className="relative">
        <header className="mb-10 text-center">
          {eyebrow && <p className="eyebrow text-rose">{eyebrow}</p>}
          <h2 id={`${id}-title`} className="mt-3 font-title text-4xl text-forest sm:text-5xl">
            {title}
          </h2>
        </header>
        {children}
      </div>
    </section>
  )
}

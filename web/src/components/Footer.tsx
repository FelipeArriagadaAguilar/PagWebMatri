import { coupleNames, numericDate } from '../config/wedding.ts'
import { Sprig } from './Section.tsx'

export function Footer() {
  return (
    <footer className="border-t border-medium-green/15 px-4 py-14 text-center">
      <Sprig className="mx-auto w-24 text-medium-green" />
      <p className="mt-5 font-display text-3xl">{coupleNames}</p>
      <p className="mt-2 text-sm tracking-[0.3em] text-dark-green/70">{numericDate}</p>
    </footer>
  )
}

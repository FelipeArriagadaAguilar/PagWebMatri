import { wedding } from '../config/wedding.ts'

const links = [
  { href: '#lugar', label: 'Lugar' },
  { href: '#cronograma', label: 'Cronograma' },
  { href: '#dresscode', label: 'Dress code' },
  { href: '#confirmar', label: 'Confirmar' },
  { href: '#regalos', label: 'Regalos' },
]

export function Nav() {
  const { novia, novio } = wedding.pareja
  return (
    <header className="sticky top-0 z-40 border-b border-medium-green/15 bg-cream/90 backdrop-blur">
      <nav
        aria-label="Secciones"
        className="mx-auto flex h-14 max-w-5xl items-center justify-center px-4 sm:justify-between sm:px-6"
      >
        <a href="#inicio" className="hidden font-display text-xl sm:block">
          {novia[0]} <span className="text-dark-pink italic">&amp;</span> {novio[0]}
        </a>
        <ul className="flex gap-3 overflow-x-auto text-[0.62rem] font-medium tracking-[0.14em] whitespace-nowrap uppercase sm:gap-8 sm:text-xs sm:tracking-[0.18em]">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="transition-colors hover:text-dark-pink">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

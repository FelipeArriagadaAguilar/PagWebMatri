import { wedding } from '../config/wedding.ts'

export function NoKidsNotice() {
  const { titulo, texto } = wedding.sinNinos
  return (
    <section aria-labelledby="sin-ninos-title" className="px-4 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-dark-pink/25 bg-light-pink/45 px-6 py-10 text-center sm:px-12">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="mx-auto h-8 w-8 text-dark-pink"
        >
          <path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z" />
        </svg>
        <h2 id="sin-ninos-title" className="mt-4 font-display text-3xl sm:text-4xl">
          {titulo}
        </h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-dark-green/85">{texto}</p>
      </div>
    </section>
  )
}

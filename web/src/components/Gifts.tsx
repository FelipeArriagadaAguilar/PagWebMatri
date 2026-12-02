import { useState } from 'react'
import { wedding, type BankTransfer } from '../config/wedding.ts'
import { Section } from './Section.tsx'

function TransferCard({ data }: { data: BankTransfer }) {
  const [copied, setCopied] = useState(false)
  const rows: [string, string][] = [
    ['Titular', data.titular],
    ['RUT', data.rut],
    ['Banco', data.banco],
    ['Tipo de cuenta', data.tipoCuenta],
    ['N° de cuenta', data.numeroCuenta],
    ['Email', data.email],
  ]

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rows.map(([k, v]) => `${k}: ${v}`).join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // Sin permiso de portapapeles: los datos siguen visibles para copiarlos a mano.
    }
  }

  return (
    <div className="rounded-3xl border border-medium-green/20 bg-white/40 px-6 py-8 text-left sm:px-8">
      <p className="eyebrow text-dark-pink">Transferencia</p>
      <dl className="mt-5 space-y-3">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-4 border-b border-medium-green/15 pb-2">
            <dt className="text-sm text-dark-green/70">{label}</dt>
            <dd className="font-medium break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={copy}
        className="mt-6 w-full rounded-full bg-dark-green px-6 py-3 text-xs font-medium tracking-[0.2em] text-cream uppercase transition-colors hover:bg-medium-green"
      >
        {copied ? '¡Datos copiados!' : 'Copiar datos'}
      </button>
    </div>
  )
}

export function Gifts() {
  const { mensaje, listaUrl, transferencia } = wedding.regalos
  const photo = wedding.imagenes.conPerrito
  const hasOptions = Boolean(listaUrl || transferencia)

  return (
    <Section id="regalos" eyebrow="Con cariño" title="Lista de regalos">
      <div className="grid items-center gap-12 md:grid-cols-[1fr_1.1fr] md:gap-16">
        <img
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          className="mx-auto aspect-[4/5] w-full max-w-xs rounded-b-full object-cover object-[45%_50%] md:order-2 md:max-w-sm"
        />

        <div className="mx-auto max-w-md text-center md:order-1">
          <p className="font-display text-2xl leading-snug sm:text-3xl">{mensaje}</p>

          <div className="mt-10 space-y-6">
            {transferencia && <TransferCard data={transferencia} />}
            {listaUrl && (
              <a
                href={listaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-full border border-dark-green px-8 py-3 text-xs font-medium tracking-[0.2em] uppercase transition-colors hover:bg-dark-green hover:text-cream"
              >
                Ver lista de regalos
              </a>
            )}
            {!hasOptions && (
              <p className="rounded-3xl border border-dashed border-medium-green/40 px-6 py-8 text-dark-green/75">
                Muy pronto compartiremos aquí los datos para regalos.
              </p>
            )}
          </div>
        </div>
      </div>
    </Section>
  )
}

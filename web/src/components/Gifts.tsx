import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { wedding, type BankTransfer } from '../config/wedding.ts'
import { Section } from './Section.tsx'

function filasTransferencia(data: BankTransfer): [string, string][] {
  return [
    ['Titular', data.titular],
    ['RUT', data.rut],
    ['Banco', data.banco],
    ['Tipo de cuenta', data.tipoCuenta],
    ['N° de cuenta', data.numeroCuenta],
    ['Email', data.email],
  ]
}

/** QR con los datos de la transferencia, en verde oscuro sobre fondo transparente (paleta de la web). */
function useQr(texto: string) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let vigente = true
    QRCode.toDataURL(texto, {
      width: 480,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0d2b0fff', light: '#00000000' },
    })
      .then((url) => vigente && setSrc(url))
      .catch(() => vigente && setSrc(null))
    return () => {
      vigente = false
    }
  }, [texto])
  return src
}

function Opcion({ numero, titulo }: { numero: number; titulo: string }) {
  return (
    <p className="eyebrow text-dark-pink">
      Opción {numero} · {titulo}
    </p>
  )
}

/** Opción 1: la lista de experiencias en invitalo.cl. Sin link todavía, avisa que viene pronto. */
function ListaCard({ url }: { url: string | null }) {
  return (
    <div className="rounded-3xl border border-medium-green/20 bg-white/40 px-6 py-8 text-left sm:px-8">
      <Opcion numero={1} titulo="Lista de regalos" />
      <p className="mt-4 leading-relaxed text-dark-green/85">
        Armamos una lista de experiencias para nuestro viaje: ramen en Tokio, un ryokan en Hakone, el tren bala y
        más. Elige la que más te guste y aporta en línea.
      </p>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-6 block w-full rounded-full bg-dark-green px-6 py-3 text-center text-xs font-medium tracking-[0.2em] text-cream uppercase transition-colors hover:bg-medium-green"
        >
          Ver lista de regalos
        </a>
      ) : (
        <p className="mt-6 rounded-full border border-dashed border-medium-green/40 px-6 py-3 text-center text-xs font-medium tracking-[0.2em] text-dark-green/60 uppercase">
          Muy pronto
        </p>
      )}
    </div>
  )
}

function TransferCard({ data }: { data: BankTransfer }) {
  const [copied, setCopied] = useState(false)
  const rows = filasTransferencia(data)
  const texto = rows.map(([k, v]) => `${k}: ${v}`).join('\n')
  const qr = useQr(texto)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // Sin permiso de portapapeles: los datos siguen visibles para copiarlos a mano.
    }
  }

  return (
    <div className="rounded-3xl border border-medium-green/20 bg-white/40 px-6 py-8 text-left sm:px-8">
      <Opcion numero={2} titulo="Transferencia" />
      <p className="mt-4 leading-relaxed text-dark-green/85">Si prefieres, también puedes transferirnos directamente.</p>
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

      {qr && (
        <div className="mt-6 hidden items-center gap-5 rounded-2xl border border-medium-green/15 bg-cream/70 p-4 sm:flex">
          <img src={qr} alt="Código QR con los datos de la transferencia" className="h-28 w-28 shrink-0" />
          <p className="text-sm leading-relaxed text-dark-green/80">
            ¿Estás en el computador? Escanea este código con la cámara de tu celular y tendrás los datos listos para
            pegar en la app de tu banco.
          </p>
        </div>
      )}
    </div>
  )
}

export function Gifts() {
  const { mensaje, listaUrl, transferencia } = wedding.regalos
  const photo = wedding.imagenes.conPerrito
  return (
    <Section id="regalos" eyebrow="Con cariño" title="Lista de regalos">
      <div className="grid items-start gap-12 md:grid-cols-[1fr_1.1fr] md:gap-16">
        <img
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          className="mx-auto aspect-[4/5] w-full max-w-xs rounded-b-full object-cover object-[45%_50%] md:sticky md:top-24 md:order-2 md:max-w-sm"
        />

        <div className="mx-auto max-w-md text-center md:order-1">
          <p className="font-display text-2xl leading-snug sm:text-3xl">{mensaje}</p>

          <div className="mt-10 space-y-6">
            <ListaCard url={listaUrl} />
            {transferencia && <TransferCard data={transferencia} />}
          </div>
        </div>
      </div>
    </Section>
  )
}

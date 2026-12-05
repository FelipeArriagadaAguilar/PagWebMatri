import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { wedding, type BankTransfer } from '../config/wedding.ts'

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

const MOSTRAR_QR = false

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
    <div className="rounded-3xl border border-paper/60 bg-paper/90 px-6 py-7 text-left shadow-[0_8px_30px_rgb(0_0_0/0.12)] backdrop-blur-sm sm:px-7">
      <Opcion numero={1} titulo="Lista de regalos" />
      <p className="mt-4 leading-relaxed text-dark-green/85">
        Armamos una lista de experiencias para nuestro viaje a Japón: cócteles en Shibuya Sky, un ryokan en Hakone, el tren bala y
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
    <div className="rounded-3xl border border-paper/60 bg-paper/90 px-6 py-7 text-left shadow-[0_8px_30px_rgb(0_0_0/0.12)] backdrop-blur-sm sm:px-7">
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

      {/* QR oculto por ahora (deja ver al perrito de la pintura). Para mostrarlo: MOSTRAR_QR = true. */}
      {MOSTRAR_QR && qr && (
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

/** Hoja 5 · Regalos, sobre la pintura del perrito junto a la laguna. */
export function Gifts() {
  const { intro, gracias, listaUrl, transferencia } = wedding.regalos
  const fondo = wedding.imagenes.regalos
  return (
    <section id="regalos" aria-labelledby="regalos-title" className="hoja">
      {/* Cielo de la pintura detrás del texto, y la pintura entera abajo (a lo ancho) para que el perrito quede a la vista. */}
      <img src={fondo.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top" />
      <img
        src={fondo.src}
        alt={fondo.alt}
        loading="lazy"
        className="absolute inset-x-0 bottom-0 w-full [mask-image:linear-gradient(to_bottom,transparent,#000_30%)]"
      />
      <div className="relative px-5 pt-8 pb-[min(74vw,26.5rem)] sm:px-8">
        <h2 id="regalos-title" className="text-right font-title text-5xl text-forest sm:text-6xl">
          Regalos
        </h2>
        <p className="mt-5 text-[0.98rem] leading-relaxed text-forest">{intro}</p>
        <div className="mt-6 space-y-5">
          <ListaCard url={listaUrl} />
          {transferencia && <TransferCard data={transferencia} />}
        </div>
        <p className="mt-6 rounded-2xl bg-paper/80 px-5 py-4 text-center text-[0.98rem] leading-relaxed text-forest backdrop-blur-sm">
          {gracias}
        </p>
      </div>
    </section>
  )
}

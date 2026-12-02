import { pendingFields } from '../config/wedding.ts'

/** Aviso solo para desarrollo: lista los datos que faltan en src/config/wedding.ts. Nunca se publica. */
export function PendingBanner() {
  const pending = pendingFields()
  if (pending.length === 0) return null

  return (
    <div className="bg-yellow-green px-4 py-2 text-center text-xs text-dark-green">
      <strong className="font-semibold">Solo en desarrollo:</strong> faltan datos en src/config/wedding.ts →{' '}
      {pending.join(', ')}
    </div>
  )
}

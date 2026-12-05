import { Cierre, Cronograma, Importante, Lugar, Nav, Portada, Vestimenta } from './components/Hojas.tsx'
import { InvitationBanner } from './components/InvitationBanner.tsx'
import { Rsvp } from './components/Rsvp.tsx'
import { Gifts } from './components/Gifts.tsx'
import { PendingBanner } from './components/PendingBanner.tsx'
import { useInvitacion } from './rsvp/useInvitacion.ts'

/**
 * Una sola página que recorre las hojas del parte: Save the Date, Lugar, Cronograma, Vestimenta,
 * Importante, Confirmar, Regalos y "Nos vemos para celebrar". En el computador se ve como una columna
 * del ancho de un celular, igual que el parte impreso.
 */
export default function App() {
  const { state, buscarPorNombre, guardarRespuesta } = useInvitacion()

  return (
    <div className="mx-auto min-h-screen max-w-[36rem] bg-paper shadow-[0_0_60px_rgb(28_58_28/0.15)]">
      {import.meta.env.DEV && <PendingBanner />}
      <Nav />
      <main>
        <Portada />
        {state.estado === 'lista' && <InvitationBanner invitacion={state.invitacion} />}
        <Lugar />
        <Cronograma />
        <Vestimenta />
        <Importante />
        <Rsvp state={state} onBuscar={buscarPorNombre} onRespondida={guardarRespuesta} />
        <Gifts />
      </main>
      <Cierre />
    </div>
  )
}

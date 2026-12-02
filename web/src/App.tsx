import { Nav } from './components/Nav.tsx'
import { Hero } from './components/Hero.tsx'
import { InvitationBanner } from './components/InvitationBanner.tsx'
import { NoKidsNotice } from './components/NoKidsNotice.tsx'
import { Venue } from './components/Venue.tsx'
import { PhotoBand } from './components/PhotoBand.tsx'
import { Schedule } from './components/Schedule.tsx'
import { DressCode } from './components/DressCode.tsx'
import { Rsvp } from './components/Rsvp.tsx'
import { Gifts } from './components/Gifts.tsx'
import { Footer } from './components/Footer.tsx'
import { PendingBanner } from './components/PendingBanner.tsx'
import { wedding } from './config/wedding.ts'
import { useInvitacion } from './rsvp/useInvitacion.ts'

export default function App() {
  const { state, buscarPorNombre, guardarRespuesta } = useInvitacion()

  return (
    <>
      {import.meta.env.DEV && <PendingBanner />}
      <Nav />
      <main>
        <Hero />
        {state.estado === 'lista' && <InvitationBanner invitacion={state.invitacion} />}
        <NoKidsNotice />
        <Venue />
        <PhotoBand photo={wedding.imagenes.lagoVolcan} />
        <Schedule />
        <DressCode />
        <Rsvp state={state} onBuscar={buscarPorNombre} onRespondida={guardarRespuesta} />
        <Gifts />
      </main>
      <Footer />
    </>
  )
}

/**
 * Configuración central de la web del matrimonio.
 *
 * Todo el contenido visible de la web sale de este archivo.
 * Para cambiar un texto, una hora o un dato, edítalo aquí; no hace falta tocar los componentes.
 *
 * Origen de cada dato:
 *   - Nombres y cronograma ........ CRONOGRAMA/CRONOGRAMA.xlsx
 *   - Dress code e invitación ..... TIPOGRAFIA/DRESS CODE.docx
 *   - Fecha ....................... confirmada por los novios (06.03.2027)
 *   - Hora ........................ "Citación de invitados" del cronograma (18:00)
 *   - Fotos ....................... FOTOS/ y REF/foto-animada.png, copiadas a public/images/
 *
 * Los campos en `null` siguen pendientes. Mientras lo estén, la web muestra "Por confirmar"
 * y, solo en modo desarrollo (`npm run dev`), aparece un aviso con la lista de pendientes.
 * Los textos marcados como BORRADOR no venían en los insumos: son propuestas para revisar.
 */

export interface ScheduleItem {
  /** Hora en formato 24 h, por ejemplo "18:30". */
  hora: string
  titulo: string
  detalle?: string
}

export interface BankTransfer {
  titular: string
  rut: string
  banco: string
  tipoCuenta: string
  numeroCuenta: string
  email: string
}

export interface Photo {
  src: string
  alt: string
}

export interface WeddingConfig {
  sitio: {
    /** Dirección pública de la web, terminada en "/". Se usa para la imagen al compartir el link. */
    url: string
  }
  rsvp: {
    /** URL de la aplicación web de Apps Script (termina en /exec). null = confirmaciones aún no conectadas. */
    apiUrl: string | null
    /** Texto de la fecha límite, tal como se muestra. */
    fechaLimite: string
    /** Contacto por si alguien tiene problemas con su link. */
    contacto: string
  }
  pareja: {
    novia: string
    novio: string
  }
  fecha: {
    /** Fecha y hora de inicio con zona horaria explícita. Alimenta la cuenta regresiva. */
    iso: string
    /** Zona horaria usada para mostrar la fecha, aunque el invitado esté en otro país. */
    zonaHoraria: string
  }
  lugar: {
    nombre: string | null
    direccion: string | null
    comuna: string | null
    /** Link de Google Maps o Waze para el botón "Cómo llegar". */
    mapsUrl: string | null
    nota: string | null
  }
  sinNinos: {
    titulo: string
    texto: string
  }
  cronograma: ScheduleItem[]
  dressCode: {
    estilo: string
    intro: string
    grupos: { titulo: string; texto: string; destacado: string }[]
    abrigo: string
    cierre: string
  }
  regalos: {
    mensaje: string
    /** Link a una lista de novios en una tienda, si la hay. */
    listaUrl: string | null
    transferencia: BankTransfer | null
  }
  /** Textos de invitación personal (para una futura invitación por invitado). Aún no se muestran. */
  invitacion: {
    sinAcompanante: string
    conAcompanante: string
  }
  imagenes: {
    ilustracion: Photo
    cascada: Photo
    conPerrito: Photo
    mirador: Photo
    lagoVolcan: Photo
  }
}

/** Prefijo de las rutas públicas ("/" en local, "/PagWebMatri/" en GitHub Pages). */
const BASE: string = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'

export const wedding: WeddingConfig = {
  sitio: {
    url: 'https://felipearriagadaaguilar.github.io/PagWebMatri/',
  },

  rsvp: {
    // URL pública por diseño (no es un secreto): ver apps-script/LEEME.md.
    apiUrl:
      'https://script.google.com/macros/s/AKfycbzeoHhVsstgB606n6vnjLD60J0b-3RA0BOJDgMlvm6GgDZn34tTh_bJ3Fs-BjWETwGs/exec',
    fechaLimite: '31 de enero de 2027',
    contacto: 'Escríbenos por WhatsApp a Jose o Feli',
  },

  pareja: {
    novia: 'Jose',
    novio: 'Felipe',
  },

  fecha: {
    // Sábado 6 de marzo de 2027, 18:00. En marzo Chile está en horario de verano (UTC-3).
    iso: '2027-03-06T18:00:00-03:00',
    zonaHoraria: 'America/Santiago',
  },

  // Desde la planilla (CONFIG) y catamapueventos.cl.
  lugar: {
    nombre: 'Catamapu Eventos',
    direccion: 'Paradero 24 ½ Lonquén Sur',
    comuna: 'Calera de Tango',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Catamapu+Eventos+Calera+de+Tango',
    nota: 'El lugar cuenta con estacionamiento.',
  },

  // BORRADOR: texto propuesto, no venía en los insumos.
  sinNinos: {
    titulo: 'Celebración solo para adultos',
    texto:
      'Queremos mucho a sus hijos, pero esta vez hemos pensado una noche solo para adultos. Gracias por ayudarnos a que así sea y por venir a disfrutarla con nosotros.',
  },

  // Desde CRONOGRAMA.xlsx. Se dejaron fuera los hitos internos de organización:
  // "Fotos de los novios", "Discursos entre platos", "Ramo y shot cam" y "Retirar regalos, torta y cotillón".
  cronograma: [
    { hora: '18:00', titulo: 'Llegada de invitados', detalle: 'Los esperamos para recibirlos.' },
    { hora: '18:30', titulo: 'Ceremonia civil' },
    { hora: '19:15', titulo: 'Cóctel de bienvenida' },
    { hora: '20:45', titulo: 'Cena', detalle: 'Entrada de los novios y comienzo de la cena.' },
    { hora: '22:30', titulo: 'Baile de los novios', detalle: 'Primer baile y baile con los papás.' },
    { hora: '23:00', titulo: 'Fiesta' },
    { hora: '01:00', titulo: 'Bajón' },
    { hora: '03:00', titulo: 'Fin de la fiesta' },
  ],

  // Desde DRESS CODE.docx. El estilo "Formal", los títulos y los destacados resumen el texto original.
  dressCode: {
    estilo: 'Formal',
    intro: 'Queremos verlos increíbles y elegantes para esta ocasión tan especial.',
    grupos: [
      {
        titulo: 'Ellas',
        texto:
          'Para las mujeres, la invitación es a lucir vestido largo. Les pedimos reservar el blanco exclusivamente para la novia.',
        destacado: 'Vestido largo · blanco solo para la novia',
      },
      {
        titulo: 'Ellos',
        texto:
          'Para los hombres, el accesorio indicado será la corbata. La humita o corbatín estará reservado únicamente para el novio, ¡queremos que sea el único en llevarla!',
        destacado: 'Corbata · humita solo para el novio',
      },
    ],
    abrigo:
      'Además, en la noche puede refrescar, así que no olviden traer un abrigo para seguir celebrando cómodamente.',
    cierre:
      'Agradecemos mucho que nos ayuden a mantener la armonía y elegancia de esta celebración. 🤍',
  },

  regalos: {
    // Mismo espíritu que el texto de la lista en invitalo.cl.
    mensaje:
      'Lo más importante para nosotros es que nos acompañen. Si además quieren regalarnos algo, estamos soñando con nuestra luna de miel en Japón: pueden aportar con una transferencia.',
    listaUrl: null, // PENDIENTE: link público de la lista en invitalo.cl (aparece al publicarla)
    // Publicado a propósito en la web para recibir transferencias.
    transferencia: {
      titular: 'Felipe Arriagada',
      rut: '19.113.194-0',
      banco: 'Banco de Chile',
      tipoCuenta: 'Cuenta corriente',
      numeroCuenta: '00-405-06675-09',
      email: 'felipe.arriagada.28@gmail.com',
    },
  },

  // Desde DRESS CODE.docx.
  invitacion: {
    sinAcompanante:
      'Hemos preparado cada detalle pensando en quiénes nos acompañarán, por eso esta invitación es personal y no incluye acompañante.',
    conAcompanante:
      'Hemos reservado dos lugares especialmente para ti, por lo que esta invitación incluye un acompañante.',
  },

  // Solo fotos definitivas. Las referencias (moodboard, tipografías, paleta) quedan en REF/ y TIPOGRAFIA/,
  // fuera de public/, y nunca se publican. `npm run build` lo comprueba (scripts/check-public-images.mjs).
  imagenes: {
    ilustracion: {
      src: `${BASE}images/ilustracion-novios-acuarela.jpg`,
      alt: 'Ilustración en acuarela de Jose y Felipe dándose un beso, vestidos de novios, junto a sus dos perritos',
    },
    cascada: {
      src: `${BASE}images/novios-cascada.jpg`,
      alt: 'Jose y Felipe frente a una cascada entre rocas',
    },
    conPerrito: {
      src: `${BASE}images/novios-con-perrito.jpg`,
      alt: 'Jose y Felipe sonriendo junto a su perrito negro',
    },
    mirador: {
      src: `${BASE}images/novios-mirador-bosque.jpg`,
      alt: 'Jose y Felipe en un mirador rodeados de árboles',
    },
    lagoVolcan: {
      src: `${BASE}images/novios-lago-volcan.jpg`,
      alt: 'Jose y Felipe al atardecer frente a un lago con un volcán nevado de fondo',
    },
  },
}

/** Lista legible de los datos que aún faltan. Se muestra solo en modo desarrollo. */
export function pendingFields(config: WeddingConfig = wedding): string[] {
  const pending: string[] = []
  if (!config.lugar.nombre) pending.push('lugar.nombre')
  if (!config.lugar.direccion) pending.push('lugar.direccion')
  if (!config.lugar.comuna) pending.push('lugar.comuna')
  if (!config.lugar.mapsUrl) pending.push('lugar.mapsUrl')
  if (!config.rsvp.apiUrl) pending.push('rsvp.apiUrl (confirmaciones en modo demo: usa ?i=DEMO)')
  if (!config.regalos.transferencia && !config.regalos.listaUrl) {
    pending.push('regalos.transferencia o regalos.listaUrl')
  }
  return pending
}

/** "Jose & Felipe" */
export const coupleNames = `${wedding.pareja.novia} & ${wedding.pareja.novio}`

/** "sábado 6 de marzo de 2027" */
export const longDate = new Intl.DateTimeFormat('es-CL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: wedding.fecha.zonaHoraria,
})
  .format(new Date(wedding.fecha.iso))
  .replace(',', '')

/** "06.03.2027" */
export const numericDate = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: wedding.fecha.zonaHoraria,
})
  .format(new Date(wedding.fecha.iso))
  .replace(/[-/]/g, '.')

/** "18:00" */
export const startTime = new Intl.DateTimeFormat('es-CL', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: wedding.fecha.zonaHoraria,
}).format(new Date(wedding.fecha.iso))

/**
 * Configuración central de la web del matrimonio.
 *
 * Todo el contenido visible de la web sale de este archivo.
 * Para cambiar un texto, una hora o un dato, edítalo aquí; no hace falta tocar los componentes.
 *
 * Origen: el parte "Josefina y Felipe.pdf" (diseño de Jose): lugar, cronograma, vestimenta,
 * regalos e "Importante". Las pinturas de cada sección salen de ese mismo parte (public/images/).
 */

export interface ScheduleItem {
  /** Hora en formato 24 h, por ejemplo "18:30". */
  hora: string
  titulo: string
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

/** Los textos de vestimenta admiten **negritas** (entre dos asteriscos). */
export interface WeddingConfig {
  sitio: {
    /** Dirección pública de la web, terminada en "/". Se usa para la imagen al compartir el link. */
    url: string
  }
  rsvp: {
    /** URL de la aplicación web de Apps Script (termina en /exec). null = confirmaciones en modo demo. */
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
    /** Fecha y hora de la citación, con zona horaria explícita. Alimenta la cuenta regresiva. */
    iso: string
    zonaHoraria: string
  }
  lugar: {
    nombre: string
    direccion: string
    comuna: string
    /** Link de Google Maps para el botón "Cómo llegar". */
    mapsUrl: string
  }
  cronograma: ScheduleItem[]
  vestimenta: {
    intro: string
    mujeres: string
    hombres: string
    cierre: string
  }
  importante: {
    intro: string
    adultos: { titulo: string; texto: string }
    acompanante: { titulo: string; texto: string }
    estacionamiento: string
  }
  regalos: {
    intro: string
    gracias: string
    /** Link público de la lista en invitalo.cl. null = todavía no publicada ("Muy pronto"). */
    listaUrl: string | null
    transferencia: BankTransfer | null
  }
  /** Textos de la invitación personal (cuando la web se abre con un link de invitado). */
  invitacion: {
    sinAcompanante: string
    conAcompanante: string
  }
  imagenes: {
    ilustracion: Photo
    lugar: Photo
    cronograma: Photo
    vestimentaFondo: Photo
    vestimentaNovia: Photo
    vestimentaNovio: Photo
    vestimentaFlores: Photo
    regalos: Photo
    importante: Photo
    cierre: Photo
  }
}

/** Prefijo de las rutas públicas ("/" en local, "/PagWebMatri/" en GitHub Pages). */
const BASE: string = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'
const img = (archivo: string, alt: string): Photo => ({ src: `${BASE}images/${archivo}`, alt })

export const wedding: WeddingConfig = {
  sitio: {
    url: 'https://felipearriagadaaguilar.github.io/PagWebMatri/',
  },

  rsvp: {
    // URL pública por diseño (no es un secreto): ver apps-script/LEEME.md.
    apiUrl:
      'https://script.google.com/macros/s/AKfycbzeoHhVsstgB606n6vnjLD60J0b-3RA0BOJDgMlvm6GgDZn34tTh_bJ3Fs-BjWETwGs/exec',
    fechaLimite: '6 de febrero de 2027',
    contacto: 'Escríbenos por WhatsApp a Jose o Feli',
  },

  pareja: {
    novia: 'Josefina',
    novio: 'Felipe',
  },

  fecha: {
    // Sábado 6 de marzo de 2027, citación 17:30. En marzo Chile está en horario de verano (UTC-3).
    iso: '2027-03-06T17:30:00-03:00',
    zonaHoraria: 'America/Santiago',
  },

  lugar: {
    nombre: 'Catamapu Centro de Eventos',
    direccion: 'Av. Lonquén Sur 18960',
    comuna: 'Talagante, Región Metropolitana',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Catamapu+Centro+de+Eventos+Av.+Lonqu%C3%A9n+Sur+18960+Talagante',
  },

  // Del parte. Ahí el bloque de las 22:30 dice "Cena" dos veces; se dejó como "Fiesta" (revisar con Jose).
  cronograma: [
    { hora: '17:30', titulo: 'Citación invitados' },
    { hora: '18:00', titulo: 'Ceremonia civil' },
    { hora: '19:00', titulo: 'Cóctel' },
    { hora: '20:45', titulo: 'Cena' },
    { hora: '22:30', titulo: 'Fiesta' },
    { hora: '03:00', titulo: 'Cierre' },
  ],

  vestimenta: {
    intro: 'Queremos verlos increíbles y elegantes para esta ocasión tan especial.',
    mujeres:
      'Para las mujeres, la invitación es a lucir vestido largo. Les pedimos reservar **el blanco exclusivamente para la novia**.',
    hombres:
      'Para los hombres, el accesorio indicado será la corbata. **La humita o corbatín estará reservado únicamente para el novio**, ¡queremos que sea el único en llevarla!',
    cierre: 'Agradecemos mucho que nos ayuden a mantener la armonía y elegancia de esta celebración.',
  },

  importante: {
    intro: 'Para que podamos disfrutar juntos de este día tan especial, queremos compartir algunos detalles:',
    adultos: {
      titulo: 'Una celebración solo para adultos',
      texto: 'Hemos preparado esta celebración exclusivamente para adultos.',
    },
    acompanante: {
      titulo: 'Sobre tu invitación',
      texto: 'Te invitamos a revisar si tu invitación contempla un acompañante (+1), ya que los cupos son personalizados.',
    },
    estacionamiento: 'El lugar cuenta con estacionamientos disponibles para nuestros invitados.',
  },

  regalos: {
    intro: '¡Tu cariño es nuestro mejor regalo! Si deseas hacernos un regalo, hemos dispuesto dos alternativas:',
    gracias: '¡Muchas gracias por acompañarnos y ser parte de este momento tan especial!',
    listaUrl: 'https://invitalo.cl/regalos/8WDRY3GB',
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

  invitacion: {
    sinAcompanante:
      'Hemos preparado cada detalle pensando en quiénes nos acompañarán, por eso esta invitación es personal y no incluye acompañante.',
    conAcompanante:
      'Hemos reservado dos lugares especialmente para ti, por lo que esta invitación incluye un acompañante.',
  },

  imagenes: {
    ilustracion: img(
      'ilustracion-novios-acuarela.jpg',
      'Ilustración en acuarela de Josefina y Felipe dándose un beso, vestidos de novios, junto a sus dos perritos',
    ),
    lugar: img('lugar-pradera.jpg', 'Pintura de una pareja de novios corriendo por una pradera verde'),
    cronograma: img('cronograma-rio.jpg', 'Pintura impresionista de un río con sauces y bruma'),
    vestimentaFondo: img('vestimenta-fondo.jpg', ''),
    vestimentaNovia: img('vestimenta-novia.jpg', 'Acuarela de una novia de vestido blanco con un ramo'),
    vestimentaNovio: img('vestimenta-novio.jpg', 'Acuarela de un novio de traje oscuro y humita'),
    vestimentaFlores: img('vestimenta-flores.jpg', ''),
    regalos: img('regalos-paisaje.jpg', 'Pintura de un perrito negro sentado en el pasto junto a una laguna'),
    importante: img('importante-atardecer.jpg', ''),
    cierre: img('cierre-flores.jpg', ''),
  },
}

/** Lista legible de los datos que aún faltan. Se muestra solo en modo desarrollo. */
export function pendingFields(config: WeddingConfig = wedding): string[] {
  const pending: string[] = []
  if (!config.rsvp.apiUrl) pending.push('rsvp.apiUrl (confirmaciones en modo demo: usa ?i=DEMO)')
  if (!config.regalos.listaUrl) pending.push('regalos.listaUrl (link de invitalo.cl)')
  return pending
}

/** "Josefina y Felipe" */
export const coupleNames = `${wedding.pareja.novia} y ${wedding.pareja.novio}`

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

/** ["06", "03", "2027"] */
export const dateParts = numericDate.split('.')

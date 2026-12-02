import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { coupleNames, longDate, numericDate, wedding } from './src/config/wedding.ts'

/**
 * Rellena el <title> y las etiquetas para compartir el link (WhatsApp, redes)
 * con los datos de src/config/wedding.ts, para no repetirlos en index.html.
 */
function weddingMeta(): Plugin {
  const values: Record<string, string> = {
    __WEDDING_TITLE__: `${coupleNames} · ${numericDate}`,
    __WEDDING_DESCRIPTION__: `Nos casamos el ${longDate}. Toda la información de nuestro matrimonio.`,
    __WEDDING_IMAGE__: new URL('images/ilustracion-novios-acuarela.jpg', wedding.sitio.url).href,
  }

  return {
    name: 'wedding-meta',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace(/__WEDDING_[A-Z]+__/g, (key) => escapeHtml(values[key] ?? key)),
    },
  }
}

function escapeHtml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
}

export default defineConfig(({ command }) => ({
  // En GitHub Pages la web vive en /PagWebMatri/. Si algún día usan dominio propio, cambiar a '/'.
  base: command === 'build' ? new URL(wedding.sitio.url).pathname : '/',
  plugins: [react(), tailwindcss(), weddingMeta()],
}))

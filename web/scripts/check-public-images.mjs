/**
 * Evita publicar por error imágenes de referencia (moodboard, inspiración, tipografías).
 *
 * Compara el contenido (hash) de cada imagen en public/ con las de las carpetas de referencia.
 * Si alguna coincide, aunque tenga otro nombre, el build se detiene.
 * Se ejecuta solo con `npm run build`, o a mano con `npm run check:images`.
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const REFERENCE_DIRS = ['REF', 'TIPOGRAFIA']
const PUBLIC_DIR = 'public'
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg', '.heic'])

/** Rutas dentro de public/ que se pueden publicar aunque sean idénticas a una referencia. */
const ALLOWED = new Set([])

function listImages(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listImages(path)
    return IMAGE_EXT.has(extname(entry.name).toLowerCase()) ? [path] : []
  })
}

const hashOf = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')

const references = new Map()
for (const dir of REFERENCE_DIRS) {
  for (const file of listImages(dir)) references.set(hashOf(file), file)
}

const leaks = listImages(PUBLIC_DIR)
  .map((file) => ({ file: relative('.', file), ref: references.get(hashOf(file)) }))
  .filter(({ file, ref }) => ref && !ALLOWED.has(file.replaceAll('\\', '/')))

if (leaks.length > 0) {
  console.error('\n✖ Hay imágenes de referencia dentro de public/ (se publicarían en la web):\n')
  for (const { file, ref } of leaks) console.error(`  ${file}  =  ${ref}`)
  console.error('\nSácalas de public/ o, si de verdad son definitivas, agrégalas a ALLOWED en scripts/check-public-images.mjs.\n')
  process.exit(1)
}

console.log(`✔ public/ sin imágenes de referencia (${references.size} referencias revisadas).`)

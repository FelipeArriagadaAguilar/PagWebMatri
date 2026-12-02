import type { Photo } from '../config/wedding.ts'

/** Foto a todo el ancho que separa dos secciones, con bordes superior e inferior difuminados. */
export function PhotoBand({ photo }: { photo: Photo }) {
  return (
    <figure className="h-[clamp(18rem,40vw,36rem)] overflow-hidden">
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        className="h-full w-full object-cover object-[50%_45%] [mask-image:linear-gradient(to_bottom,transparent,#000_15%,#000_85%,transparent)]"
      />
    </figure>
  )
}

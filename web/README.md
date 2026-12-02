# Matrimonio Jose & Felipe · 06.03.2027

Web del matrimonio hecha con React + Vite + Tailwind CSS.

## Uso

```bash
npm install      # solo la primera vez
npm run dev      # servidor local en http://localhost:5173
npm run build    # genera la web publicable en dist/
```

## Dónde editar

| Qué | Dónde |
| --- | --- |
| Textos, fecha, lugar, cronograma, dress code, regalos | `src/config/wedding.ts` |
| Colores y tipografías | `src/index.css` (bloque `@theme`) |
| Fotos que se publican | `public/images/` |

Los datos pendientes están en `null` dentro de `src/config/wedding.ts`. Mientras falten,
`npm run dev` muestra una franja amarilla arriba con la lista. Esa franja nunca aparece en la web publicada.

## Carpetas

```
public/images/   Fotos DEFINITIVAS (lo único que se publica)
src/             Código de la web
REF/             Moodboard, paleta e inspiración: NO se publica
TIPOGRAFIA/      Referencias de tipografía y DRESS CODE.docx: NO se publica
FOTOS/           Originales de las fotos (copiadas a public/images/ con nombres limpios)
CRONOGRAMA/      Excel original del itinerario
INVITADOS/       (vacía)
REGALOS/         (vacía)
```

Vite solo publica lo que está en `public/` y lo que importa el código, así que nada de `REF/` ni
`TIPOGRAFIA/` llega a la web. Además, `npm run build` ejecuta `scripts/check-public-images.mjs`,
que detiene el build si alguna imagen de esas carpetas aparece copiada en `public/`, aunque tenga otro nombre.

# Apps Script de confirmaciones

`Codigo.gs` va pegado a la planilla **Matrimonio - Confirmaciones** (Extensiones → Apps Script),
publicado como aplicación web ("Ejecutar como: Yo", "Quién tiene acceso: Cualquier usuario").
La URL `/exec` está en `web/src/config/wedding.ts` → `rsvp.apiUrl`.

## Seguridad
- No hay claves ni secretos. La URL `/exec` es pública por diseño: es la puerta de entrada de la web.
- `@OnlyCurrentDoc` limita el permiso a esta planilla (no a todas las hojas de la cuenta).
- Solo entrega datos con un link válido (código al azar de 6 caracteres) o con nombre y apellido completos.

## Trabajar la lista de invitados
En la planilla, hoja **LISTA** (una fila por persona) y después menú
**Matrimonio → Actualizar invitaciones desde LISTA**. Las invitaciones existentes conservan su link y
sus respuestas; las nuevas reciben link; las que quedan sin nadie se marcan "QUITADA DE LA LISTA".
El detalle está en la hoja LEEME de la planilla.

## Si cambian el código del script
1. Pegar el nuevo `Codigo.gs` en el editor y guardar.
2. Implementar → **Administrar implementaciones** → lápiz → Versión: **Nueva versión** → Implementar.
   Así la URL `/exec` no cambia.

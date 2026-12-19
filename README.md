# clip

Portapapeles personal accesible desde cualquier navegador. Sirve para pasar texto, imágenes o archivos entre dos computadores sin cables ni emparejamiento: pegas en uno y lo recoges en el otro.

Es especialmente útil cuando los equipos están en redes o lugares distintos y no pueden usar canales de proximidad como Bluetooth o AirDrop, o cuando esos canales están bloqueados por políticas de red. Mientras ambos tengan acceso a internet y conozcan la contraseña, el portapapeles compartido funciona.

Disponible en [clip.ricardoalfaro.cl](https://clip.ricardoalfaro.cl).

## Qué hace

- **Texto**: pega con ⌘V (o Ctrl+V) cualquier texto; aparece como tarjeta con botón Copiar.
- **Imágenes**: pega o arrastra una imagen; se guarda como blob privado y se puede copiar al portapapeles o descargar con el nombre original.
- **Archivos**: arrastra cualquier archivo (PDF, ZIP, SVG, etc., hasta 50 MB); se descarga intacto con su nombre y tipo originales.
- **Expiración automática**: cada ítem expira a las 24 horas. Un cron job diario limpia los blobs huérfanos.
- **Límite**: hasta 5 ítems simultáneos.

## Diseño

Pantalla completa con foto aleatoria de [Picsum Photos](https://picsum.photos) como fondo, que se desvanece al cargar. Instrucción y mensajes de estado en una píldora arriba al centro. Tarjetas con glassmorphism oscuro. Crédito de la foto abajo a la izquierda. Contador de almacenamiento abajo a la derecha.

## Menú de ajustes (ruedita arriba a la derecha)

| Opción | Descripción |
|---|---|
| Activar / Apagar fondo | Alterna entre la foto aleatoria y un degradado de color. La preferencia persiste entre sesiones. |
| Cambiar foto | Carga una nueva foto aleatoria de Picsum. |
| Vaciar espacio… | Elimina todos los ítems y sus blobs con confirmación de dos pasos. |

## Almacenamiento

Usa **Vercel Blob** (tienda privada). Los blobs de imágenes y archivos se sirven a través de un proxy autenticado (`/api/clip/file`) que añade `Content-Disposition: attachment` para las descargas. El índice de ítems se guarda como un único JSON (`clips/index.json`) sobreescrito en cada operación.

El contador de almacenamiento (abajo a la derecha) muestra el espacio ocupado frente al límite de 1 GB del plan Hobby de Vercel.

## Autenticación

Contraseña única protegida por HMAC. La cookie `clip_auth` se valida en el middleware de Next.js antes de cualquier ruta excepto `/lock` y `/api/auth`.

## Stack

- Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS
- Vercel Blob v3 con autenticación OIDC (sin tokens manuales)
- Desplegado en Vercel Hobby

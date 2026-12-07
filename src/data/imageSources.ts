/**
 * Fuentes adaptables para fotos de la carta. Las fotos se alojarán en Cloudinary
 * (decisión del 23/11): para una URL de entrega de Cloudinary se piden versiones
 * redimensionadas, en el formato más ligero que acepte el navegador (`f_auto`) y con
 * calidad automática (`q_auto`). Cualquier otra URL se usa tal cual.
 */

/** Anchos ofrecidos al navegador: tarjeta de 1 columna en móvil hasta pantallas 3×. */
export const dishImageWidths = [320, 480, 640, 960, 1280] as const

/**
 * Ancho que ocupa la foto según el diseño de la carta (MenuPage.css): una columna
 * hasta 500 px, dos columnas hasta 1000 px y, por encima, dos columnas de ~470 px.
 */
export const dishImageSizes = '(max-width: 500px) calc(100vw - 2rem), (max-width: 1000px) 50vw, 480px'

/** Proporción con la que se muestran las fotos (CSS `aspect-ratio: 16 / 9`). */
export const dishImageRatio = { width: 16, height: 9 } as const

export interface ResponsiveImageSource {
  src: string
  srcSet?: string
}

const cloudinaryUpload = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/
/** Segmento de transformaciones de Cloudinary, p. ej. `c_fill,g_auto,w_800`. */
const transformationSegment = /^[a-z]{1,3}_[^/,]+(,[a-z]{1,3}_[^/,]+)*$/

function cloudinaryUrl(prefix: string, path: string, width: number): string {
  // Las transformaciones que ya traiga la URL (un recorte, por ejemplo) se aplican primero.
  const segments = path.split('/')
  let index = 0
  while (index < segments.length - 1 && transformationSegment.test(segments[index])) index += 1
  segments.splice(index, 0, `f_auto,q_auto,c_limit,w_${width}`)
  return prefix + segments.join('/')
}

/**
 * Devuelve `src` y `srcSet` para una foto. `fallbackWidth` es la versión para
 * navegadores sin `srcset`; nunca se pide una ampliación (`c_limit`).
 */
export function responsiveImage(
  src: string,
  widths: readonly number[] = dishImageWidths,
  fallbackWidth = 640,
): ResponsiveImageSource {
  const match = cloudinaryUpload.exec(src)
  if (!match || /[?#]/.test(src) || widths.length === 0) return { src }
  const [, prefix, path] = match
  return {
    src: cloudinaryUrl(prefix, path, fallbackWidth),
    srcSet: widths.map((width) => `${cloudinaryUrl(prefix, path, width)} ${width}w`).join(', '),
  }
}

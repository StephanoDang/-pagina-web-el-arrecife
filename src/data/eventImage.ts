import { eventImageMaxBytes } from './events'

/** Lado mayor del afiche guardado: nítido en pantallas 2× sin pesar demasiado. */
const maxSide = 1600

export interface PreparedEventImage {
  blob: Blob
  extension: 'jpg' | 'png' | 'webp'
}

const extensionByType: Record<string, PreparedEventImage['extension']> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/**
 * Las fotos del celular suelen pesar varios MB: antes de subir el afiche se reduce a
 * 1600 px y se convierte a WebP. Si el navegador no puede, se sube el original
 * siempre que no supere el límite del bucket (5 MB).
 */
export async function prepareEventImage(file: File): Promise<PreparedEventImage> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86))
    if (blob && blob.type === 'image/webp' && blob.size <= eventImageMaxBytes && blob.size < file.size) {
      return { blob, extension: 'webp' }
    }
  } catch {
    // Se intenta con el archivo original.
  }
  const extension = extensionByType[file.type]
  if (!extension || file.size > eventImageMaxBytes) {
    throw new Error('No se pudo reducir la imagen. Elige un afiche JPG, PNG o WebP de menos de 5 MB.')
  }
  return { blob: file, extension }
}

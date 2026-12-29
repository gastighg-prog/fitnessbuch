export function fitWithin(w: number, h: number, maxEdge: number): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(w, h))
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', quality),
  )
}

/** Zeichnet eine Quelle (Video-Frame oder Bild) verkleinert als JPEG. */
export async function drawToJpeg(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  { maxEdge = 1600, quality = 0.8, mirror = false } = {},
): Promise<Blob> {
  const { width, height } = fitWithin(srcW, srcH, maxEdge)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  if (mirror) {
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(source, 0, 0, width, height)
  return canvasToBlob(canvas, quality)
}

/** Die Datei heißt vielleicht wie ein Bild, das Handy kann sie aber nicht öffnen. */
export class KeinBild extends Error {}

export async function resizeJpeg(blob: Blob, maxEdge = 1600, quality = 0.8): Promise<Blob> {
  const bmp = await createImageBitmap(blob).catch(() => { throw new KeinBild() })
  return drawToJpeg(bmp, bmp.width, bmp.height, { maxEdge, quality })
}

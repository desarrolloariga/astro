import 'server-only'
import sharp from 'sharp'
import type { MarcaAgua } from '@/lib/proyecto'

export async function descargar(url: string): Promise<Buffer> {
  const r = await fetch(url, { cache: 'force-cache' })
  if (!r.ok) throw new Error(`No se pudo leer la imagen (${r.status})`)
  return Buffer.from(await r.arrayBuffer())
}

/** Foto en JPG de hasta `lado` px con el logo del proyecto encima. */
export async function fotoConMarca(foto: Buffer, logo: Buffer | null, m: MarcaAgua, lado: number): Promise<Buffer> {
  const base = await sharp(foto, { failOn: 'none' }).rotate()
    .resize({ width: lado, height: lado, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#ffffff' }).toBuffer({ resolveWithObject: true })
  const lienzo = sharp(base.data)
  if (!logo || !m.activa) return lienzo.jpeg({ quality: 84, mozjpeg: true }).toBuffer()

  const { width: W, height: H } = base.info
  const mosaico = m.posicion === 'mosaico'
  const ancho = Math.max(16, Math.round((W * m.tamano) / 100 / (mosaico ? 2 : 1)))
  const marca = await sharp(logo).ensureAlpha().toColourspace('srgb')
    .resize({ width: Math.min(ancho, W), height: Math.max(8, Math.round(H * (mosaico ? 0.25 : 0.9))), fit: 'inside' })
    .linear([1, 1, 1, m.opacidad / 100], [0, 0, 0, 0]).png().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = marca.info
  const aire = Math.round(Math.min(W, H) * 0.04)
  const capas: { left: number; top: number }[] = []
  if (mosaico) {
    const px = w + Math.round(w * 0.6), py = h + Math.max(Math.round(h * 1.2), 24)
    for (let f = 0, y = aire; y + h <= H; y += py, f++) for (let x = f % 2 ? Math.round(px / 2) : aire; x + w <= W; x += px) capas.push({ left: x, top: y })
  }
  if (!mosaico || capas.length === 0) {
    capas.push({
      left: Math.max(0, m.posicion.endsWith('izquierda') ? aire : m.posicion.endsWith('derecha') ? W - w - aire : Math.round((W - w) / 2)),
      top: Math.max(0, m.posicion.startsWith('arriba') ? aire : m.posicion.startsWith('abajo') ? H - h - aire : Math.round((H - h) / 2)),
    })
  }
  return lienzo.composite(capas.map((c) => ({ input: marca.data, ...c }))).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
}

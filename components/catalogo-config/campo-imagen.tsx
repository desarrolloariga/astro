'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, ImageIcon } from 'lucide-react'

/** Medida recomendada de una imagen del catálogo, según cómo se muestra en el diseño actual. */
export type GuiaImagen = {
  ancho: number
  alto: number
  /** Texto de la proporción, p. ej. "5:4". */
  proporcion: string
  /** Dónde aparece la imagen en el catálogo. */
  donde: string
  /** Qué cuidar al diseñarla (recortes, degradados, textos). */
  consejo: string
}

const MAX_BYTES = 5 * 1024 * 1024
const IDEAL_BYTES = 500 * 1024

type Revision = { tipo: 'ok' | 'aviso' | 'error'; textos: string[]; ancho: number; alto: number; url: string }

const kb = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)

/** Revisa medida, proporción y peso de la imagen elegida contra la guía. */
function revisar(archivo: File, ancho: number, alto: number, guia: GuiaImagen, url: string): Revision {
  const textos: string[] = []
  let tipo: Revision['tipo'] = 'ok'
  if (archivo.size > MAX_BYTES) {
    return { tipo: 'error', textos: [`Pesa ${kb(archivo.size)}: el máximo es 5 MB. Comprímela antes de subirla.`], ancho, alto, url }
  }
  if (ancho < guia.ancho * 0.75 || alto < guia.alto * 0.75) {
    tipo = 'aviso'
    textos.push(`Es más pequeña que lo recomendado (${guia.ancho} × ${guia.alto} px): puede verse borrosa en pantallas grandes.`)
  }
  const relacion = ancho / alto / (guia.ancho / guia.alto)
  if (relacion > 1.2 || relacion < 0.83) {
    tipo = 'aviso'
    textos.push(`Su proporción no es ${guia.proporcion}: el catálogo la recortará para llenar el espacio (mira la vista previa).`)
  }
  if (archivo.size > IDEAL_BYTES) {
    tipo = 'aviso'
    textos.push(`Pesa ${kb(archivo.size)}: lo ideal es menos de 500 KB para que el catálogo cargue rápido en el celular.`)
  }
  if (tipo === 'ok') textos.push('Medida, proporción y peso adecuados.')
  return { tipo, textos, ancho, alto, url }
}

export function CampoImagenCatalogo({ nombre = 'imagen', actual, guia }: { nombre?: string; actual: string | null; guia: GuiaImagen }) {
  const [revision, setRevision] = useState<Revision | null>(null)

  // Libera la vista previa anterior al cambiar de archivo o salir.
  useEffect(() => () => {
    if (revision) URL.revokeObjectURL(revision.url)
  }, [revision])

  function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    if (!archivo) return setRevision(null)
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => setRevision(revisar(archivo, img.naturalWidth, img.naturalHeight, guia, url))
    img.onerror = () => setRevision({ tipo: 'error', textos: ['No se pudo leer el archivo como imagen.'], ancho: 0, alto: 0, url })
    img.src = url
  }

  const Icono = revision?.tipo === 'ok' ? CheckCircle2 : AlertTriangle

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-foreground">Imagen</span>

      <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5">
        <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div className="flex flex-col gap-0.5 text-xs text-foreground">
          <span>
            <strong>
              Resolución recomendada: {guia.ancho} × {guia.alto} px
            </strong>{' '}
            · proporción {guia.proporcion}
          </span>
          <span className="text-muted-foreground">{guia.donde}.</span>
          <span className="text-muted-foreground">{guia.consejo}</span>
          <span className="text-muted-foreground">JPG o WebP (PNG solo si necesita fondo transparente) · ideal menos de 500 KB · máximo 5 MB.</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {actual && !revision && (
          <span
            className="relative w-28 shrink-0 overflow-hidden rounded-md border border-border bg-muted"
            style={{ aspectRatio: `${guia.ancho} / ${guia.alto}` }}
            title="Imagen actual"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={actual} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </span>
        )}
        {revision?.url && revision.ancho > 0 && (
          <span
            className="relative w-28 shrink-0 overflow-hidden rounded-md border-2 border-primary bg-muted"
            style={{ aspectRatio: `${guia.ancho} / ${guia.alto}` }}
            title="Vista previa con el recorte del catálogo"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={revision.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </span>
        )}
        <input
          name={nombre}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={alElegir}
          className="flex-1 rounded-lg border border-dashed border-input bg-background px-3 py-2 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1 file:text-xs file:font-semibold file:text-primary-foreground"
        />
        {actual && (
          <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <input type="checkbox" name={`${nombre}_quitar`} className="h-4 w-4" /> Quitar imagen
          </label>
        )}
      </div>

      {revision && (
        <div
          role="status"
          className={
            revision.tipo === 'ok'
              ? 'flex items-start gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300'
              : revision.tipo === 'aviso'
                ? 'flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs text-foreground'
                : 'flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive'
          }
        >
          <Icono className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex flex-col gap-0.5">
            {revision.ancho > 0 && (
              <span className="font-semibold">
                Tu imagen: {revision.ancho} × {revision.alto} px
              </span>
            )}
            {revision.textos.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
      )}

      <input type="hidden" name={`${nombre}_actual`} value={actual ?? ''} />
      <span className="text-xs text-muted-foreground">Sin imagen se muestra un fondo decorativo con el color elegido.</span>
    </div>
  )
}

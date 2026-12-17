import type { CSSProperties, ReactNode } from 'react'

/** Vainilla ASTRO: fondo de estudio de toda foto de producto (prompt visual ASTRO). */
export const VAINILLA_ASTRO = '#FFF4E3'
const NARANJA_ASTRO = '#F6A637'

/**
 * Cómo se pinta la foto dentro del marco: completa y centrada, sin recortar ni teñir la pieza
 * (integridad del producto). Las órbitas quedan detrás: solo asoman alrededor de la foto.
 */
export const ESTILO_FOTO_ASTRO: CSSProperties = { objectFit: 'contain' }

/**
 * Órbitas ASTRO (manual de marca): cinco circunferencias concéntricas, equidistantes, de
 * 1, 3, 5, 7 y 9 px del centro hacia afuera. Centradas y grandes, detrás de la foto: sus arcos
 * enmarcan la pieza y el centro queda limpio, como pide el prompt.
 */
function OrbitasMarco() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      fill="none"
      style={{
        position: 'absolute', left: '50%', top: '50%', width: '260%', aspectRatio: '1 / 1', height: 'auto',
        transform: 'translate(-50%, -50%)', pointerEvents: 'none',
      }}
    >
      {[1, 3, 5, 7, 9].map((grosor, i) => (
        <circle key={grosor} cx={60} cy={60} r={10 * (i + 1.5)} stroke={NARANJA_ASTRO} strokeWidth={grosor} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

/**
 * Marco de foto de producto con el estilo visual ASTRO: estudio vainilla, producto centrado
 * con aire alrededor y las órbitas superpuestas. Ocupa todo su contenedor (posicionado).
 * `orbitas={false}` en miniaturas pequeñas, donde los arcos solo estorban.
 */
export function MarcoAstro({ children, orbitas = true, aire = '8%' }: { children: ReactNode; orbitas?: boolean; aire?: string }) {
  return (
    <span style={{ position: 'absolute', inset: 0, display: 'block', overflow: 'hidden', background: VAINILLA_ASTRO, isolation: 'isolate' }}>
      {orbitas && <OrbitasMarco />}
      <span style={{ position: 'absolute', inset: aire, display: 'block' }}>{children}</span>
    </span>
  )
}

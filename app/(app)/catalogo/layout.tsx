import type { ReactNode } from 'react'
import { CapaProximamente } from '@/components/catalogo-web/proximamente'

/** Con «Próximamente» encendido (Configuración del catálogo), el catálogo queda difuminado detrás del aviso. */
export default function Layout({ children }: { children: ReactNode }) {
  return <CapaProximamente>{children}</CapaProximamente>
}

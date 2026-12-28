'use client'

import dynamic from 'next/dynamic'

/** Leaflet necesita el navegador: se carga solo ahí. */
export const MapaRegistros = dynamic(() => import('./mapa-registros-leaflet'), { ssr: false, loading: () => <div className="h-[420px] animate-pulse rounded-lg bg-muted" /> })

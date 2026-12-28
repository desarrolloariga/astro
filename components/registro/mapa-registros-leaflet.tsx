'use client'

import 'leaflet/dist/leaflet.css'
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet'

/** Un círculo por departamento (sobre su cabecera); el área crece con la cantidad de registros. */
export default function MapaRegistrosLeaflet({ puntos }: { puntos: { nombre: string; n: number; lat: number; lng: number }[] }) {
  const max = Math.max(1, ...puntos.map((p) => p.n))
  return (
    <div className="isolate h-[420px] overflow-hidden rounded-lg border border-border [&_.leaflet-tile-pane]:opacity-70 [&_.leaflet-tile-pane]:grayscale">
      <MapContainer center={[15.75, -90.3]} zoom={7} minZoom={6} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {[...puntos].sort((a, b) => b.n - a.n).map((p) => (
          <CircleMarker key={p.nombre} center={[p.lat, p.lng]} radius={7 + 21 * Math.sqrt(p.n / max)} pathOptions={{ color: '#000', weight: 1.5, fillColor: '#F6A637', fillOpacity: 0.85 }}>
            <Tooltip direction="top"><b>{p.n}</b> · {p.nombre}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}

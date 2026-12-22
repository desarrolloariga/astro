import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { legible, mezclar, quetzales, textoSobre, type Pieza, type Proyecto } from '@/lib/proyecto'

type Foto = { data: Buffer; format: 'jpg' } | null
const lotes = <T,>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))

/** Catálogo en PDF (6 piezas por hoja) con los colores y el logo del proyecto; las fotos ya traen la marca de agua. */
export function CatalogoProyectoPdf({ proyecto: p, titulo, logo, items }: { proyecto: Proyecto; titulo: string; logo: Buffer | null; items: { pieza: Pieza; foto: Foto }[] }) {
  const c = p.colores_catalogo
  const texto = legible(c.texto, c.tarjetas)
  const e = StyleSheet.create({
    hoja: { backgroundColor: c.fondo, paddingBottom: 40, fontFamily: 'Helvetica' },
    enc: { backgroundColor: c.encabezado, color: textoSobre(c.encabezado), paddingHorizontal: 28, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, minHeight: 64 },
    logo: { height: 36, maxWidth: 170, objectFit: 'contain', objectPositionX: 0 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 22 },
    celda: { width: '50%', padding: 6 },
    tarjeta: { backgroundColor: c.tarjetas, color: texto, borderRadius: 8, border: `0.7pt solid ${mezclar(c.tarjetas, texto, 0.12)}`, overflow: 'hidden' },
    foto: { height: 142, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
    pie: { position: 'absolute', bottom: 14, left: 28, right: 28, fontSize: 8, color: legible(c.texto, c.fondo), flexDirection: 'row', justifyContent: 'space-between' },
  })
  const contacto = [p.whatsapp && `WhatsApp ${p.whatsapp}`, p.telefono && `Tel. ${p.telefono}`, p.redes, p.direccion].filter(Boolean).join('  ·  ')
  return (
    <Document title={`${p.nombre} · ${titulo}`} author={p.nombre}>
      {lotes(items, 6).map((hoja, i) => (
        <Page key={i} size="LETTER" style={e.hoja}>
          <View style={e.enc}>
            {logo ? <Image src={{ data: logo, format: 'png' }} style={e.logo} /> : <Text style={{ fontSize: 18, fontFamily: 'Helvetica-Bold' }}>{p.nombre}</Text>}
            <Text style={{ fontSize: 12, fontFamily: 'Helvetica-Bold', maxWidth: 300, textAlign: 'right' }}>{titulo}</Text>
          </View>
          <View style={e.grid}>
            {hoja.map(({ pieza, foto }) => (
              <View key={pieza.id} style={e.celda} wrap={false}>
                <View style={e.tarjeta}>
                  <View style={e.foto}>{foto && <Image src={foto} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}</View>
                  <View style={{ padding: 9, height: 62 }}>
                    <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold', maxLines: 1, textOverflow: 'ellipsis' }}>{pieza.nombre}</Text>
                    <Text style={{ fontSize: 8, marginTop: 3, opacity: 0.75 }}>{[pieza.codigo, pieza.material, pieza.kilataje].filter(Boolean).join(' · ')}</Text>
                    <Text style={{ fontSize: 12, fontFamily: 'Helvetica-Bold', marginTop: 5, color: legible(c.precio, c.tarjetas) }}>{quetzales(pieza.precio)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
          <View style={e.pie} fixed>
            <Text>{contacto || p.nombre}</Text>
            <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
          </View>
        </Page>
      ))}
    </Document>
  )
}

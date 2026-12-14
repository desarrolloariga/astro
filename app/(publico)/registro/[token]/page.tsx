import { createAdminClient } from '@/lib/supabase/admin'
import { estadoEnlace, type EnlaceRegistro } from '@/lib/registro-embajadores'
import { RegistroEmbajador } from '@/components/registro/registro-embajador'

export const metadata = {
  title: 'Únete como embajador — ASTRO',
  description: 'Crea tu cuenta de embajador y entra al Universo de Compras ASTRO.',
  robots: { index: false, follow: false },
}

export default async function RegistroEmbajadorPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const admin = createAdminClient()
  const { data } = /^[a-f0-9]{32}$/.test(token)
    ? await admin.from('enlaces_registro').select('activo, vence, cupo, usos, supervisores_ids').eq('token', token).maybeSingle()
    : { data: null }
  const enlace = data as Pick<EnlaceRegistro, 'activo' | 'vence' | 'cupo' | 'usos' | 'supervisores_ids'> | null
  const disponible = enlace ? estadoEnlace(enlace).disponible : false

  // Supervisoras que ofrece la primera vista, en el orden del enlace.
  const ids = disponible ? (enlace?.supervisores_ids ?? []) : []
  const { data: personas } = ids.length
    ? await admin.from('usuarios').select('id, nombre').in('id', ids).eq('activo', true)
    : { data: [] as { id: number; nombre: string }[] }
  const supervisoras = ids.flatMap((id) => (personas ?? []).filter((p) => p.id === id))

  return <RegistroEmbajador token={token} supervisoras={supervisoras} disponible={disponible} />
}

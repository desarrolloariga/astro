'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { OPCIONES_DEPARTAMENTO } from '@/lib/departamentos'
import { accesoRegistrados } from '@/lib/embajadores-registrados'

export async function guardarDepartamento(id: number, departamento: string): Promise<boolean> {
  if (!(await accesoRegistrados()).administra) return false
  if (departamento && !OPCIONES_DEPARTAMENTO.includes(departamento)) return false
  const { data, error } = await (await createClient()).from('usuarios')
    .update({ departamento: departamento || null }).eq('id', Number(id)).not('enlace_registro_id', 'is', null).select('id')
  if (error || !data?.length) return false
  revalidatePath('/admin/usuarios/registro/embajadores', 'layout')
  return true
}

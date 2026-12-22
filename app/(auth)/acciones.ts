'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { obtenerUrlBase } from '@/lib/url-publica'
import { createClient } from '@/lib/supabase/server'

export async function iniciarSesion(formData: FormData) {
  const correo = String(formData.get('correo') ?? '').trim()
  const contrasena = String(formData.get('contrasena') ?? '')
  const destino = String(formData.get('destino') ?? '') || '/inicio'

  if (!correo || !contrasena) {
    redirect('/login?error=Ingresa%20tu%20correo%20y%20contrase%C3%B1a')
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: correo,
    password: contrasena,
  })

  if (error) {
    redirect('/login?error=Credenciales%20incorrectas.%20Verifica%20tu%20correo%20y%20contrase%C3%B1a.')
  }

  // El layout de la app la lee una vez para mostrar la animación de ingreso (components/marca/animacion-ingreso).
  ;(await cookies()).set('astro_ingreso', '1', { path: '/', maxAge: 30, sameSite: 'lax' })
  redirect(destino)
}

export async function cerrarSesion() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function enviarRecuperacion(formData: FormData) {
  const correo = String(formData.get('correo') ?? '').trim()

  if (!correo) {
    redirect('/recuperar?error=Ingresa%20tu%20correo')
  }

  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(correo, {
    redirectTo: `${await obtenerUrlBase()}/restablecer/confirmar`,
  })

  // Siempre se confirma el envío (no se revela si el correo existe o no)
  redirect('/recuperar?enviado=1')
}

/** Contraseña nueva, con la sesión que abrió el enlace del correo. */
export async function cambiarContrasena(formData: FormData) {
  const contrasena = String(formData.get('contrasena') ?? '')
  const error = (m: string): never => redirect('/restablecer?error=' + encodeURIComponent(m))
  if (contrasena.length < 8) error('La contraseña debe tener al menos 8 caracteres')
  if (contrasena !== String(formData.get('confirmar') ?? '')) error('Las contraseñas no coinciden')
  const supabase = await createClient()
  const { error: fallo } = await supabase.auth.updateUser({ password: contrasena })
  if (fallo) error(/different/i.test(fallo.message) ? 'Usa una contraseña distinta a la anterior' : 'No se pudo cambiar. Pide un enlace nuevo e inténtalo otra vez.')
  redirect('/inicio')
}

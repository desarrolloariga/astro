import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/** Llegada del correo de recuperación: cambia el código por una sesión y pide la contraseña nueva. */
export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get('code')
  const url = req.nextUrl.clone()
  url.search = ''
  if (codigo) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(codigo)
    if (!error) {
      url.pathname = '/restablecer'
      return NextResponse.redirect(url)
    }
  }
  url.pathname = '/recuperar'
  url.searchParams.set('error', 'El enlace venció o se abrió en otro navegador. Pide uno nuevo.')
  return NextResponse.redirect(url)
}

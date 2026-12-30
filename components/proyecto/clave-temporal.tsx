import { cookies } from 'next/headers'

/** Contraseña temporal recién generada; la cookie que la trae dura 2 minutos. */
export async function ClaveTemporal() {
  const clave = JSON.parse((await cookies()).get('proyecto_clave')?.value ?? 'null') as { correo: string; contrasena: string } | null
  if (!clave) return null
  return (
    <p className="rounded-lg border border-primary bg-accent px-4 py-3 text-sm">
      Contraseña temporal de <b>{clave.correo}</b>: <code className="select-all rounded bg-card px-2 py-0.5 text-base font-bold">{clave.contrasena}</code>
      <span className="block text-xs text-muted-foreground">Cópiala ahora: se muestra solo durante 2 minutos. Entra en «Iniciar desde un proyecto».</span>
    </p>
  )
}

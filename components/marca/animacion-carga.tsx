/**
 * Animación de carga de ASTRO para la versión web (public/astro/cargando.mp4: el carrito rodando, en
 * bucle y sin sonido). El video es de 1920×1080 con el logo en el centro: aquí se recorta a esa parte
 * y se funde con el fondo. En teléfonos el navegador ni siquiera lo descarga (media en <source>).
 */
export function AnimacionCarga() {
  return (
    <div className="relative aspect-video w-full max-w-[400px] overflow-hidden mix-blend-multiply" aria-hidden="true">
      <video autoPlay muted loop playsInline className="absolute left-[-150%] top-[-150%] h-[400%] w-[400%] max-w-none">
        <source src="/astro/cargando.mp4" type="video/mp4" media="(min-width: 768px)" />
      </video>
    </div>
  )
}

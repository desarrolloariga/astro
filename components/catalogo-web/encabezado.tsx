'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import type { ModoWeb } from '@/lib/catalogo-web/tipos'
import type { AppCatalogo } from './app-tipo'
import { CountBubble, Foto } from './basicos'
import { Icon } from './icono'
import { ANN_INTERVAL_MS, T, astroIcon, btn, container, eyebrow, matchesQuery, norm, quetzal } from './tokens'

export function AnnouncementBar({ anuncios }: { anuncios: string[] }) {
  const [i, setI] = useState(0)
  const n = anuncios.length
  useEffect(() => {
    if (n < 2) return
    const t = setInterval(() => setI((v) => (v + 1) % n), ANN_INTERVAL_MS)
    return () => clearInterval(t)
  }, [n])
  if (n === 0) return null
  const actual = anuncios[i % n]
  return (
    <div
      style={{
        background: T.primary, color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
        minHeight: 38, padding: '0 16px', fontSize: 13, fontWeight: 700,
      }}
    >
      {n > 1 && (
        <button type="button" onClick={() => setI((i + n - 1) % n)} aria-label="Anuncio anterior" style={{ ...btn, width: 32, height: 32, color: '#000' }}>
          <Icon name="back" size={16} stroke={2.2} />
        </button>
      )}
      <span aria-live="polite" style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={astroIcon('estrella', 'negro')} alt="" width={16} height={16} /> {actual}
      </span>
      {n > 1 && (
        <button type="button" onClick={() => setI((i + 1) % n)} aria-label="Anuncio siguiente" style={{ ...btn, width: 32, height: 32, color: '#000' }}>
          <Icon name="next" size={16} stroke={2.2} />
        </button>
      )}
    </div>
  )
}

function SearchBox({ app }: { app: AppCatalogo }) {
  const [open, setOpen] = useState(false)
  const blurT = useRef<ReturnType<typeof setTimeout> | null>(null)
  const nq = norm(app.query).trim()
  const base = nq ? app.productos.filter((p) => matchesQuery(p, app.query)) : app.productos.filter((p) => p.isNew)
  const list = (base.length || nq ? base : [...app.productos].sort((a, b) => b.fecha - a.fecha)).slice(0, nq ? 5 : 4)
  const showDropdown = open && app.view === 'home'

  return (
    <div style={{ flex: '1 1 280px', position: 'relative', minWidth: 0 }}>
      <label
        style={{
          height: 46, display: 'flex', alignItems: 'center', gap: 10, padding: '0 4px 0 18px', background: T.surface,
          border: `2px solid ${open ? T.primary : '#000'}`, borderRadius: 999, color: T.muted,
        }}
      >
        <input
          type="search"
          value={app.query}
          placeholder="Buscar anillos, collares, aretes…"
          aria-label="Buscar en todo el catálogo"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="cw-suggest"
          onChange={(e) => {
            app.setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            blurT.current = setTimeout(() => setOpen(false), 150)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              setOpen(false)
              app.goCategory(app.view === 'category' ? app.cat : 'all')
            }
            if (e.key === 'Escape') setOpen(false)
          }}
          style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: 16, color: T.text }}
        />
        {app.query && (
          <button
            type="button"
            onClick={() => app.setQuery('')}
            aria-label="Borrar búsqueda"
            style={{ ...btn, width: 30, height: 30, borderRadius: 15, background: T.primarySoft, color: T.text }}
          >
            <Icon name="close" size={14} stroke={2.4} />
          </button>
        )}
        <button
          type="button"
          aria-label="Buscar"
          onClick={() => {
            setOpen(false)
            app.goCategory(app.view === 'category' ? app.cat : 'all')
          }}
          style={{ ...btn, width: 36, height: 36, borderRadius: 18, background: T.primary, flex: 'none' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={astroIcon('lupa', 'negro')} alt="" width={18} height={18} />
        </button>
      </label>

      {showDropdown && (
        <div
          id="cw-suggest"
          role="listbox"
          style={{
            position: 'absolute', top: 54, left: 0, right: 0, background: T.surface, border: `1px solid ${T.border}`,
            borderRadius: 16, boxShadow: T.shadowPop, padding: 8, display: 'flex', flexDirection: 'column', gap: 2, zIndex: 30,
            animation: 'cw-fade .15s',
          }}
        >
          <span style={{ ...eyebrow, padding: '8px 10px 4px' }}>{nq ? 'Piezas que coinciden' : 'Novedades'}</span>
          {list.map((p) => (
            <button
              key={p.id}
              type="button"
              role="option"
              aria-selected="false"
              className="cw-suggest"
              onMouseDown={(e) => {
                e.preventDefault()
                if (blurT.current) clearTimeout(blurT.current)
                setOpen(false)
                app.openQuick(p.id)
              }}
              style={{ ...btn, justifyContent: 'flex-start', gap: 12, padding: '8px 10px', borderRadius: 12, background: T.surface, color: T.text, textAlign: 'left' }}
            >
              <span style={{ position: 'relative', width: 44, height: 44, borderRadius: 10, overflow: 'hidden', flex: 'none' }}>
                <Foto src={p.imagenes[0]} alt="" iconSize={24} sizes="44px" orbitas={false} />
              </span>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{p.nombre}</span>
                <span style={{ fontSize: 12, color: T.muted, fontWeight: 600 }}>{p.categoria}</span>
              </span>
              <span style={{ fontSize: 14, fontWeight: 800 }}>{quetzal(app.unitPrice(p))}</span>
            </button>
          ))}
          {list.length === 0 && <span style={{ padding: 10, fontSize: 14, color: T.muted }}>No encontramos piezas con esa palabra.</span>}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault()
              setOpen(false)
              app.goCategory('all')
            }}
            style={{ ...btn, marginTop: 4, height: 42, borderRadius: 12, background: T.primarySoft, color: T.text, fontSize: 14, fontWeight: 800 }}
          >
            Ver todos los resultados
          </button>
        </div>
      )}
    </div>
  )
}

function ModeToggle({ mode, setMode }: { mode: ModoWeb; setMode: (m: ModoWeb) => void }) {
  const opciones = [
    { id: 'mi' as const, icon: 'user' as const, label: 'Comprar para mí' },
    { id: 'cliente' as const, icon: 'users' as const, label: 'Para un cliente' },
  ]
  return (
    <div role="radiogroup" aria-label="Modo de compra" style={{ display: 'flex', padding: 3, background: 'transparent', border: '1px solid #3A3A3A', borderRadius: 999 }}>
      {opciones.map((o) => {
        const on = mode === o.id
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setMode(o.id)}
            style={{
              ...btn, height: 32, padding: '0 14px', gap: 6, borderRadius: 999, fontSize: 12, fontWeight: 800,
              background: on ? T.primary : 'transparent', color: on ? '#000' : '#fff', transition: 'background .15s',
            }}
          >
            <Icon name={o.icon} size={16} /> {o.label}
          </button>
        )
      })}
    </div>
  )
}

function textoModo(app: AppCatalogo) {
  if (app.mayorista) {
    return `Tus precios ya incluyen tu descuento mayorista${app.mayorista.minimo > 0 ? ` · compra mínima ${quetzal(app.mayorista.minimo)}` : ''}.`
  }
  if (app.conPrecioEmbajador) {
    return app.mode === 'mi'
      ? 'Ves tu precio de embajador: aplica a lo que compras para ti.'
      : 'Ves el precio público y la ganancia que obtienes por cada pieza.'
  }
  return app.mode === 'mi'
    ? 'Compras para ti: el pedido queda a tu nombre.'
    : 'Compras para un cliente: el pedido queda a nombre de tu cliente.'
}

export function Header({ app }: { app: AppCatalogo }) {
  // Navegación en píldoras sobre la barra negra (Propuesta 2.2): contorno naranja; la activa, naranja con texto negro.
  const pildora = (active: boolean) => ({
    ...btn, height: 32, padding: '0 16px', gap: 6, borderRadius: 999, fontSize: 12, fontWeight: 800, letterSpacing: '0.04em',
    textTransform: 'uppercase' as const, border: `1.5px solid ${T.primary}`,
    background: active ? T.primary : 'transparent', color: active ? '#000' : '#fff',
  })
  const nNovedades = app.config.novedades.length
  return (
    <header style={{ background: T.surface, position: 'sticky', top: 0, zIndex: 20 }}>
      <div style={{ ...container, paddingBlock: 14, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px 28px' }}>
        <button type="button" onClick={app.goHome} aria-label="Ir al inicio del catálogo" style={{ ...btn, flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/astro/brand/logo-principal.png" alt="ASTRO" width={150} height={29} style={{ display: 'block' }} />
          <span style={{ ...eyebrow, letterSpacing: '0.06em', color: T.muted }}>
            {app.vendedor ? `Catálogo de ${app.vendedor}` : app.config.general.subtitulo}
          </span>
        </button>

        <SearchBox app={app} />

        <div className="cw-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {nNovedades > 0 && (
            <button
              type="button"
              onClick={() => app.setOverlay({ type: 'news' })}
              aria-label={`Novedades, ${nNovedades} sin leer`}
              style={{ ...btn, position: 'relative', width: 46, height: 46, borderRadius: 23, border: '2px solid #000', background: T.surface, color: '#000' }}
            >
              <Icon name="bell" size={20} stroke={2} />
              <CountBubble value={nNovedades} bg={T.primary} color="#000" style={{ top: -5, right: -5, minWidth: 20, height: 20 }} />
            </button>
          )}
          {app.puedeLink && (
            <button
              type="button"
              onClick={() => app.openLink()}
              style={{ ...btn, height: 46, padding: '0 18px', gap: 8, borderRadius: 999, background: '#000', color: '#fff', fontSize: 13, fontWeight: 800 }}
            >
              <Icon name="link" size={18} /> Generar link
            </button>
          )}
          <button
            type="button"
            onClick={() => app.setOverlay({ type: 'cart' })}
            aria-label={`Abrir carrito, ${app.cartCount} piezas`}
            style={{ ...btn, position: 'relative', height: 46, padding: '0 18px', gap: 10, borderRadius: 999, background: T.primary, color: '#000', fontSize: 14, fontWeight: 900 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/astro/brand/isotipo-negro.png" alt="" width={24} height={19} /> {quetzal(app.cartTotal)}
            {app.cartCount > 0 && <CountBubble value={app.cartCount} bg="#000" color={T.primary} />}
          </button>
        </div>
      </div>

      <div style={{ background: '#000', color: '#fff' }}>
        <div style={{ ...container, paddingBlock: 9, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 14px' }}>
          <nav aria-label="Secciones" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" onClick={app.goHome} style={pildora(app.view === 'home')} aria-current={app.view === 'home' ? 'page' : undefined}>
              Inicio
            </button>
            <button
              type="button"
              onClick={() => app.goCategory('all')}
              style={pildora(app.view === 'category')}
              aria-current={app.view === 'category' ? 'page' : undefined}
            >
              Todo el catálogo
            </button>
            <button type="button" onClick={app.goOffers} style={pildora(false)}>
              Rebajas
            </button>
          </nav>
          {app.contexto === 'backoffice' ? (
            <>
              {app.mayorista ? (
                <span
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 14px', borderRadius: 999,
                    background: T.primary, color: '#000', fontSize: 12, fontWeight: 800,
                  }}
                >
                  <Icon name="tag" size={15} /> Precio mayorista · {app.mayorista.politica}
                </span>
              ) : (
                <ModeToggle mode={app.mode} setMode={app.setMode} />
              )}
              <span style={{ fontSize: 12, fontWeight: 500, color: '#BDBDBD' }}>{textoModo(app)}</span>
            </>
          ) : (
            <span style={{ fontSize: 12, fontWeight: 500, color: '#BDBDBD' }}>
              Agrega productos a tu carrito; se reservan por unos minutos mientras completas tu compra.
            </span>
          )}
          <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: '#BDBDBD', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: T.primary }} /> Inventario en tiempo real · precios en quetzales
          </span>
        </div>
      </div>
    </header>
  )
}

export function Footer({ app }: { app: AppCatalogo }) {
  const { pie, general } = app.config
  const col = (title: string, items: { texto: string; onClick?: () => void }[]) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#fff' }}>{title}</span>
      {items.map((t) =>
        t.onClick ? (
          <button key={t.texto} type="button" onClick={t.onClick} style={{ ...btn, justifyContent: 'flex-start', fontSize: 14, color: '#BDBDBD' }}>
            {t.texto}
          </button>
        ) : (
          <span key={t.texto}>{t.texto}</span>
        ),
      )}
    </div>
  )
  const contacto = [pie.telefono, pie.correo, pie.direccion].filter(Boolean).map((texto) => ({ texto }))
  return (
    <footer style={{ marginTop: 56, background: T.navyDeep, color: '#BDBDBD' }}>
      <div style={{ ...container, paddingBlock: 40, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 28 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/astro/brand/logo-naranja.png" alt={general.marca} width={130} height={25} style={{ display: 'block' }} />
          <span style={{ fontSize: 14, lineHeight: 1.55 }}>{pie.descripcion}</span>
        </div>
        {col('Catálogo', [
          ...app.categorias.slice(0, 4).map((c) => ({ texto: c.nombre, onClick: () => app.goCategory(c.id) })),
          { texto: 'Ofertas', onClick: app.goOffers },
        ])}
        {pie.columnas.map((c) => (
          <Fragment key={c.titulo}>{col(c.titulo, c.enlaces.map((texto) => ({ texto })))}</Fragment>
        ))}
        {contacto.length > 0 && col('Contacto', contacto)}
      </div>
    </footer>
  )
}

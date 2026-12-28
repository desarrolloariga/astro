import {
  UserMinus,
  Banknote,
  LayoutDashboard,
  Sparkles,
  Boxes,
  PackagePlus,
  Bookmark,
  ShoppingBag,
  Truck,
  Link2,
  Contact,
  ClipboardCheck,
  Trophy,
  Gauge,
  Heart,
  HandCoins,
  Target,
  GraduationCap,
  LifeBuoy,
  LineChart,
  ScanLine,
  Warehouse,
  History,
  PackageSearch,
  CalendarDays,
  Network,
  Megaphone,
  Users,
  Store,
  SlidersHorizontal,
  ScrollText,
  LayoutTemplate,
  BadgePercent,
  ShieldCheck,
  Calculator,
  Handshake,
  ShoppingCart,
  Scale,
  UserPlus,
  Layers,
  UploadCloud,
  PackageCheck,
  ArrowRightLeft,
  Table2,
  Gift,
  Receipt,
  Landmark,
  TrendingUp,
  ListTree,
  ChartPie,
  NotebookPen,
  CalendarCheck,
  Settings2,
  BookOpen,
  BookText,
  ListTodo,
  ClipboardList,
  ReceiptText,
  ChartColumn,
  BookMarked,
  Armchair,
  type LucideIcon,
} from 'lucide-react'
import type { Rol } from '@/lib/usuario'

export type ItemNav = {
  etiqueta: string
  descripcion: string
  href: string
  icono: LucideIcon
  roles: Rol[] | 'todos'
  /**
   * Permiso granular (módulo.acción) que también desbloquea este
   * módulo aunque el rol del usuario no lo incluya — para que una
   * excepción individual (usuarios_permisos) sea visible en el menú,
   * no solo funcional al entrar por URL directa.
   */
  permiso?: { modulo: string; accion: string }
  /** Subtítulo opcional para agrupar items dentro de una sección grande (ver agruparPorSubgrupo). */
  subgrupo?: string
}

export type SeccionNav = { titulo: string; slug: string; items: ItemNav[] }

// La navegación crece con cada fase del desarrollo. Se comparte entre
// el menú lateral (components/app/shell.tsx) y la pantalla de inicio.
export const secciones: SeccionNav[] = [
  {
    titulo: 'General',
    slug: 'general',
    items: [
      {
        etiqueta: 'Inicio',
        descripcion: 'Panel de bienvenida y accesos rápidos',
        href: '/inicio',
        icono: LayoutDashboard,
        roles: 'todos',
      },
      {
        etiqueta: 'Catálogo',
        descripcion: 'Piezas disponibles en tiempo real en toda la red',
        href: '/catalogo',
        icono: Sparkles,
        roles: ['admin', 'coordinador', 'supervisor', 'asesor', 'embajador', 'tienda', 'mayorista', 'mercadeo', 'preregistro'],
        permiso: { modulo: 'catalogo', accion: 'ver' },
      },
    ],
  },
  {
    titulo: 'Ventas',
    slug: 'ventas',
    items: [
      {
        etiqueta: 'Separados',
        descripcion: 'Piezas reservadas con promesa de venta',
        href: '/separados',
        icono: Bookmark,
        roles: ['admin', 'coordinador', 'supervisor', 'asesor', 'embajador', 'tienda'],
        permiso: { modulo: 'separados', accion: 'crear' },
      },
      {
        etiqueta: 'Ventas',
        descripcion: 'Historial y comprobantes de pago',
        href: '/ventas',
        icono: ShoppingBag,
        roles: ['admin', 'coordinador', 'supervisor', 'asesor', 'embajador', 'tienda'],
        permiso: { modulo: 'ventas', accion: 'crear' },
      },
      {
        etiqueta: 'Pedidos',
        descripcion: 'Seguimiento del pedido: pago, envío y recepción',
        href: '/pedidos',
        icono: Truck,
        roles: ['admin', 'coordinador', 'supervisor', 'asesor', 'embajador', 'tienda', 'produccion', 'logistica', 'mayorista'],
      },
      {
        etiqueta: 'Torre de control',
        descripcion: 'Logística: preparar, verificar y enviar pedidos aprobados',
        href: '/logistica',
        icono: ClipboardCheck,
        roles: ['admin', 'coordinador', 'logistica'],
        permiso: { modulo: 'pedidos', accion: 'despachar' },
      },
      {
        etiqueta: 'Enlaces',
        descripcion: 'Comparte el catálogo con clientes finales',
        href: '/links',
        icono: Link2,
        roles: ['admin', 'asesor', 'embajador', 'tienda'],
      },
      {
        etiqueta: 'Clientes',
        descripcion: 'Clientes captados y su historial de compras',
        href: '/clientes',
        icono: Contact,
        roles: ['admin', 'coordinador', 'supervisor', 'asesor', 'embajador', 'tienda', 'contabilidad'],
      },
    ],
  },
  {
    titulo: 'Análisis',
    slug: 'analisis',
    items: [
      {
        etiqueta: 'Mi red',
        descripcion: 'Tu equipo, tus embajadores y tu contacto',
        href: '/red',
        icono: Users,
        roles: ['admin', 'supervisor', 'asesor', 'embajador'],
      },
      {
        etiqueta: 'Registro de embajadores',
        descripcion: 'Enlaces públicos para que nuevos embajadores creen su cuenta',
        href: '/admin/usuarios/registro',
        icono: UserPlus,
        roles: ['admin', 'asesor'],
        permiso: { modulo: 'usuarios', accion: 'crear_embajador' },
      },
      {
        etiqueta: 'Embajadores registrados',
        descripcion: 'Quién se registró por los formularios: fecha, supervisora y contacto',
        href: '/admin/usuarios/registro/embajadores',
        icono: ClipboardList,
        roles: ['admin', 'mercadeo'],
        permiso: { modulo: 'usuarios', accion: 'crear' },
      },
      {
        etiqueta: 'Ranking',
        descripcion: 'Posiciones del período por puntos acumulados',
        href: '/ranking',
        icono: Trophy,
        roles: ['admin', 'coordinador', 'supervisor', 'asesor', 'embajador', 'tienda'],
      },
      {
        etiqueta: 'Comisiones',
        descripcion: 'Tus comisiones y liquidaciones',
        href: '/comisiones',
        icono: HandCoins,
        roles: ['coordinador', 'supervisor', 'asesor', 'embajador', 'tienda'],
      },
      {
        etiqueta: 'Metas',
        descripcion: 'Metas de venta y campañas vigentes',
        href: '/metas',
        icono: Target,
        roles: ['admin', 'coordinador'],
      },
      {
        etiqueta: 'Finanzas',
        descripcion: 'KPIs, inventario valorizado y red comercial',
        href: '/finanzas',
        icono: LineChart,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'finanzas', accion: 'ver' },
      },
    ],
  },
  {
    titulo: 'Aprendizaje',
    slug: 'aprendizaje',
    items: [
      {
        etiqueta: 'Academia',
        descripcion: 'Cursos, evaluaciones y certificaciones',
        href: '/academia',
        icono: GraduationCap,
        roles: 'todos',
      },
      {
        etiqueta: 'Soporte',
        descripcion: 'Preguntas frecuentes y tickets',
        href: '/soporte',
        icono: LifeBuoy,
        roles: 'todos',
      },
    ],
  },
  {
    titulo: 'Gestión de productos e inventario',
    slug: 'productos-inventario',
    items: [
      {
        etiqueta: 'Artículos',
        descripcion: 'Fichas técnicas y publicación al CEDI',
        href: '/produccion',
        icono: Boxes,
        roles: ['admin', 'produccion'],
        subgrupo: 'Artículos',
      },
      {
        etiqueta: 'Nuevo artículo',
        descripcion: 'Alta de un artículo con fotos',
        href: '/produccion/nueva',
        icono: PackagePlus,
        roles: ['admin', 'produccion'],
        subgrupo: 'Artículos',
      },
      {
        etiqueta: 'Parámetros de artículos',
        descripcion: 'Punto de reorden y descuento automático por días sin venta',
        href: '/produccion/parametros',
        icono: SlidersHorizontal,
        roles: ['admin', 'produccion'],
        subgrupo: 'Artículos',
      },
      {
        etiqueta: 'Existencias',
        descripcion: 'Cantidades disponibles por artículo, sin costos ni precios',
        href: '/existencias',
        icono: Layers,
        roles: ['admin', 'produccion'],
        subgrupo: 'Producción',
      },
      {
        etiqueta: 'Cargar inventario',
        descripcion: 'Suma cantidades por Excel (referencia + cantidad)',
        href: '/existencias/cargar',
        icono: UploadCloud,
        roles: ['admin', 'produccion'],
        subgrupo: 'Producción',
      },
      {
        etiqueta: 'Existencias por bodega',
        descripcion: 'Reporte tabular de cantidades por artículo y bodega, sin costos',
        href: '/inventario/por-bodega',
        icono: Table2,
        roles: ['admin', 'coordinador', 'contabilidad', 'supervisor', 'tienda', 'produccion'],
        permiso: { modulo: 'inventario', accion: 'ver' },
        subgrupo: 'Inventario',
      },
      {
        etiqueta: 'Valorización de inventario',
        descripcion: 'KPIs, gráficas y costo de todo el inventario en la red',
        href: '/inventario',
        icono: Warehouse,
        roles: ['admin', 'coordinador', 'contabilidad', 'supervisor', 'tienda'],
        permiso: { modulo: 'inventario', accion: 'ver' },
        subgrupo: 'Inventario',
      },
      {
        etiqueta: 'Movimientos',
        descripcion: 'Bitácora línea por línea de cada movimiento de inventario',
        href: '/inventario/movimientos',
        icono: History,
        roles: ['admin', 'coordinador', 'contabilidad', 'supervisor', 'tienda'],
        permiso: { modulo: 'inventario', accion: 'ver' },
        subgrupo: 'Inventario',
      },
      {
        etiqueta: 'Conteo físico',
        descripcion: 'Toma de inventario por tienda',
        href: '/tienda/conteo-fisico',
        icono: ScanLine,
        roles: ['admin', 'tienda'],
        permiso: { modulo: 'inventario', accion: 'ver' },
        subgrupo: 'Inventario',
      },
      {
        etiqueta: 'Toma física',
        descripcion: 'Conteo de inventario por bodega, diferencias y ajustes',
        href: '/inventario/toma-fisica',
        icono: ClipboardList,
        roles: ['admin', 'coordinador', 'contabilidad', 'produccion', 'logistica'],
        permiso: { modulo: 'toma_fisica', accion: 'contar' },
        subgrupo: 'Inventario',
      },
      {
        etiqueta: 'Reposición y rotación',
        descripcion: 'Solicitudes de reposición, alertas y rotación',
        href: '/inventario/reposicion',
        icono: PackageSearch,
        roles: ['admin', 'coordinador', 'asesor', 'produccion'],
        permiso: { modulo: 'logistica', accion: 'gestionar' },
        subgrupo: 'Inventario',
      },
      {
        etiqueta: 'Traslados',
        descripcion: 'Mover inventario y artículos entre bodegas',
        href: '/traslados',
        icono: ArrowRightLeft,
        roles: ['admin', 'coordinador', 'produccion'],
        permiso: { modulo: 'inventario', accion: 'transferir' },
        subgrupo: 'Inventario',
      },
      {
        etiqueta: 'Bodegas',
        descripcion: 'Alta, baja y datos de cada bodega (CEDI)',
        href: '/bodegas',
        icono: Warehouse,
        roles: ['admin', 'coordinador', 'produccion'],
        permiso: { modulo: 'inventario', accion: 'transferir' },
        subgrupo: 'Inventario',
      },
    ],
  },
  {
    titulo: 'Compras',
    slug: 'compras',
    items: [
      {
        etiqueta: 'Proveedores',
        descripcion: 'Datos de contacto y fiscales de cada proveedor',
        href: '/admin/proveedores',
        icono: Handshake,
        roles: ['admin', 'coordinador', 'contabilidad', 'produccion'],
        permiso: { modulo: 'proveedores', accion: 'ver' },
      },
      {
        etiqueta: 'Órdenes de compra',
        descripcion: 'Compras locales, desde borrador hasta pago',
        href: '/compras',
        icono: ShoppingCart,
        roles: ['admin', 'coordinador', 'contabilidad', 'produccion'],
        permiso: { modulo: 'compras', accion: 'ver' },
      },
      {
        etiqueta: 'Recibir órdenes de compra',
        descripcion: 'Reconfirma cantidad y costo — publica directo al CEDI',
        href: '/compras/recibir',
        icono: PackageCheck,
        roles: ['admin', 'coordinador', 'contabilidad', 'produccion'],
        permiso: { modulo: 'compras', accion: 'recibir' },
      },
      {
        etiqueta: 'Historial de compras',
        descripcion: 'Órdenes recibidas con factura, valores e impuestos',
        href: '/compras/historial',
        icono: History,
        roles: ['admin', 'coordinador', 'contabilidad', 'produccion'],
        permiso: { modulo: 'compras', accion: 'ver' },
      },
      {
        etiqueta: 'Recepción de oro y plata',
        descripcion: 'Ingreso directo por peso y cantidad, sin orden de compra',
        href: '/recepcion-metal',
        icono: Scale,
        roles: ['admin', 'coordinador', 'contabilidad', 'produccion'],
        permiso: { modulo: 'recepcion_metal', accion: 'ver' },
      },
    ],
  },
  {
    titulo: 'Personal',
    slug: 'personal',
    items: [
      {
        etiqueta: 'Colaboradores',
        descripcion: 'Expediente, salario y documentos de cada colaborador',
        href: '/rrhh',
        icono: Users,
        roles: ['admin', 'contabilidad', 'coordinador', 'rrhh'],
        permiso: { modulo: 'rrhh', accion: 'ver' },
      },
      {
        etiqueta: 'Vacaciones y permisos',
        descripcion: 'Solicitudes por autorizar, ausentes y saldos',
        href: '/rrhh/ausencias',
        icono: CalendarDays,
        roles: ['admin', 'contabilidad', 'coordinador', 'rrhh'],
        permiso: { modulo: 'rrhh', accion: 'ver' },
      },
      {
        etiqueta: 'Planillas',
        descripcion: 'Planilla quincenal, boletas, partida y pago',
        href: '/rrhh/planillas',
        icono: Banknote,
        roles: ['admin', 'contabilidad', 'rrhh'],
        permiso: { modulo: 'planilla', accion: 'ver' },
      },
      {
        etiqueta: 'Bajas y liquidaciones',
        descripcion: 'Finalización laboral, liquidación y finiquito',
        href: '/rrhh/finalizaciones',
        icono: UserMinus,
        roles: ['admin', 'contabilidad', 'rrhh'],
        permiso: { modulo: 'rrhh', accion: 'finalizar' },
      },
      {
        etiqueta: 'Configuración de RRHH',
        descripcion: 'Departamentos, puestos, vacaciones y asuetos',
        href: '/rrhh/catalogos',
        icono: Network,
        roles: ['admin', 'contabilidad', 'rrhh'],
        permiso: { modulo: 'rrhh', accion: 'editar' },
      },
      {
        etiqueta: 'Contrataciones',
        descripcion: 'Solicitudes de contratación y su decisión',
        href: '/contrataciones',
        icono: UserPlus,
        roles: ['admin', 'coordinador', 'supervisor', 'rrhh'],
        permiso: { modulo: 'contrataciones', accion: 'ver' },
      },
    ],
  },
  {
    titulo: 'Contabilidad',
    slug: 'contabilidad',
    items: [
      {
        etiqueta: 'Comprobantes',
        descripcion: 'Bandeja de aprobación de pagos',
        href: '/contabilidad/comprobantes',
        icono: ClipboardCheck,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'comprobantes', accion: 'aprobar' },
        subgrupo: 'Operación',
      },
      {
        etiqueta: 'Estado de resultados',
        descripcion: 'Ventas, costo, gastos y utilidad neta, con cuadres de cobros y Billetera ASTRO',
        href: '/contabilidad/estado-resultados',
        icono: LineChart,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'estado_resultados', accion: 'ver' },
        subgrupo: 'Operación',
      },
      {
        etiqueta: 'Gastos',
        descripcion: 'Histórico de gastos (los nuevos se registran en Cuentas por pagar)',
        href: '/contabilidad/gastos',
        icono: Receipt,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'gastos', accion: 'registrar' },
        subgrupo: 'Operación',
      },
      {
        etiqueta: 'Bancos',
        descripcion: 'Cuentas, libro de bancos y conciliación',
        href: '/contabilidad/bancos',
        icono: Landmark,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'bancos', accion: 'gestionar' },
        subgrupo: 'Operación',
      },
      {
        etiqueta: 'Cuentas por cobrar',
        descripcion: 'Facturas FEL de venta, cobros liquidados o en tránsito y antigüedad de saldos',
        href: '/contabilidad/cxc',
        icono: HandCoins,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Operación',
      },
      {
        etiqueta: 'Cuentas por pagar',
        descripcion: 'Facturas de proveedores, pagos, vencimientos y cartera por pagar',
        href: '/contabilidad/cxp',
        icono: ReceiptText,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Operación',
      },
      {
        etiqueta: 'Flujo de caja',
        descripcion: 'Entradas y salidas reales de dinero por mes',
        href: '/contabilidad/flujo-caja',
        icono: TrendingUp,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'bancos', accion: 'gestionar' },
        subgrupo: 'Operación',
      },
      {
        etiqueta: 'Partidas',
        descripcion: 'Partidas contables: registro, contabilización y reversión',
        href: '/contabilidad/partidas',
        icono: NotebookPen,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Contabilidad general',
      },
      {
        etiqueta: 'Pendientes de contabilizar',
        descripcion: 'Operaciones cuya partida automática no se pudo generar',
        href: '/contabilidad/pendientes',
        icono: ListTodo,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Contabilidad general',
      },
      {
        etiqueta: 'Nomenclatura',
        descripcion: 'Catálogo de cuentas jerárquico (Madre y Detalle)',
        href: '/contabilidad/nomenclatura',
        icono: ListTree,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Contabilidad general',
      },
      {
        etiqueta: 'Centros de costo',
        descripcion: 'Centros de costo para gastos y costos',
        href: '/contabilidad/centros-costo',
        icono: ChartPie,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'configurar' },
        subgrupo: 'Contabilidad general',
      },
      {
        etiqueta: 'Activos fijos',
        descripcion: 'Registro, depreciación mensual y bajas de activos fijos',
        href: '/contabilidad/activos',
        icono: Armchair,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Contabilidad general',
      },
      {
        etiqueta: 'Cierre de mes',
        descripcion: 'Cerrar y reabrir meses contables, PIN contable',
        href: '/contabilidad/periodos',
        icono: CalendarCheck,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'cerrar_periodo' },
        subgrupo: 'Contabilidad general',
      },
      {
        etiqueta: 'Datos contables',
        descripcion: 'Empresa, régimen de IVA y fecha de inicio contable',
        href: '/contabilidad/configuracion',
        icono: Settings2,
        roles: ['admin', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'configurar' },
        subgrupo: 'Contabilidad general',
      },
      {
        etiqueta: 'Estados financieros',
        descripcion: 'Balance general, resultados por centro de costo y flujo de efectivo',
        href: '/contabilidad/reportes',
        icono: ChartColumn,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Reportes contables',
      },
      {
        etiqueta: 'Libros SAT',
        descripcion: 'Diario, mayor, diario mayor, compras, ventas e inventarios con foliación',
        href: '/contabilidad/libros',
        icono: BookMarked,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Reportes contables',
      },
      {
        etiqueta: 'Balance de saldos',
        descripcion: 'Saldo anterior, debe, haber y saldo final por cuenta',
        href: '/contabilidad/balance-saldos',
        icono: Scale,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Reportes contables',
      },
      {
        etiqueta: 'Libro diario',
        descripcion: 'Partidas contabilizadas en orden cronológico',
        href: '/contabilidad/libro-diario',
        icono: BookOpen,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Reportes contables',
      },
      {
        etiqueta: 'Kardex PEPS',
        descripcion: 'Kardex valorizado por artículo e inventario valorizado (primeras entradas, primeras salidas)',
        href: '/contabilidad/kardex',
        icono: Boxes,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Reportes contables',
      },
      {
        etiqueta: 'Libro mayor',
        descripcion: 'Movimientos y saldo corrido por cuenta',
        href: '/contabilidad/libro-mayor',
        icono: BookText,
        roles: ['admin', 'coordinador', 'contabilidad'],
        permiso: { modulo: 'contabilidad', accion: 'ver' },
        subgrupo: 'Reportes contables',
      },
    ],
  },
  {
    titulo: 'Sistema',
    slug: 'sistema',
    items: [
      {
        etiqueta: 'Incentivos',
        descripcion: 'Reglas de puntaje, topes y simulador',
        href: '/admin/incentivos',
        icono: Gauge,
        roles: ['admin'],
        permiso: { modulo: 'incentivos', accion: 'editar' },
      },
      {
        etiqueta: 'Comisiones',
        descripcion: 'Reglas, cierre de período y liquidaciones',
        href: '/admin/comisiones',
        icono: HandCoins,
        roles: ['admin'],
      },
      {
        etiqueta: 'Precios',
        descripcion: 'Factores del motor de precios y políticas de envío',
        href: '/admin/precios',
        icono: Calculator,
        roles: ['admin'],
        permiso: { modulo: 'precios', accion: 'editar' },
      },
      {
        etiqueta: 'Academia',
        descripcion: 'Administración de cursos y evaluaciones',
        href: '/admin/academia',
        icono: GraduationCap,
        roles: ['admin'],
        permiso: { modulo: 'academia', accion: 'editar' },
      },
      {
        etiqueta: 'Fidelización',
        descripcion: 'Niveles, insignias, premios y reconocimientos',
        href: '/admin/fidelizacion',
        icono: Heart,
        roles: ['admin', 'coordinador'],
      },
      {
        etiqueta: 'Políticas mayoristas',
        descripcion: 'Descuentos, categorías y compra mínima de cada mayorista',
        href: '/admin/mayoristas',
        icono: BadgePercent,
        roles: ['admin', 'coordinador'],
        permiso: { modulo: 'mayoristas', accion: 'configurar' },
      },
      {
        etiqueta: 'Proyectos externos',
        descripcion: 'Sucursales que ARIGA surte: cuentas, descuento y cobro',
        href: '/admin/proyectos',
        icono: Store,
        roles: ['admin'],
        permiso: { modulo: 'proyectos', accion: 'gestionar' },
      },
      {
        etiqueta: 'Configuración del catálogo',
        descripcion: 'Banners, novedades, anuncios y bloques del catálogo',
        href: '/admin/catalogo',
        icono: LayoutTemplate,
        roles: ['admin', 'coordinador', 'mercadeo'],
        permiso: { modulo: 'catalogo', accion: 'configurar' },
      },
      {
        etiqueta: 'Premiaciones',
        descripcion: 'Premios canjeables por puntos y entrega de canjes',
        href: '/premiaciones',
        icono: Gift,
        roles: ['admin', 'coordinador'],
        permiso: { modulo: 'incentivos', accion: 'editar' },
      },
    ],
  },
  {
    titulo: 'Configuración',
    slug: 'configuracion',
    items: [
      {
        etiqueta: 'Usuarios',
        descripcion: 'Crear cuentas, roles, jerarquía y tienda',
        href: '/admin/usuarios',
        icono: Users,
        roles: ['admin'],
        permiso: { modulo: 'usuarios', accion: 'ver' },
      },
      {
        etiqueta: 'Jerarquía',
        descripcion: 'Árbol de mando: asesores, embajadores y más',
        href: '/admin/usuarios/jerarquia',
        icono: Network,
        roles: ['admin'],
        permiso: { modulo: 'usuarios', accion: 'ver' },
      },
      {
        etiqueta: 'Permisos',
        descripcion: 'Matriz por rol y excepciones individuales',
        href: '/admin/permisos',
        icono: ShieldCheck,
        roles: ['admin'],
      },
      {
        etiqueta: 'Publicidad',
        descripcion: 'Anuncios internos dirigidos a la red comercial',
        href: '/admin/publicidad',
        icono: Megaphone,
        roles: ['admin', 'coordinador'],
        permiso: { modulo: 'publicidad', accion: 'editar' },
      },
      {
        etiqueta: 'Tiendas y bodegas',
        descripcion: 'Alta, baja y datos de cada punto',
        href: '/admin/tiendas',
        icono: Store,
        roles: ['admin'],
        permiso: { modulo: 'tiendas', accion: 'ver' },
      },
      {
        etiqueta: 'Parámetros',
        descripcion: 'Tiempos, políticas y ajustes operativos',
        href: '/admin/parametros',
        icono: SlidersHorizontal,
        roles: ['admin'],
        permiso: { modulo: 'parametros', accion: 'editar' },
      },
      {
        etiqueta: 'Auditoría',
        descripcion: 'Bitácora de cambios sensibles',
        href: '/admin/auditoria',
        icono: ScrollText,
        roles: ['admin'],
      },
    ],
  },
]

/** Única ruta que ve un embajador preregistrado. */
export const RUTA_PREREGISTRO = '/catalogo'

export const nombresRol: Record<Rol, string> = {
  admin: 'Administración',
  coordinador: 'Coordinación Comercial',
  supervisor: 'Supervisor',
  asesor: 'Asesor de venta',
  embajador: 'Embajador',
  tienda: 'Tienda',
  produccion: 'Producción',
  contabilidad: 'Contabilidad',
  logistica: 'Logística',
  mayorista: 'Mayorista',
  rrhh: 'Recursos humanos',
  mercadeo: 'Mercadeo',
  preregistro: 'Embajador preregistrado',
}

export function itemVisible(
  item: ItemNav,
  rol: Rol,
  permisosExtra: string[] = [],
  permisosRevocados: string[] = [],
) {
  // Embajador preregistrado: hasta el lanzamiento solo ve el catálogo (con el aviso «Próximamente»).
  if (rol === 'preregistro') return item.href === RUTA_PREREGISTRO
  const clave = item.permiso ? `${item.permiso.modulo}.${item.permiso.accion}` : null
  if (clave && permisosRevocados.includes(clave)) return false
  if (item.roles === 'todos' || item.roles.includes(rol)) return true
  return clave ? permisosExtra.includes(clave) : false
}

/**
 * Secciones filtradas a los módulos visibles para un rol (sin
 * secciones vacías). `permisosExtra`/`permisosRevocados` son las
 * excepciones individuales del usuario (ver lib/permisos.ts) —
 * amplían o recortan lo que el rol base ya mostraría.
 */
export function seccionesParaRol(
  rol: Rol,
  permisosExtra: string[] = [],
  permisosRevocados: string[] = [],
): SeccionNav[] {
  return secciones
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => itemVisible(i, rol, permisosExtra, permisosRevocados)),
    }))
    .filter((s) => s.items.length > 0)
}

export type GrupoItemsNav = { subgrupo: string | null; items: ItemNav[] }

/**
 * Agrupa los items de una sección por `subgrupo`, preservando el
 * orden de primera aparición — para secciones grandes (como "Gestión
 * de productos e inventario") que reúnen varios módulos antes
 * separados y necesitan sub-encabezados visuales sin volver a
 * fragmentar la sección en sí.
 */
export function agruparPorSubgrupo(items: ItemNav[]): GrupoItemsNav[] {
  const grupos: GrupoItemsNav[] = []
  for (const item of items) {
    const clave = item.subgrupo ?? null
    const ultimo = grupos.at(-1)
    if (ultimo && ultimo.subgrupo === clave) {
      ultimo.items.push(item)
    } else {
      grupos.push({ subgrupo: clave, items: [item] })
    }
  }
  return grupos
}

import { useState, useMemo } from "react"
import { Receipt, Banknote, CreditCard, ChevronDown, Plus, Minus, Trash2, Lock, Search, FilterX } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useVentas, useEntradas, modificarVenta, type VentaConDetalles } from "@/lib/hooks/useTurno"
import { usePrivacy } from "@/lib/hooks/usePrivacy"
import { CATEGORIAS, type Categoria } from "@/lib/categorias"

function formatearHora(fecha?: number) {
  if (!fecha) return ""
  return new Date(fecha).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

export default function Historial() {
  const ventas = useVentas()
  const entradas = useEntradas()
  const { hideMio } = usePrivacy()
  const [ventaAbierta, setVentaAbierta] = useState<number | null>(null)

  // --- ESTADOS DE FILTROS ---
  const [textoBusqueda, setTextoBusqueda] = useState("")
  const [filtroPago, setFiltroPago] = useState<"todos" | "efectivo" | "transferencia">("todos")
  const [filtroCuenta, setFiltroCuenta] = useState<"todas" | "personal" | "empresarial">("todas")
  const [filtroCategoria, setFiltroCategoria] = useState<Categoria | "todas">("todas")

  // Mapa para saber la categoría de cada producto
  const mapaCategorias = useMemo(() => {
    if (!entradas) return {}
    const map: Record<number, string> = {}
    entradas.forEach(e => { map[e.id] = e.categoria || "Sin cat." })
    return map
  }, [entradas])

  const inventarioDisponible = useMemo(() => {
    if (!entradas) return {}
    const disponible: Record<number, number> = {}

    entradas.forEach(e => {
      disponible[e.id] = e.cantidad
    })

    ventas?.forEach(v => {
      v.detalles.forEach(d => {
        if (disponible[d.entradaId] !== undefined) {
          disponible[d.entradaId] -= d.cantidad
        }
      })
    })

    return disponible
  }, [entradas, ventas])

  const ventasOrdenadas = ventas ? [...ventas].reverse() : []

  // --- LÓGICA DE FILTRADO ---
  const ventasFiltradas = useMemo(() => {
    return ventasOrdenadas.filter((v) => {
      // 1. Filtro de Texto (Nombre del producto)
      if (textoBusqueda.trim() !== "") {
        const query = textoBusqueda.toLowerCase().trim()
        const tieneProducto = v.detalles.some(d => d.nombre.toLowerCase().includes(query))
        if (!tieneProducto) return false
      }

      // 2. Filtro de Método de Pago
      if (filtroPago !== "todos" && v.metodoPago !== filtroPago) {
        return false
      }

      // 3. Filtro de Cuenta (solo aplica si es transferencia)
      if (filtroPago === "transferencia" && filtroCuenta !== "todas") {
        if (v.cuenta !== filtroCuenta) return false
      }

      // 4. Filtro de Categoría
      if (filtroCategoria !== "todas") {
        const tieneCategoria = v.detalles.some(d => mapaCategorias[d.entradaId] === filtroCategoria)
        if (!tieneCategoria) return false
      }

      return true
    })
  }, [ventasOrdenadas, textoBusqueda, filtroPago, filtroCuenta, filtroCategoria, mapaCategorias])

  // --- CÁLCULOS DEL RESUMEN DE FILTROS ---
  const totalFiltrado = useMemo(() => {
    return ventasFiltradas.reduce((acc, venta) => {
      // Si el modo privacidad está activo, restamos el monto de Mio de la venta
      const montoMio = venta.detalles
        .filter(d => mapaCategorias[d.entradaId] === "Mio")
        .reduce((sum, d) => sum + d.subtotal, 0)
      
      return acc + (hideMio ? (venta.total - montoMio) : venta.total)
    }, 0)
  }, [ventasFiltradas, hideMio, mapaCategorias])

  // Opciones de categorías disponibles (ocultando Mio si la privacidad está activa)
  const categoriasDisponibles = CATEGORIAS.filter(c => !(hideMio && c === "Mio"))

  const limpiarFiltros = () => {
    setTextoBusqueda("")
    setFiltroPago("todos")
    setFiltroCuenta("todas")
    setFiltroCategoria("todas")
  }

  if (ventas?.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center pb-[calc(4rem+var(--safe-bottom))] md:pb-0">
        <Receipt className="h-12 w-12 text-muted-foreground/50 mb-3" />
        <h2 className="font-bold text-lg">No hay ventas aún</h2>
        <p className="text-muted-foreground">Las ventas que cobres hoy aparecerán aquí.</p>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-4xl mx-auto pb-[calc(4rem+var(--safe-bottom))] md:pb-6">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold">Historial del turno</h1>
        <span className="text-sm font-medium bg-muted px-2 py-1 rounded-md">
          {ventas?.length} {ventas?.length === 1 ? 'venta' : 'ventas'}
        </span>
      </div>

      {/* ===================== BARRA DE FILTROS ===================== */}
      <Card className="p-3 bg-muted/20">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
          {/* Buscador de Texto */}
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar producto..."
              value={textoBusqueda}
              onChange={(e) => setTextoBusqueda(e.target.value)}
              className="pl-8 h-9 text-sm"
            />
          </div>

          {/* Filtro Pago */}
          <select
            value={filtroPago}
            onChange={(e) => {
              setFiltroPago(e.target.value as any)
              if (e.target.value !== "transferencia") setFiltroCuenta("todas") // Resetear cuenta si no es transferencia
            }}
            className="h-9 text-sm rounded-md border border-input bg-background px-2 outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="todos">Todos los pagos</option>
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia</option>
          </select>

          {/* Filtro Cuenta */}
          <select
            value={filtroCuenta}
            onChange={(e) => setFiltroCuenta(e.target.value as any)}
            disabled={filtroPago !== "transferencia"}
            className="h-9 text-sm rounded-md border border-input bg-background px-2 outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
          >
            <option value="todas">Todas las cuentas</option>
            <option value="personal">Personal</option>
            <option value="empresarial">Empresarial</option>
          </select>

          {/* Filtro Categoría */}
          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value as any)}
            className="h-9 text-sm rounded-md border border-input bg-background px-2 outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="todas">Todas las categorías</option>
            {categoriasDisponibles.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Resumen y Botón Limpiar */}
        <div className="flex justify-between items-center mt-3 pt-2 border-t border-muted-foreground/20">
          <div className="text-xs text-muted-foreground">
            Mostrando <strong className="text-foreground">{ventasFiltradas.length}</strong> ventas | Total: <strong className="text-primary">${totalFiltrado}</strong>
          </div>
          {(textoBusqueda || filtroPago !== "todos" || filtroCuenta !== "todas" || filtroCategoria !== "todas") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={limpiarFiltros}
              className="h-7 text-xs text-destructive hover:bg-destructive/10 px-2"
            >
              <FilterX className="h-3 w-3 mr-1" /> Limpiar
            </Button>
          )}
        </div>
      </Card>

      {/* ===================== LISTA DE VENTAS ===================== */}
      <div className="space-y-2">
        {ventasFiltradas.length === 0 ? (
          <div className="text-center p-8 bg-muted/30 rounded-xl text-muted-foreground border border-dashed">
            No hay ventas que coincidan con los filtros seleccionados.
          </div>
        ) : (
          ventasFiltradas.map((venta, index) => {
            const isAbierta = ventaAbierta === venta.id
            // Calculamos el número de venta original basándonos en el índice en el array completo
            const numeroVenta = (ventas?.length || 0) - ventasOrdenadas.indexOf(venta)
            const esEfectivo = venta.metodoPago === "efectivo"
            const hora = formatearHora(venta.fecha)
            const cuentaLabel = venta.metodoPago === "transferencia" && venta.cuenta
              ? (venta.cuenta === "personal" ? "Personal" : "Empresarial")
              : null

            const montoMio = venta.detalles
              .filter(d => mapaCategorias[d.entradaId] === "Mio")
              .reduce((acc, d) => acc + d.subtotal, 0)

            const importeMostrar = hideMio ? (venta.total - montoMio) : venta.total
            const detallesVisibles = venta.detalles.filter(d => !(hideMio && mapaCategorias[d.entradaId] === "Mio"))
            
            const contieneMio = montoMio > 0
            const edicionBloqueada = hideMio && contieneMio

            let textoResumen = ""
            if (detallesVisibles.length > 0) {
              const primeros = detallesVisibles.slice(0, 3).map(d => `${d.cantidad} ${d.nombre}`)
              const restantes = detallesVisibles.length - 3
              textoResumen = restantes > 0 ? `${primeros.join(", ")} y ${restantes} +` : primeros.join(", ")
            } else if (contieneMio) {
              textoResumen = "" 
            }

            return (
              <Card
                key={venta.id}
                className={`overflow-hidden transition-all duration-200 ${
                  isAbierta ? "border-primary/50 shadow-md ring-1 ring-primary/20" : "border-muted shadow-sm"
                }`}
              >
                <button
                  onClick={() => setVentaAbierta(isAbierta ? null : venta.id)}
                  className="w-full flex items-center justify-between py-2 px-3 hover:bg-muted/30 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 w-full min-w-0">
                    <div className={`p-1.5 rounded-full shrink-0 ${
                      esEfectivo ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                    }`}>
                      {esEfectivo ? <Banknote className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                    </div>

                    <div className="flex flex-col flex-1 min-w-0">
                      <div className="flex items-center justify-between w-full gap-2">
                        <div className="flex items-baseline gap-1 min-w-0 truncate">
                          <span className="font-bold text-sm text-foreground shrink-0">
                            Venta #{numeroVenta}
                          </span>
                          {hora && (
                            <span className="text-[10px] font-normal text-muted-foreground shrink-0">
                              · {hora}
                            </span>
                          )}
                          {cuentaLabel && (
                            <span className="text-[10px] font-semibold text-blue-700 shrink-0">
                              · {cuentaLabel}
                            </span>
                          )}
                          {edicionBloqueada && (
                            <Lock className="h-3 w-3 text-muted-foreground shrink-0 ml-1" />
                          )}
                        </div>
                        <span className="font-bold text-sm text-primary shrink-0">${importeMostrar}</span>
                      </div>

                      {textoResumen && (
                        <span className="text-xs text-muted-foreground truncate w-full mt-0.5">
                          {textoResumen}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 pl-2">
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isAbierta ? "rotate-180" : ""}`} />
                  </div>
                </button>

                {isAbierta && (
                  <div className="border-t bg-muted/10 p-3 space-y-2 animate-in slide-in-from-top-2 fade-in duration-200">
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2">
                        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Editar productos</p>
                        {edicionBloqueada && (
                          <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                            Privacidad activa
                          </span>
                        )}
                      </div>
                      {venta.detalles.length > 0 && !edicionBloqueada && (
                        <button
                          onClick={() => {
                            if (confirm("¿Anular esta venta por completo?")) {
                              modificarVenta(venta.id, venta.metodoPago, [])
                            }
                          }}
                          className="text-[10px] text-destructive font-medium hover:underline flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" /> Anular venta
                        </button>
                      )}
                    </div>

                    {detallesVisibles.map((detalle) => {
                      const stockRestante = inventarioDisponible[detalle.entradaId] || 0

                      return (
                        <div key={detalle.id} className="flex justify-between items-center text-sm py-1 border-b border-muted/50 last:border-0">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="truncate text-sm font-medium">{detalle.nombre}</span>
                            <span className="text-[10px] text-muted-foreground shrink-0">(${detalle.precioUnitario})</span>
                          </div>

                          <div className={`flex items-center gap-1 shrink-0 bg-background border rounded-md p-0.5 ${edicionBloqueada ? "opacity-50 pointer-events-none" : ""}`}>
                            <button
                              onClick={() => {
                                if (edicionBloqueada) return
                                const nuevosDetalles = venta.detalles.map(d =>
                                  d.id === detalle.id ? { ...d, cantidad: d.cantidad - 1 } : d
                                ).filter(d => d.cantidad > 0)
                                modificarVenta(venta.id, venta.metodoPago, nuevosDetalles)
                              }}
                              className="h-6 w-6 flex items-center justify-center text-destructive hover:bg-destructive/10 rounded-sm"
                            >
                              <Minus className="h-3 w-3" />
                            </button>

                            <span className="font-bold text-xs w-4 text-center">{detalle.cantidad}</span>

                            <button
                              onClick={() => {
                                if (edicionBloqueada || stockRestante <= 0) return
                                const nuevosDetalles = venta.detalles.map(d =>
                                  d.id === detalle.id ? { ...d, cantidad: d.cantidad + 1 } : d
                                )
                                modificarVenta(venta.id, venta.metodoPago, nuevosDetalles)
                              }}
                              disabled={edicionBloqueada || stockRestante <= 0}
                              className={`h-6 w-6 flex items-center justify-center rounded-sm ${
                                stockRestante <= 0 || edicionBloqueada
                                  ? "text-muted-foreground opacity-30 cursor-not-allowed"
                                  : "text-primary hover:bg-primary/10"
                              }`}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="font-bold text-sm shrink-0 w-12 text-right">
                            ${detalle.cantidad * detalle.precioUnitario}
                          </span>
                        </div>
                      )
                    })}

                    <div className="pt-2 mt-1 border-t border-dashed flex justify-between items-center font-bold text-primary">
                      <span className="text-sm">Total actualizado</span>
                      <span className="text-base">${importeMostrar}</span>
                    </div>
                  </div>
                )}
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
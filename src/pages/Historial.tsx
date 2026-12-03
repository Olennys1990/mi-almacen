import { useState, useMemo } from "react"
import { Receipt, Banknote, CreditCard, ChevronDown, Plus, Minus, Trash2 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { useVentas, useEntradas, modificarVenta, type VentaConDetalles } from "@/lib/hooks/useTurno"

function generarResumen(venta: VentaConDetalles) {
  const detalles = venta.detalles
  if (detalles.length === 0) return "Sin productos"

  const primeros = detalles.slice(0, 3).map(d => `${d.cantidad} ${d.nombre}`)
  const restantes = detalles.length - 3

  if (restantes > 0) return `${primeros.join(", ")} y ${restantes} +`
  return primeros.join(", ")
}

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
  const [ventaAbierta, setVentaAbierta] = useState<number | null>(null)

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

      <div className="space-y-2">
        {ventasOrdenadas.map((venta, index) => {
          const isAbierta = ventaAbierta === venta.id
          const numeroVenta = (ventas?.length || 0) - index
          const esEfectivo = venta.metodoPago === "efectivo"
          const hora = formatearHora(venta.fecha)
          const cuentaLabel = venta.metodoPago === "transferencia" && venta.cuenta
            ? (venta.cuenta === "personal" ? "Personal" : "Empresarial")
            : null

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
                      </div>
                      <span className="font-bold text-sm text-primary shrink-0">${venta.total}</span>
                    </div>

                    <span className="text-xs text-muted-foreground truncate w-full mt-0.5">
                      {generarResumen(venta)}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 pl-2">
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isAbierta ? "rotate-180" : ""}`} />
                </div>
              </button>

              {isAbierta && (
                <div className="border-t bg-muted/10 p-3 space-y-2 animate-in slide-in-from-top-2 fade-in duration-200">
                  <div className="flex justify-between items-center mb-1">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Editar productos</p>
                    {venta.detalles.length > 0 && (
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

                  {venta.detalles.map((detalle) => {
                    const stockRestante = inventarioDisponible[detalle.entradaId] || 0

                    return (
                      <div key={detalle.id} className="flex justify-between items-center text-sm py-1 border-b border-muted/50 last:border-0">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="truncate text-sm font-medium">{detalle.nombre}</span>
                          <span className="text-[10px] text-muted-foreground shrink-0">(${detalle.precioUnitario})</span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0 bg-background border rounded-md p-0.5">
                          <button
                            onClick={() => {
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
                              if (stockRestante <= 0) return
                              const nuevosDetalles = venta.detalles.map(d =>
                                d.id === detalle.id ? { ...d, cantidad: d.cantidad + 1 } : d
                              )
                              modificarVenta(venta.id, venta.metodoPago, nuevosDetalles)
                            }}
                            disabled={stockRestante <= 0}
                            className={`h-6 w-6 flex items-center justify-center rounded-sm ${
                              stockRestante <= 0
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
                    <span className="text-base">${venta.total}</span>
                  </div>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
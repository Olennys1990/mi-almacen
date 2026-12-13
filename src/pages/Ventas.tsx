import { useMemo, useState } from "react"
import { CheckCircle2, CreditCard, AlertCircle, Trash2, X, ImageOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useEntradas, useVentas, guardarVenta, type ItemCarrito } from "@/lib/hooks/useTurno"
import { usePrivacy } from "@/lib/hooks/usePrivacy" // <-- NUEVO
import qrPersonalImg from "@/assets/qr-personal.png"
import qrEmpresarialImg from "@/assets/qr-empresarial.png"

const DENOMINACIONES = [1000, 500, 200, 100, 50, 20, 10] as const
type Billetes = Record<number, number>
type Cuenta = "personal" | "empresarial"

function getProductColors(categoria: string) {
  if (categoria === "Piz") {
    return {
      base: "border-amber-200 bg-amber-50/40 hover:bg-amber-100/50",
      selected: "border-2 border-amber-500 bg-amber-100 shadow-inner",
      title: "text-amber-950",
      price: "text-amber-700",
      stock: "text-amber-700/70",
    };
  }
  if (categoria === "Mio") {
    return {
      base: "border-indigo-200 bg-indigo-50/40 hover:bg-indigo-100/50",
      selected: "border-2 border-indigo-500 bg-indigo-100 shadow-inner",
      title: "text-indigo-950",
      price: "text-indigo-700",
      stock: "text-indigo-700/70",
    };
  }
  return {
    base: "border-emerald-200 bg-emerald-50/40 hover:bg-emerald-100/50",
    selected: "border-2 border-emerald-500 bg-emerald-100 shadow-inner",
    title: "text-emerald-950",
    price: "text-emerald-700",
    stock: "text-emerald-700/70",
  };
}

export default function Ventas() {
  const entradas = useEntradas()
  const ventas = useVentas()
  const { hideMio } = usePrivacy() // <-- NUEVO

  const [carrito, setCarrito] = useState<ItemCarrito[]>([])
  const [metodoPago, setMetodoPago] = useState<"efectivo" | "transferencia">("efectivo")
  const [procesando, setProcesando] = useState(false)
  const [exito, setExito] = useState(false)
  const [billetes, setBilletes] = useState<Billetes>({})
  const [cuenta, setCuenta] = useState<Cuenta | null>(null)
  const [qrVisible, setQrVisible] = useState(false)
  const [qrFallo, setQrFallo] = useState(false)

  const inventarioDisponible = useMemo(() => {
    if (!entradas) return {}
    const disponible: Record<number, number> = {}
    entradas.forEach(e => { 
      disponible[e.id] = e.cantidad + (e.cantidadExtra || 0) 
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

  const productosParaVender = useMemo(() => {
    if (!entradas) return []
    return entradas
      .map(e => ({ ...e, stock: inventarioDisponible[e.id] || 0 }))
      .filter(e => e.stock > 0)
      .filter(e => !(hideMio && e.categoria === "Mio")) // <-- FILTRO DE PRIVACIDAD
  }, [entradas, inventarioDisponible, hideMio]) // <-- Añadido hideMio a las dependencias

  const total = carrito.reduce((acc, item) => acc + (item.cantidad * item.precioUnitario), 0)
  const totalRecibido = DENOMINACIONES.reduce((acc, d) => acc + (billetes[d] || 0) * d, 0)
  const cambio = Math.round((totalRecibido - total) * 100) / 100
  const hayBilletes = totalRecibido > 0
  const faltaCuenta = metodoPago === "transferencia" && !cuenta

  const qrSrc = cuenta === "personal" ? qrPersonalImg : qrEmpresarialImg

  function sumarAlCarrito(prod: typeof productosParaVender[0]) {
    const enCarrito = carrito.find(c => c.entradaId === prod.id)?.cantidad || 0
    if ((enCarrito + 1) > prod.stock) return
    setCarrito(prev => {
      const existe = prev.find(c => c.entradaId === prod.id)
      if (existe) {
        return prev.map(c => c.entradaId === prod.id ? { ...c, cantidad: c.cantidad + 1 } : c)
      }
      return [...prev, { entradaId: prod.id, nombre: prod.nombre, cantidad: 1, precioUnitario: prod.precio }]
    })
  }

  function restarDelCarrito(entradaId: number) {
    setCarrito(prev => {
      return prev.map(c => {
        if (c.entradaId === entradaId) {
          return { ...c, cantidad: c.cantidad - 1 }
        }
        return c
      }).filter(c => c.cantidad > 0)
    })
  }

  function sumarBillete(denom: number) {
    setBilletes(prev => ({ ...prev, [denom]: (prev[denom] || 0) + 1 }))
  }

  function limpiarBilletes() {
    setBilletes({})
  }

  function seleccionarCuenta(c: Cuenta) {
    if (cuenta === c) {
      setQrVisible(v => !v)
    } else {
      setCuenta(c)
      setQrFallo(false)
      setQrVisible(true)
    }
  }

  function vaciarCarrito() {
    setCarrito([])
    setBilletes({})
    setCuenta(null)
    setQrVisible(false)
    setQrFallo(false)
  }

  async function cobrar() {
    if (carrito.length === 0 || procesando) return
    if (metodoPago === "transferencia" && !cuenta) return
    setProcesando(true)
    try {
      await guardarVenta(metodoPago, carrito, cuenta || undefined)
      setCarrito([])
      setBilletes({})
      setCuenta(null)
      setQrVisible(false)
      setQrFallo(false)
      setExito(true)
      setTimeout(() => setExito(false), 2000)
    } catch (error) {
      console.error("Error al guardar la venta:", error)
      alert("Ocurrió un error al procesar la venta.")
    } finally {
      setProcesando(false)
    }
  }

  function manejarClickProducto(e: React.MouseEvent<HTMLDivElement>, p: typeof productosParaVender[0], enCarrito: number) {
    if (enCarrito === 0) {
      sumarAlCarrito(p)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const esMitadIzquierda = clickX < rect.width / 2
    if (esMitadIzquierda) {
      restarDelCarrito(p.id)
    } else {
      sumarAlCarrito(p)
    }
  }

  if (entradas?.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center pb-[calc(4rem+var(--safe-bottom))] md:pb-0">
        <AlertCircle className="h-10 w-10 text-amber-500 mb-2" />
        <h2 className="font-bold text-lg">No hay productos en caja</h2>
        <p className="text-muted-foreground">Ve a la pestaña de "Entrada" para registrar tu inventario primero.</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col w-full max-w-4xl mx-auto overflow-hidden pb-[calc(4rem+var(--safe-bottom))] md:pb-0">
      <div className="flex-1 min-h-0 overflow-y-auto p-4 pb-2">
        <h2 className="text-lg font-bold mb-2">Productos</h2>
        {productosParaVender.length === 0 ? (
          <div className="text-center p-6 bg-muted/30 rounded-xl text-muted-foreground border border-dashed">
            No queda stock de ningún producto.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 pb-2">
            {productosParaVender.map(p => {
              const enCarrito = carrito.find(c => c.entradaId === p.id)?.cantidad || 0
              const stockRestanteReal = p.stock - enCarrito
              const estaSeleccionado = enCarrito > 0
              const colors = getProductColors(p.categoria || "")

              return (
                <div
                  key={p.id}
                  onClick={(e) => manejarClickProducto(e, p, enCarrito)}
                  className={`h-20 flex flex-col justify-between p-2 rounded-xl transition-all select-none relative cursor-pointer ${
                    estaSeleccionado ? colors.selected : colors.base
                  }`}
                >
                  <div className="flex justify-between items-center w-full gap-2 z-10 pointer-events-none">
                    <span className={`font-bold text-sm leading-tight truncate flex-1 ${colors.title}`}>{p.nombre}</span>
                    <span className={`text-xs font-semibold shrink-0 ${colors.price}`}>${p.precio}</span>
                  </div>
                  <div className="w-full flex items-end justify-between mt-1 z-10 pointer-events-none">
                    <span className={`text-[10px] font-medium pb-1 ${stockRestanteReal <= 2 ? "text-red-600" : colors.stock}`}>
                      Quedan {stockRestanteReal}
                    </span>
                    {estaSeleccionado ? (
                      <div className="flex items-center gap-2">
                        <span className={`text-xl font-black leading-none ${colors.price}`}>{enCarrito}</span>
                      </div>
                    ) : (
                      <span className={`text-[10px] font-medium uppercase tracking-wider pb-1 ${colors.stock} opacity-70`}>
                        Toca para añadir
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 p-4 bg-background border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        {carrito.length > 0 && (
          <div className="flex justify-between items-center mb-2 px-1">
            <span className="text-sm text-muted-foreground">{carrito.length} productos</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={vaciarCarrito}
              className="h-6 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive px-2"
            >
              <Trash2 className="h-3 w-3 mr-1" /> Vaciar
            </Button>
          </div>
        )}

        <Card className="border-muted shadow-sm bg-primary/5 border-primary/20 py-0 gap-0 overflow-hidden">
          <div className="p-2">
            {carrito.length > 0 && (
              <div className="h-[72px] mb-2">
                {metodoPago === "efectivo" && (
                  <div className="h-full flex flex-col">
                    <div className="grid grid-cols-7 gap-0.5 flex-1 min-h-0">
                      {DENOMINACIONES.map(d => {
                        const cant = billetes[d] || 0
                        const activo = cant > 0
                        return (
                          <div
                            key={d}
                            onClick={() => sumarBillete(d)}
                            className={`flex flex-col items-center justify-center rounded-md select-none cursor-pointer active:scale-95 transition-all ${
                              activo
                                ? "border border-green-600 bg-green-50"
                                : "border border-muted bg-background hover:bg-muted/30"
                            }`}
                          >
                            <span className={`text-[8px] font-semibold leading-none tabular-nums ${activo ? "text-green-700" : "text-muted-foreground"}`}>
                              {d}
                            </span>
                            <span className={`text-base font-black leading-none my-0.5 tabular-nums ${activo ? "text-green-700" : "text-muted-foreground/40"}`}>
                              {cant}
                            </span>
                            <span className={`text-[7px] leading-none font-medium tabular-nums ${activo ? "text-green-700/80" : "text-transparent"}`}>
                              {cant * d}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                    <div className="grid grid-cols-3 items-center mt-1 text-[11px]">
                      <div className="text-left">
                        {hayBilletes && (
                          <button
                            onClick={limpiarBilletes}
                            className="text-[10px] text-destructive font-semibold underline underline-offset-2 hover:text-destructive/80 transition-colors"
                          >
                            Limpiar
                          </button>
                        )}
                      </div>
                      <div className="text-center text-muted-foreground">
                        Pagó: <span className="font-bold text-foreground tabular-nums">${totalRecibido}</span>
                      </div>
                      <div className="text-right">
                        {!hayBilletes ? (
                          <span className="text-muted-foreground">Cambio: —</span>
                        ) : cambio >= 0 ? (
                          <span className="text-green-700 font-bold tabular-nums">Cambio: ${cambio}</span>
                        ) : (
                          <span className="text-destructive font-bold tabular-nums">Falta: ${Math.abs(cambio)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {metodoPago === "transferencia" && (
                  <div className="h-full flex flex-col">
                    <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                      Cuenta destino
                    </span>
                    <div className="grid grid-cols-2 gap-1 flex-1 min-h-0">
                      <button
                        type="button"
                        onClick={() => seleccionarCuenta("personal")}
                        className={`text-sm font-semibold rounded-md transition-all active:scale-95 ${
                          cuenta === "personal"
                            ? "bg-black text-white border-2 border-black"
                            : "border border-muted bg-background hover:bg-muted/30"
                        }`}
                      >
                        Personal
                      </button>
                      <button
                        type="button"
                        onClick={() => seleccionarCuenta("empresarial")}
                        className={`text-sm font-semibold rounded-md transition-all active:scale-95 ${
                          cuenta === "empresarial"
                            ? "bg-black text-white border-2 border-black"
                            : "border border-muted bg-background hover:bg-muted/30"
                        }`}
                      >
                        Empresarial
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-row gap-2 items-center">
              <Button
                variant="outline"
                onClick={() => setMetodoPago("efectivo")}
                className={`h-12 w-12 shrink-0 text-xl font-bold transition-all ${
                  metodoPago === "efectivo"
                    ? "bg-black text-white border-black hover:bg-black/90 hover:text-white"
                    : "bg-background text-foreground"
                }`}
              >
                $
              </Button>

              <Button
                variant="outline"
                onClick={() => setMetodoPago("transferencia")}
                className={`h-12 w-12 shrink-0 transition-all ${
                  metodoPago === "transferencia"
                    ? "bg-black text-white border-black hover:bg-black/90 hover:text-white"
                    : "bg-background text-foreground"
                }`}
              >
                <CreditCard className="h-5 w-5" />
              </Button>

              <Button
                className={`h-12 flex-1 font-semibold text-base sm:text-lg transition-all ${
                  exito ? "bg-green-600 hover:bg-green-700" : "bg-primary"
                }`}
                onClick={cobrar}
                disabled={carrito.length === 0 || procesando || faltaCuenta}
              >
                {exito ? (
                  <><CheckCircle2 className="h-5 w-5 mr-2"/> ¡Listo!</>
                ) : (
                  <><CheckCircle2 className="h-5 w-5 mr-2"/> Cobrar ${total}</>
                )}
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {qrVisible && cuenta && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setQrVisible(false)}
        >
          <div
            className="relative bg-white rounded-xl p-3 max-w-sm w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrVisible(false)}
              className="absolute -top-3 -right-3 bg-white rounded-full p-2 shadow-lg border z-10"
              aria-label="Cerrar QR"
            >
              <X className="h-5 w-5" />
            </button>

            {qrFallo ? (
              <div className="aspect-square flex flex-col items-center justify-center bg-red-50 border-2 border-dashed border-red-300 rounded p-4 text-center">
                <ImageOff className="h-10 w-10 text-red-500 mb-2" />
                <p className="text-sm font-bold text-red-700 mb-1">No se pudo cargar el QR</p>
                <p className="text-[10px] text-red-600 break-all mb-2">
                  (Error al importar módulo)
                </p>
              </div>
            ) : (
              <img
                src={qrSrc}
                alt={`QR ${cuenta}`}
                className="w-full h-auto rounded"
                onError={() => setQrFallo(true)}
                onLoad={() => setQrFallo(false)}
              />
            )}

            <p className="text-center text-sm mt-2 font-semibold">
              {cuenta === "personal" ? "Cuenta Personal" : "Cuenta Empresarial"}
            </p>
            <p className="text-center text-xs text-muted-foreground">Escanea para pagar</p>
          </div>
        </div>
      )}
    </div>
  )
}
import { useMemo, useState } from "react"
import {  CheckCircle2, CreditCard, AlertCircle, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useEntradas, useVentas, guardarVenta, type ItemCarrito } from "@/lib/hooks/useTurno"

export default function Ventas() {
  const entradas = useEntradas()
  const ventas = useVentas()

  const [carrito, setCarrito] = useState<ItemCarrito[]>([])
  const [metodoPago, setMetodoPago] = useState<"efectivo" | "transferencia">("efectivo")
  const [procesando, setProcesando] = useState(false)
  const [exito, setExito] = useState(false)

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

  const productosParaVender = useMemo(() => {
    if (!entradas) return []
    return entradas
      .map(e => ({ ...e, stock: inventarioDisponible[e.id] || 0 }))
      .filter(e => e.stock > 0)
  }, [entradas, inventarioDisponible])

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

  const total = carrito.reduce((acc, item) => acc + (item.cantidad * item.precioUnitario), 0)

  async function cobrar() {
    if (carrito.length === 0 || procesando) return
    
    setProcesando(true)
    try {
      await guardarVenta(metodoPago, carrito)
      setCarrito([])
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
      sumarAlCarrito(p);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const esMitadIzquierda = clickX < rect.width / 2;

    if (esMitadIzquierda) {
      restarDelCarrito(p.id);
    } else {
      sumarAlCarrito(p);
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
    /* h-full ocupa el 100% del main. pb-[...] protege el panel de cobro de la barra inferior */
    <div className="h-full flex flex-col w-full max-w-4xl mx-auto overflow-hidden pb-[calc(4rem+var(--safe-bottom))] md:pb-0">
      
      {/* 1. ZONA DE PRODUCTOS (Scroll interno) */}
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

              return (
                <div
                  key={p.id}
                  onClick={(e) => manejarClickProducto(e, p, enCarrito)}
                  className={`h-20 flex flex-col justify-between p-2 rounded-xl transition-all select-none relative ${
                    estaSeleccionado 
                      ? "border-2 border-primary bg-primary/5 shadow-inner cursor-pointer" 
                      : "border border-muted bg-background shadow-sm cursor-pointer hover:bg-muted/50"
                  }`}
                >
                  {/* FILA 1: Nombre y Precio */}
                  <div className="flex justify-between items-center w-full gap-2 z-10 pointer-events-none">
                    <span className="font-bold text-sm leading-tight truncate flex-1">
                      {p.nombre}
                    </span>
                    <span className="text-xs font-semibold text-primary shrink-0">
                      ${p.precio}
                    </span>
                  </div>
                  
                  {/* FILA 2: Disponibles (Izquierda) y Cantidad en Carrito (Derecha) */}
                  <div className="w-full flex items-end justify-between mt-1 z-10 pointer-events-none">
                    <span className={`text-[10px] font-medium pb-1 ${
                      stockRestanteReal <= 2 ? "text-red-600" : "text-muted-foreground"
                    }`}>
                      Quedan {stockRestanteReal}
                    </span>

                    {estaSeleccionado ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-black text-primary leading-none">
                          {enCarrito}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider pb-1">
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

      {/* 2. ZONA DE COBRO (Fija abajo) */}
      <div className="shrink-0 p-4 bg-background border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        {carrito.length > 0 && (
          <div className="flex justify-between items-center mb-2 px-1">
            <span className="text-sm text-muted-foreground">{carrito.length} productos</span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setCarrito([])}
              className="h-6 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive px-2"
            >
              <Trash2 className="h-3 w-3 mr-1" /> Vaciar
            </Button>
          </div>
        )}

        <Card className="border-muted shadow-sm bg-primary/5 border-primary/20 py-0 gap-0 overflow-hidden">
          <div className="p-2">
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
                disabled={carrito.length === 0 || procesando}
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
    </div>
  )
}
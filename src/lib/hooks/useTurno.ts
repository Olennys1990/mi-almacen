import { useLiveQuery } from "dexie-react-hooks"
import { db, type Entrada, type Venta, type VentaDetalle } from "@/lib/db"

export interface ItemCarrito {
  entradaId: number
  nombre: string
  cantidad: number
  precioUnitario: number
}

export type VentaConDetalles = Venta & { detalles: VentaDetalle[] }

// --- ENTRADAS ---
export function useEntradas() {
  return useLiveQuery(() => db.entradas.orderBy("nombre").toArray())
}

export async function guardarEntradas(
  entradas: (Omit<Entrada, "id"> & { id?: number })[]
) {
  await db.transaction("rw", db.entradas, async () => {
    // 1. Buscamos todas las entradas actuales en la BD
    const existentes = await db.entradas.toArray()
    
    // 2. Identificamos cuáles fueron eliminadas por el usuario
    const idsNuevos = entradas.map(e => e.id).filter(id => id !== undefined)
    const idsAEliminar = existentes
      .filter(e => !idsNuevos.includes(e.id))
      .map(e => e.id)

    // 3. Si el usuario borró filas, las eliminamos de la BD
    if (idsAEliminar.length > 0) {
      await db.entradas.bulkDelete(idsAEliminar)
    }

    // 4. Actualizamos las existentes e insertamos las nuevas
    if (entradas.length > 0) {
      await db.entradas.bulkPut(entradas as Entrada[])
    }
  })
}

// --- VENTAS ---
export function useVentas(): VentaConDetalles[] | undefined {
  return useLiveQuery(async () => {
    const [ventas, detalles] = await Promise.all([
      db.ventas.toArray(),
      db.venta_detalles.toArray(),
    ])

    return ventas.map((venta) => ({
      ...venta,
      detalles: detalles.filter((d) => d.ventaId === venta.id),
    }))
  })
}

export async function guardarVenta(
  metodoPago: Venta["metodoPago"],
  carrito: ItemCarrito[]
) {
  await db.transaction("rw", db.ventas, db.venta_detalles, async () => {
    const total = carrito.reduce((acc, item) => acc + item.cantidad * item.precioUnitario, 0)
    const ventaId = (await db.ventas.add({ metodoPago, total })) as number

    const detalles: Omit<VentaDetalle, "id">[] = carrito.map((item) => ({
      ventaId,
      entradaId: item.entradaId,
      nombre: item.nombre,
      cantidad: item.cantidad,
      precioUnitario: item.precioUnitario,
      subtotal: item.cantidad * item.precioUnitario,
    }))

    await db.venta_detalles.bulkAdd(detalles as VentaDetalle[])
  })
}

export async function modificarVenta(
  ventaId: number,
  metodoPago: Venta["metodoPago"],
  nuevosDetalles: ItemCarrito[]
) {
  if (nuevosDetalles.length === 0) {
    await db.transaction("rw", db.ventas, db.venta_detalles, async () => {
      await db.venta_detalles.where("ventaId").equals(ventaId).delete()
      await db.ventas.delete(ventaId)
    })
    return
  }

  const nuevoTotal = nuevosDetalles.reduce((acc, item) => acc + (item.cantidad * item.precioUnitario), 0)

  await db.transaction("rw", db.ventas, db.venta_detalles, async () => {
    await db.ventas.update(ventaId, { total: nuevoTotal, metodoPago })
    await db.venta_detalles.where("ventaId").equals(ventaId).delete()
    
    const detallesActualizados = nuevosDetalles.map(d => ({
      ventaId,
      entradaId: d.entradaId,
      nombre: d.nombre,
      cantidad: d.cantidad,
      precioUnitario: d.precioUnitario,
      subtotal: d.cantidad * d.precioUnitario
    }))
    
    await db.venta_detalles.bulkAdd(detallesActualizados)
  })
}

// --- RESET DEL TURNO ---
export async function limpiarTurno() {
  await db.transaction("rw", db.entradas, db.ventas, db.venta_detalles, async () => {
    await db.entradas.clear()
    await db.ventas.clear()
    await db.venta_detalles.clear()
  })
}
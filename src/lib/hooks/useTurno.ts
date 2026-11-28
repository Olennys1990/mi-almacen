import { useLiveQuery } from "dexie-react-hooks";
import { db, type Entrada, type Venta, type VentaDetalle } from "@/lib/db";

// Tipo compartido para el carrito de ventas
export interface ItemCarrito {
  entradaId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
}

export type VentaConDetalles = Venta & { detalles: VentaDetalle[] };

// --- ENTRADAS ---
export function useEntradas() {
  return useLiveQuery(() => db.entradas.orderBy("nombre").toArray());
}

// Encapsula el guardado masivo de la tabla editable
export async function guardarEntradas(entradas: Omit<Entrada, "id">[]) {
  await db.transaction("rw", db.entradas, async () => {
    await db.entradas.clear();
    if (entradas.length > 0) {
      await db.entradas.bulkAdd(entradas);
    }
  });
}

// --- VENTAS ---
export function useVentas(): VentaConDetalles[] | undefined {
  return useLiveQuery(async () => {
    const [ventas, detalles] = await Promise.all([
      db.ventas.toArray(),
      db.venta_detalles.toArray(),
    ]);

    // Agrupación en memoria
    return ventas.map((venta) => ({
      ...venta,
      detalles: detalles.filter((d) => d.ventaId === venta.id),
    }));
  });
}

export async function guardarVenta(
  metodoPago: Venta["metodoPago"],
  carrito: ItemCarrito[],
) {
  await db.transaction("rw", db.ventas, db.venta_detalles, async () => {
    const total = carrito.reduce(
      (acc, item) => acc + item.cantidad * item.precioUnitario,
      0,
    );

    const ventaId = (await db.ventas.add({ metodoPago, total })) as number;

    const detalles: Omit<VentaDetalle, "id">[] = carrito.map((item) => ({
      ventaId,
      entradaId: item.entradaId,
      nombre: item.nombre,
      cantidad: item.cantidad,
      precioUnitario: item.precioUnitario,
      subtotal: item.cantidad * item.precioUnitario,
    }));

    await db.venta_detalles.bulkAdd(detalles as VentaDetalle[]);
  });
}

// --- RESET DEL TURNO ---
export async function limpiarTurno() {
  await db.transaction(
    "rw",
    db.entradas,
    db.ventas,
    db.venta_detalles,
    async () => {
      await db.entradas.clear();
      await db.ventas.clear();
      await db.venta_detalles.clear();
    },
  );
}

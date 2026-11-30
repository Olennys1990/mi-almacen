import { Dexie, type EntityTable } from "dexie";
import type { Categoria } from "@/lib/categorias";

export interface Entrada {
  id: number;
  nombre: string;
  categoria: Categoria | "";
  precio: number;
  cantidad: number;
}

export interface Venta {
  id: number;
  metodoPago: "efectivo" | "transferencia";
  total: number;
}

export interface VentaDetalle {
  id: number;
  ventaId: number;
  entradaId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

const db = new Dexie("MiAlmacenDB") as Dexie & {
  entradas: EntityTable<Entrada, "id">;
  ventas: EntityTable<Venta, "id">;
  venta_detalles: EntityTable<VentaDetalle, "id">;
};

db.version(9).stores({
  entradas: "++id, nombre, categoria",
  ventas: "++id, metodoPago",
  venta_detalles: "++id, ventaId, entradaId",
});

export { db };
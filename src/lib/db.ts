import { Dexie, type EntityTable } from "dexie";

export interface Entrada {
  id: number;
  nombre: string;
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
  nombre: string; // Se guarda aquí para conservar el nombre histórico del producto
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

const db = new Dexie("MiAlmacenDB") as Dexie & {
  entradas: EntityTable<Entrada, "id">;
  ventas: EntityTable<Venta, "id">;
  venta_detalles: EntityTable<VentaDetalle, "id">;
};

db.version(8).stores({
  entradas: "++id, nombre",
  ventas: "++id, metodoPago",
  venta_detalles: "++id, ventaId, entradaId",
});

export { db };

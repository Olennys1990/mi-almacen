import { Dexie, type EntityTable } from "dexie";
import type { Categoria } from "@/lib/categorias";

export interface Entrada {
  id: number;
  nombre: string;
  categoria: Categoria | "";
  precio: number;
  cantidad: number;
  cantidadExtra: number; // <-- NUEVO
}

export interface Venta {
  id: number;
  metodoPago: "efectivo" | "transferencia";
  total: number;
  fecha: number;
  cuenta?: "personal" | "empresarial";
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

export interface ConfigTurno {
  id: number;
  montoInicialEfectivo: number;
  montoInicialTarjeta: number;
}

const db = new Dexie("MiAlmacenDB") as Dexie & {
  entradas: EntityTable<Entrada, "id">;
  ventas: EntityTable<Venta, "id">;
  venta_detalles: EntityTable<VentaDetalle, "id">;
  config: EntityTable<ConfigTurno, "id">;
};

db.version(12).stores({
  entradas: "++id, nombre, categoria",
  ventas: "++id, metodoPago, fecha",
  venta_detalles: "++id, ventaId, entradaId",
  config: "++id",
}).upgrade(tx => {
  // Si alguien tiene datos de la v11, los pasamos a la v12 poniendo cantidadExtra a 0
  return tx.table("entradas").toCollection().modify(e => {
    e.cantidadExtra = 0;
  });
});

export { db };
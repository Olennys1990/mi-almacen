import { useMemo, useState } from "react";
import {
  ShoppingCart,
  Plus,
  Trash2,
  CheckCircle2,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useEntradas,
  useVentas,
  guardarVenta,
  type ItemCarrito,
} from "@/lib/hooks/useTurno";

export default function Ventas() {
  const entradas = useEntradas();
  const ventas = useVentas();

  const [productoSeleccionado, setProductoSeleccionado] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [metodoPago, setMetodoPago] = useState<"efectivo" | "transferencia">(
    "efectivo",
  );
  const [procesando, setProcesando] = useState(false);
  const [exito, setExito] = useState(false);

  const inventarioDisponible = useMemo(() => {
    if (!entradas) return {};
    const disponible: Record<number, number> = {};

    entradas.forEach((e) => {
      disponible[e.id] = e.cantidad;
    });

    ventas?.forEach((v) => {
      v.detalles.forEach((d) => {
        if (disponible[d.entradaId] !== undefined) {
          disponible[d.entradaId] -= d.cantidad;
        }
      });
    });

    return disponible;
  }, [entradas, ventas]);

  const productosParaVender = useMemo(() => {
    if (!entradas) return [];
    return entradas
      .map((e) => ({ ...e, stock: inventarioDisponible[e.id] || 0 }))
      .filter((e) => e.stock > 0);
  }, [entradas, inventarioDisponible]);

  const nombreProductoSeleccionado = productosParaVender.find(
    (p) => String(p.id) === productoSeleccionado,
  )?.nombre;

  function agregarAlCarrito() {
    if (!productoSeleccionado) return;
    const prod = productosParaVender.find(
      (p) => p.id === Number(productoSeleccionado),
    );
    if (!prod) return;

    const cant = Number(cantidad);
    if (isNaN(cant) || cant <= 0) return;

    const enCarrito =
      carrito.find((c) => c.entradaId === prod.id)?.cantidad || 0;

    if (enCarrito + cant > prod.stock) {
      alert(`Solo quedan ${prod.stock} unidades de ${prod.nombre}`);
      return;
    }

    setCarrito((prev) => {
      const existe = prev.find((c) => c.entradaId === prod.id);
      if (existe) {
        return prev.map((c) =>
          c.entradaId === prod.id ? { ...c, cantidad: c.cantidad + cant } : c,
        );
      }
      return [
        ...prev,
        {
          entradaId: prod.id,
          nombre: prod.nombre,
          cantidad: cant,
          precioUnitario: prod.precio,
        },
      ];
    });

    setProductoSeleccionado("");
    setCantidad("1");
  }

  function quitarDelCarrito(index: number) {
    setCarrito((prev) => prev.filter((_, i) => i !== index));
  }

  const total = carrito.reduce(
    (acc, item) => acc + item.cantidad * item.precioUnitario,
    0,
  );

  async function cobrar() {
    if (carrito.length === 0 || procesando) return;

    setProcesando(true);
    try {
      await guardarVenta(metodoPago, carrito);
      setCarrito([]);
      setExito(true);
      setTimeout(() => setExito(false), 2000);
    } catch (error) {
      console.error("Error al guardar la venta:", error);
      alert("Ocurrió un error al procesar la venta. Intente nuevamente.");
    } finally {
      setProcesando(false);
    }
  }

  if (entradas?.length === 0) {
    return (
      <div className="p-6 text-center mt-10">
        <AlertCircle className="h-10 w-10 mx-auto text-amber-500 mb-2" />
        <h2 className="font-bold text-lg">No hay productos en caja</h2>
        <p className="text-muted-foreground">
          Ve a la pestaña de "Entrada" para registrar tu inventario primero.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
      {/* Columna Agregar */}
      <div className="space-y-4">
        <Card className="border-muted shadow-sm">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-lg">Nueva venta</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="flex gap-2 items-center">
              <div className="flex-1">
                <Select
                  value={productoSeleccionado}
                  onValueChange={(val) => setProductoSeleccionado(val || "")}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Seleccione...">
                      {nombreProductoSeleccionado}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {productosParaVender.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-20">
                <Input
                  type="number"
                  min="1"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  className="h-11 text-center font-medium"
                  placeholder="Cant."
                />
              </div>

              <Button
                onClick={agregarAlCarrito}
                disabled={!productoSeleccionado}
                className="h-11 px-3 shrink-0"
                title="Añadir al Ticket"
              >
                <ShoppingCart className="h-5 w-5" />
                <Plus className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Columna Carrito (Ticket y Cobro) */}
      <div className="space-y-4">
        {/* Ticket Compacto */}
        <Card className="border-muted shadow-sm h-fit">
          <CardHeader className="py-2 px-4 bg-muted/20 border-b">
            <CardTitle className="text-base font-semibold">Ticket</CardTitle>
          </CardHeader>
          <CardContent className="p-0 max-h-75 overflow-y-auto">
            {carrito.length === 0 ? (
              <p className="text-center p-6 text-muted-foreground text-sm">
                El carrito está vacío
              </p>
            ) : (
              <div className="divide-y">
                {carrito.map((item, i) => (
                  <div
                    key={i}
                    className="flex justify-between py-2 px-4 items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {item.nombre}{" "}
                        <span className="text-xs text-muted-foreground font-normal">
                          ({item.cantidad} * ${item.precioUnitario})
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-sm">
                        ${item.cantidad * item.precioUnitario}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:bg-destructive/10"
                        onClick={() => quitarDelCarrito(i)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Panel de Cobro */}
        <Card className="border-muted shadow-sm">
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-muted-foreground">
                Total a cobrar:
              </span>
              <span className="text-2xl font-bold">${total}</span>
            </div>

            <div className="flex flex-row gap-2 items-center">
              <Button
                variant={metodoPago === "efectivo" ? "default" : "outline"}
                onClick={() => setMetodoPago("efectivo")}
                className="h-12 w-12 shrink-0 text-xl font-bold"
                title="Pago en Efectivo"
              >
                $
              </Button>

              <Button
                variant={metodoPago === "transferencia" ? "default" : "outline"}
                onClick={() => setMetodoPago("transferencia")}
                className="h-12 w-12 shrink-0"
                title="Pago por Transferencia"
              >
                <CreditCard className="h-5 w-5" />
              </Button>

              <Button
                className={`h-12 flex-1 font-semibold text-base ${exito ? "bg-green-600 hover:bg-green-700" : "bg-primary"}`}
                onClick={cobrar}
                disabled={carrito.length === 0 || procesando}
              >
                {exito ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 mr-2" /> ¡Listo!
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-5 w-5 mr-2" /> Cobrar
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

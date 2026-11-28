import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Banknote,
  CreditCard,
  TrendingUp,
  PackageOpen,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportarTurno } from "@/lib/backup";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEntradas, useVentas } from "@/lib/hooks/useTurno";

export default function Estado() {
  const entradas = useEntradas();
  const ventas = useVentas();

  const resumen = useMemo(() => {
    if (!entradas) return null;

    let recaudadoEfectivo = 0;
    let recaudadoTransferencia = 0;
    let recaudadoTotal = 0;
    const ventasPorProducto: Record<number, { cant: number; imp: number }> = {};

    ventas?.forEach((v) => {
      if (v.metodoPago === "efectivo") recaudadoEfectivo += v.total;
      if (v.metodoPago === "transferencia") recaudadoTransferencia += v.total;
      recaudadoTotal += v.total;

      v.detalles.forEach((d) => {
        if (!ventasPorProducto[d.entradaId]) {
          ventasPorProducto[d.entradaId] = { cant: 0, imp: 0 };
        }
        ventasPorProducto[d.entradaId].cant += d.cantidad;
        ventasPorProducto[d.entradaId].imp += d.subtotal;
      });
    });

    const tabla = entradas.map((e) => {
      const v = ventasPorProducto[e.id] || { cant: 0, imp: 0 };
      return {
        id: e.id,
        nombre: e.nombre,
        cantidad: e.cantidad,
        vendido: v.cant,
        disponible: e.cantidad - v.cant,
        importeTotal: v.imp,
      };
    });

    return { tabla, recaudadoEfectivo, recaudadoTransferencia, recaudadoTotal };
  }, [entradas, ventas]);

  if (!resumen) return <div className="p-6 text-center">Calculando...</div>;

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Estado del turno</h1>
        <Button
          variant="outline"
          size="icon"
          title="Descargar Turno"
          onClick={async () => {
            const exito = await exportarTurno();
            if (!exito) alert("Error al descargar el turno");
          }}
        >
          <Download className="h-4 w-4" />
        </Button>
      </div>

      {/* TARJETAS EN UNA SOLA FILA */}
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        {/* 1. TOTAL */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3 md:p-4 flex flex-col md:flex-row items-center md:items-start gap-1 md:gap-4 text-center md:text-left">
            <div className="p-2 bg-primary/10 rounded-full text-primary hidden md:block">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] md:text-sm font-medium text-muted-foreground md:normal-case leading-tight truncate">
                Total
              </p>
              <p className="text-lg md:text-2xl font-bold">
                ${resumen.recaudadoTotal}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 2. EFECTIVO */}
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-3 md:p-4 flex flex-col md:flex-row items-center md:items-start gap-1 md:gap-4 text-center md:text-left">
            <div className="p-2 bg-green-100 rounded-full text-green-700 hidden md:block">
              <Banknote className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] md:text-sm font-medium text-green-800/70 md:normal-case leading-tight truncate">
                Efectivo
              </p>
              <p className="text-lg md:text-2xl font-bold text-green-900">
                ${resumen.recaudadoEfectivo}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 3. TRANSFERENCIA */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-3 md:p-4 flex flex-col md:flex-row items-center md:items-start gap-1 md:gap-4 text-center md:text-left">
            <div className="p-2 bg-blue-100 rounded-full text-blue-700 hidden md:block">
              <CreditCard className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] md:text-sm font-medium text-blue-800/70 md:normal-case leading-tight truncate">
                Transferencia
              </p>
              <p className="text-lg md:text-2xl font-bold text-blue-900">
                ${resumen.recaudadoTransferencia}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TABLA SIMPLIFICADA */}
      <Card>
        <CardHeader className="border-b pb-2">
          <CardTitle className="flex gap-2 items-center">
            <PackageOpen className="h-5 w-5" /> Inventario actual
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead className="text-center">Cant. I.</TableHead>
                <TableHead className="text-center text-amber-600">
                  Cant. V.
                </TableHead>
                <TableHead className="text-center text-primary font-bold">
                  Cant. F.
                </TableHead>
                <TableHead className="text-right font-bold">Importe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resumen.tabla.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.nombre}</TableCell>
                  <TableCell className="text-center">{t.cantidad}</TableCell>
                  <TableCell className="text-center font-medium text-amber-600">
                    {t.vendido}
                  </TableCell>
                  <TableCell
                    className={`text-center font-bold text-lg ${t.disponible === 0 ? "text-destructive" : "text-primary"}`}
                  >
                    {t.disponible}
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    ${t.importeTotal}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

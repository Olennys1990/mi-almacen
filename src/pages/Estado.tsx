import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Coffee, Pizza, PackageOpen, Download, ChevronDown, TrendingUp, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportarTurno } from "@/lib/backup";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useEntradas, useVentas } from "@/lib/hooks/useTurno";
import { CATEGORIAS, type Categoria } from "@/lib/categorias";

type PorCategoria = Record<Categoria | "Sin cat.", number>;

const CATS_SIN_PIZ: readonly Categoria[] = CATEGORIAS.filter((c) => c !== "Piz.");

function initCategorias(): PorCategoria {
  const base = { "Sin cat.": 0 } as PorCategoria;
  for (const c of CATEGORIAS) base[c] = 0;
  return base;
}

function DesgloseCategorias({
  datos,
  colorClass,
  cats,
}: {
  datos: PorCategoria;
  colorClass: string;
  cats: readonly Categoria[];
}) {
  const sinCat = datos["Sin cat."] || 0;
  return (
    <div className="w-full space-y-0.5">
      {cats.map((cat) => (
        <div key={cat} className="flex justify-between items-baseline text-[10px] md:text-xs leading-tight">
          <span className="text-muted-foreground truncate pr-1">{cat}</span>
          <span className={`font-semibold tabular-nums ${colorClass}`}>${datos[cat] || 0}</span>
        </div>
      ))}
      {sinCat > 0 && (
        <div className="flex justify-between items-baseline text-[10px] md:text-xs leading-tight italic">
          <span className="text-muted-foreground truncate pr-1">Sin cat.</span>
          <span className={`font-semibold tabular-nums ${colorClass}`}>${sinCat}</span>
        </div>
      )}
    </div>
  );
}

export default function Estado() {
  const entradas = useEntradas();
  const ventas = useVentas();
  
  // Estados para los detalles generales
  const [expandidoGeneral, setExpandidoGeneral] = useState(false);
  const [expandidoCafeteria, setExpandidoCafeteria] = useState(false);
  
  // Estados para los ojitos de las cuentas de transferencia
  const [verCuentasGen, setVerCuentasGen] = useState(false);
  const [verCuentasCaf, setVerCuentasCaf] = useState(false);
  const [verCuentasPiz, setVerCuentasPiz] = useState(false);

  const resumen = useMemo(() => {
    if (!entradas) return null;

    // --- GENERAL (todo, incluye pizzas) ---
    let generalTotal = 0;
    let generalEfectivo = 0;
    let generalTransferencia = 0;
    let generalTrPersonal = 0;
    let generalTrEmpresarial = 0;
    const generalPorCat = initCategorias();
    const generalEfPorCat = initCategorias();
    const generalTrPorCat = initCategorias();

    // --- CAFETERÍA (sin pizzas) ---
    let cafTotal = 0;
    let cafEfectivo = 0;
    let cafTransferencia = 0;
    let cafTrPersonal = 0;
    let cafTrEmpresarial = 0;
    const cafPorCat = initCategorias();
    const cafEfPorCat = initCategorias();
    const cafTrPorCat = initCategorias();

    // --- PIZZAS (solo Piz.) ---
    let pizTotal = 0;
    let pizEfectivo = 0;
    let pizTransferencia = 0;
    let pizTrPersonal = 0;
    let pizTrEmpresarial = 0;

    const ventasPorProducto: Record<number, { cant: number; imp: number }> = {};

    const mapaCategorias: Record<number, Categoria | "Sin cat."> = {};
    entradas.forEach((e) => {
      mapaCategorias[e.id] = e.categoria || "Sin cat.";
    });

    ventas?.forEach((v) => {
      const esEfectivo = v.metodoPago === "efectivo";

      v.detalles.forEach((d) => {
        if (!ventasPorProducto[d.entradaId]) ventasPorProducto[d.entradaId] = { cant: 0, imp: 0 };
        ventasPorProducto[d.entradaId].cant += d.cantidad;
        ventasPorProducto[d.entradaId].imp += d.subtotal;

        const cat = mapaCategorias[d.entradaId] || "Sin cat.";

        // GENERAL
        generalTotal += d.subtotal;
        generalPorCat[cat] += d.subtotal;
        if (esEfectivo) {
          generalEfectivo += d.subtotal;
          generalEfPorCat[cat] += d.subtotal;
        } else {
          generalTransferencia += d.subtotal;
          generalTrPorCat[cat] += d.subtotal;
          if (v.cuenta === "personal") generalTrPersonal += d.subtotal;
          else if (v.cuenta === "empresarial") generalTrEmpresarial += d.subtotal;
        }

        // CAFETERÍA vs PIZZAS
        if (cat === "Piz.") {
          pizTotal += d.subtotal;
          if (esEfectivo) {
            pizEfectivo += d.subtotal;
          } else {
            pizTransferencia += d.subtotal;
            if (v.cuenta === "personal") pizTrPersonal += d.subtotal;
            else if (v.cuenta === "empresarial") pizTrEmpresarial += d.subtotal;
          }
        } else {
          cafTotal += d.subtotal;
          cafPorCat[cat] += d.subtotal;
          if (esEfectivo) {
            cafEfectivo += d.subtotal;
            cafEfPorCat[cat] += d.subtotal;
          } else {
            cafTransferencia += d.subtotal;
            cafTrPorCat[cat] += d.subtotal;
            if (v.cuenta === "personal") cafTrPersonal += d.subtotal;
            else if (v.cuenta === "empresarial") cafTrEmpresarial += d.subtotal;
          }
        }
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

    return {
      tabla,
      // General
      generalTotal, generalEfectivo, generalTransferencia,
      generalTrPersonal, generalTrEmpresarial,
      generalPorCat, generalEfPorCat, generalTrPorCat,
      // Cafetería
      cafTotal, cafEfectivo, cafTransferencia,
      cafTrPersonal, cafTrEmpresarial,
      cafPorCat, cafEfPorCat, cafTrPorCat,
      // Pizzas
      pizTotal, pizEfectivo, pizTransferencia,
      pizTrPersonal, pizTrEmpresarial,
    };
  }, [entradas, ventas]);

  if (!resumen) return <div className="p-6 text-center">Calculando...</div>;

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-6xl mx-auto pb-[calc(4rem+var(--safe-bottom))] md:pb-6">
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

      {/* ===================== ÁREA CIERRE TOTAL ===================== */}
      <section>
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-xs font-bold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wider">
            <TrendingUp className="h-4 w-4" /> Cierre Total
          </h2>
          <button
            type="button"
            onClick={() => setExpandidoGeneral(!expandidoGeneral)}
            className="text-[10px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-0.5"
          >
            {expandidoGeneral ? "Ocultar" : "Ver detalle"}
            <ChevronDown className={`h-3 w-3 transition-transform ${expandidoGeneral ? "rotate-180" : ""}`} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 items-start">
          {/* Total */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-muted-foreground truncate">Total</span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums shrink-0">${resumen.generalTotal}</span>
              </div>
              {expandidoGeneral && (
                <div className="mt-1 pt-1 border-t border-primary/20">
                  <DesgloseCategorias datos={resumen.generalPorCat} colorClass="text-primary" cats={CATEGORIAS} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Efectivo */}
          <Card className="bg-green-50 border-green-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-green-800/70 truncate">Efectivo</span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-green-900 shrink-0">${resumen.generalEfectivo}</span>
              </div>
              {expandidoGeneral && (
                <div className="mt-1 pt-1 border-t border-green-200">
                  <DesgloseCategorias datos={resumen.generalEfPorCat} colorClass="text-green-900" cats={CATEGORIAS} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Transferencia */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[9px] md:text-xs font-semibold text-blue-800/70 truncate">
                    <span className="md:hidden">Transf.</span>
                    <span className="hidden md:inline">Transferencia</span>
                  </span>
                  <button onClick={() => setVerCuentasGen(!verCuentasGen)} className="text-blue-700/50 hover:text-blue-900 transition-colors">
                    {verCuentasGen ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </button>
                </div>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-blue-900 shrink-0">${resumen.generalTransferencia}</span>
              </div>
              
              {/* Desglose por cuenta (al tocar el ojo) */}
              {verCuentasGen && (
                <div className="mt-1 pt-1 border-t border-blue-200/50 space-y-0.5">
                  <div className="flex justify-between items-baseline text-[10px] text-blue-900/80">
                    <span>Personal</span>
                    <span className="font-semibold tabular-nums">${resumen.generalTrPersonal}</span>
                  </div>
                  <div className="flex justify-between items-baseline text-[10px] text-blue-900/80">
                    <span>Empresarial</span>
                    <span className="font-semibold tabular-nums">${resumen.generalTrEmpresarial}</span>
                  </div>
                </div>
              )}

              {expandidoGeneral && (
                <div className="mt-1 pt-1 border-t border-blue-200/50">
                  <DesgloseCategorias datos={resumen.generalTrPorCat} colorClass="text-blue-900" cats={CATEGORIAS} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ===================== ÁREA CIERRE CAFETERÍA ===================== */}
      <section>
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-xs font-bold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wider">
            <Coffee className="h-4 w-4" /> Cierre Cafetería
          </h2>
          <button
            type="button"
            onClick={() => setExpandidoCafeteria(!expandidoCafeteria)}
            className="text-[10px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-0.5"
          >
            {expandidoCafeteria ? "Ocultar" : "Ver detalle"}
            <ChevronDown className={`h-3 w-3 transition-transform ${expandidoCafeteria ? "rotate-180" : ""}`} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 items-start">
          {/* Total */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-muted-foreground truncate">Total</span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums shrink-0">${resumen.cafTotal}</span>
              </div>
              {expandidoCafeteria && (
                <div className="mt-1 pt-1 border-t border-primary/20">
                  <DesgloseCategorias datos={resumen.cafPorCat} colorClass="text-primary" cats={CATS_SIN_PIZ} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Efectivo */}
          <Card className="bg-green-50 border-green-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-green-800/70 truncate">Efectivo</span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-green-900 shrink-0">${resumen.cafEfectivo}</span>
              </div>
              {expandidoCafeteria && (
                <div className="mt-1 pt-1 border-t border-green-200">
                  <DesgloseCategorias datos={resumen.cafEfPorCat} colorClass="text-green-900" cats={CATS_SIN_PIZ} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Transferencia */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[9px] md:text-xs font-semibold text-blue-800/70 truncate">
                    <span className="md:hidden">Transf.</span>
                    <span className="hidden md:inline">Transferencia</span>
                  </span>
                  <button onClick={() => setVerCuentasCaf(!verCuentasCaf)} className="text-blue-700/50 hover:text-blue-900 transition-colors">
                    {verCuentasCaf ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </button>
                </div>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-blue-900 shrink-0">${resumen.cafTransferencia}</span>
              </div>

              {verCuentasCaf && (
                <div className="mt-1 pt-1 border-t border-blue-200/50 space-y-0.5">
                  <div className="flex justify-between items-baseline text-[10px] text-blue-900/80">
                    <span>Personal</span>
                    <span className="font-semibold tabular-nums">${resumen.cafTrPersonal}</span>
                  </div>
                  <div className="flex justify-between items-baseline text-[10px] text-blue-900/80">
                    <span>Empresarial</span>
                    <span className="font-semibold tabular-nums">${resumen.cafTrEmpresarial}</span>
                  </div>
                </div>
              )}

              {expandidoCafeteria && (
                <div className="mt-1 pt-1 border-t border-blue-200/50">
                  <DesgloseCategorias datos={resumen.cafTrPorCat} colorClass="text-blue-900" cats={CATS_SIN_PIZ} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ===================== ÁREA PIZZAS ===================== */}
      <section>
        <h2 className="text-xs font-bold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wider mb-1.5">
          <Pizza className="h-4 w-4" /> Pizzas
        </h2>

        <div className="grid grid-cols-3 gap-2 items-start">
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-amber-900/70 truncate">Total</span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-amber-900 shrink-0">${resumen.pizTotal}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-amber-900/70 truncate">Efectivo</span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-amber-900 shrink-0">${resumen.pizEfectivo}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[9px] md:text-xs font-semibold text-amber-900/70 truncate">
                    <span className="md:hidden">Transf.</span>
                    <span className="hidden md:inline">Transferencia</span>
                  </span>
                  <button onClick={() => setVerCuentasPiz(!verCuentasPiz)} className="text-amber-700/50 hover:text-amber-900 transition-colors">
                    {verCuentasPiz ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </button>
                </div>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-amber-900 shrink-0">${resumen.pizTransferencia}</span>
              </div>

              {verCuentasPiz && (
                <div className="mt-1 pt-1 border-t border-amber-200/50 space-y-0.5">
                  <div className="flex justify-between items-baseline text-[10px] text-amber-900/80">
                    <span>Personal</span>
                    <span className="font-semibold tabular-nums">${resumen.pizTrPersonal}</span>
                  </div>
                  <div className="flex justify-between items-baseline text-[10px] text-amber-900/80">
                    <span>Empresarial</span>
                    <span className="font-semibold tabular-nums">${resumen.pizTrEmpresarial}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ===================== INVENTARIO ===================== */}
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
                <TableHead className="text-left font-bold">Producto</TableHead>
                <TableHead className="text-center font-bold">Cant. I.</TableHead>
                <TableHead className="text-center font-bold">Cant. V.</TableHead>
                <TableHead className="text-center font-bold">Cant. F.</TableHead>
                <TableHead className="text-right font-bold">Importe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resumen.tabla.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.nombre}</TableCell>
                  <TableCell className="text-center">{t.cantidad}</TableCell>
                  <TableCell className="text-center">{t.vendido}</TableCell>
                  <TableCell className={`text-center ${t.disponible === 0 ? "text-destructive" : "text-primary"}`}>
                    {t.disponible}
                  </TableCell>
                  <TableCell className="text-right">${t.importeTotal}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
import { Fragment, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Coffee,
  Pizza,
  PackageOpen,
  Download,
  ChevronDown,
  TrendingUp,
  Eye,
  EyeOff,
  Store,
  Wallet,
  CreditCard,
  Lock,
  Unlock,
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
import { useEntradas, useVentas, useConfig } from "@/lib/hooks/useTurno";
import { CATEGORIAS, type Categoria } from "@/lib/categorias";
import { usePrivacy } from "@/lib/hooks/usePrivacy";
import { ContadorBilletes } from "@/components/ContadorBilletes";

type PorCategoria = Record<Categoria | "Sin cat.", number>;

const CATS_CAFETERIA: readonly Categoria[] = CATEGORIAS.filter(
  (c) => c !== "Piz" && c !== "Mio",
);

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
        <div
          key={cat}
          className="flex justify-between items-baseline text-[10px] md:text-xs leading-tight"
        >
          <span className="text-muted-foreground truncate pr-1">{cat}</span>
          <span className={`font-semibold tabular-nums ${colorClass}`}>
            ${datos[cat] || 0}
          </span>
        </div>
      ))}
      {sinCat > 0 && (
        <div className="flex justify-between items-baseline text-[10px] md:text-xs leading-tight italic">
          <span className="text-muted-foreground truncate pr-1">Sin cat.</span>
          <span className={`font-semibold tabular-nums ${colorClass}`}>
            ${sinCat}
          </span>
        </div>
      )}
    </div>
  );
}

export default function Estado() {
  const entradas = useEntradas();
  const ventas = useVentas();
  const config = useConfig();
  const { hideMio, toggleHideMio } = usePrivacy(); // <-- NUEVO

  const [expandidoGeneral, setExpandidoGeneral] = useState(false);
  const [expandidoCafeteria, setExpandidoCafeteria] = useState(false);

  const [verCuentasGen, setVerCuentasGen] = useState(false);
  const [verCuentasCaf, setVerCuentasCaf] = useState(false);
  const [verCuentasMio, setVerCuentasMio] = useState(false);
  const [verCuentasPiz, setVerCuentasPiz] = useState(false);

  const resumen = useMemo(() => {
    if (!entradas) return null;

    let generalTotal = 0;
    let generalEfectivo = 0;
    let generalTransferencia = 0;
    let generalTrPersonal = 0;
    let generalTrEmpresarial = 0;
    const generalPorCat = initCategorias();
    const generalEfPorCat = initCategorias();
    const generalTrPorCat = initCategorias();

    let cafTotal = 0;
    let cafEfectivo = 0;
    let cafTransferencia = 0;
    let cafTrPersonal = 0;
    let cafTrEmpresarial = 0;
    const cafPorCat = initCategorias();
    const cafEfPorCat = initCategorias();
    const cafTrPorCat = initCategorias();

    let mioTotal = 0;
    let mioEfectivo = 0;
    let mioTransferencia = 0;
    let mioTrPersonal = 0;
    let mioTrEmpresarial = 0;

    let pizTotal = 0;
    let pizEfectivo = 0;
    let pizTransferencia = 0;
    let pizTrPersonal = 0;
    let pizTrEmpresarial = 0;

    const ventasPorProducto: Record<number, { cant: number; imp: number }> = {};

    const mapaCategorias: Record<number, string> = {};
    entradas.forEach((e) => {
      mapaCategorias[e.id] = (e.categoria || "Sin cat.").trim();
    });

    ventas?.forEach((v) => {
      const esEfectivo = v.metodoPago === "efectivo";

      v.detalles.forEach((d) => {
        const catRaw = mapaCategorias[d.entradaId] || "Sin cat.";

        // FILTRO DE PRIVACIDAD PARA TOTALES
        if (hideMio && catRaw === "Mio") return;

        if (!ventasPorProducto[d.entradaId])
          ventasPorProducto[d.entradaId] = { cant: 0, imp: 0 };
        ventasPorProducto[d.entradaId].cant += d.cantidad;
        ventasPorProducto[d.entradaId].imp += d.subtotal;

        const cat = catRaw as Categoria | "Sin cat.";

        generalTotal += d.subtotal;
        generalPorCat[cat] = (generalPorCat[cat] || 0) + d.subtotal;
        if (esEfectivo) {
          generalEfectivo += d.subtotal;
          generalEfPorCat[cat] = (generalEfPorCat[cat] || 0) + d.subtotal;
        } else {
          generalTransferencia += d.subtotal;
          generalTrPorCat[cat] = (generalTrPorCat[cat] || 0) + d.subtotal;
          if (v.cuenta === "personal") generalTrPersonal += d.subtotal;
          else if (v.cuenta === "empresarial")
            generalTrEmpresarial += d.subtotal;
        }

        if (catRaw === "Piz") {
          pizTotal += d.subtotal;
          if (esEfectivo) {
            pizEfectivo += d.subtotal;
          } else {
            pizTransferencia += d.subtotal;
            if (v.cuenta === "personal") pizTrPersonal += d.subtotal;
            else if (v.cuenta === "empresarial") pizTrEmpresarial += d.subtotal;
          }
        } else if (catRaw === "Mio") {
          mioTotal += d.subtotal;
          if (esEfectivo) {
            mioEfectivo += d.subtotal;
          } else {
            mioTransferencia += d.subtotal;
            if (v.cuenta === "personal") mioTrPersonal += d.subtotal;
            else if (v.cuenta === "empresarial") mioTrEmpresarial += d.subtotal;
          }
        } else {
          cafTotal += d.subtotal;
          cafPorCat[cat] = (cafPorCat[cat] || 0) + d.subtotal;
          if (esEfectivo) {
            cafEfectivo += d.subtotal;
            cafEfPorCat[cat] = (cafEfPorCat[cat] || 0) + d.subtotal;
          } else {
            cafTransferencia += d.subtotal;
            cafTrPorCat[cat] = (cafTrPorCat[cat] || 0) + d.subtotal;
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
        categoria: e.categoria || "Sin cat.",
        cantidad: e.cantidad,
        cantidadExtra: e.cantidadExtra || 0, 
        vendido: v.cant,
        disponible: e.cantidad + (e.cantidadExtra || 0) - v.cant,
        precio: e.precio,
        importeTotal: v.imp,
      };
    });

    return {
      tabla,
      generalTotal,
      generalEfectivo,
      generalTransferencia,
      generalTrPersonal,
      generalTrEmpresarial,
      generalPorCat,
      generalEfPorCat,
      generalTrPorCat,
      cafTotal,
      cafEfectivo,
      cafTransferencia,
      cafTrPersonal,
      cafTrEmpresarial,
      cafPorCat,
      cafEfPorCat,
      cafTrPorCat,
      mioTotal,
      mioEfectivo,
      mioTransferencia,
      mioTrPersonal,
      mioTrEmpresarial,
      pizTotal,
      pizEfectivo,
      pizTransferencia,
      pizTrPersonal,
      pizTrEmpresarial,
    };
  }, [entradas, ventas, hideMio]); // <-- Añadido hideMio a las dependencias

  const tablaAgrupada = useMemo(() => {
    if (!resumen) return {};

    const grupos: Record<
      string,
      { productos: typeof resumen.tabla; totalImporte: number }
    > = {};

    const orden = [...CATEGORIAS, "Sin cat."];
    orden.forEach((c) => {
      grupos[c] = { productos: [], totalImporte: 0 };
    });

    resumen.tabla.forEach((t) => {
      const cat = t.categoria || "Sin cat.";
      // FILTRO DE PRIVACIDAD PARA LA TABLA
      if (hideMio && cat === "Mio") return;

      if (!grupos[cat]) grupos[cat] = { productos: [], totalImporte: 0 };
      grupos[cat].productos.push(t);
      grupos[cat].totalImporte += t.importeTotal;
    });

    return grupos;
  }, [resumen, hideMio]); // <-- Añadido hideMio a las dependencias

  if (!resumen) return <div className="p-6 text-center">Calculando...</div>;

  const saldoEsperadoBilletera =
    (config?.montoInicialEfectivo || 0) + resumen.generalEfectivo;
  const saldoEsperadoTarjeta =
    (config?.montoInicialTarjeta || 0) + resumen.generalTrPersonal;

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-6xl mx-auto pb-[calc(4rem+var(--safe-bottom))] md:pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Estado del turno</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            title={hideMio ? "Mostrar Mio" : "Ocultar Mio (Privacidad)"}
            onClick={toggleHideMio}
          >
            {hideMio ? (
              <Lock className="h-4 w-4 text-destructive" />
            ) : (
              <Unlock className="h-4 w-4" />
            )}
          </Button>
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
      </div>

      <section>
        <h2 className="text-xs font-bold flex items-center gap-1.5 text-slate-700 uppercase tracking-wider mb-1.5">
          <Wallet className="h-4 w-4 text-slate-600" /> Saldos Esperados (Cierre
          de Cuentas)
        </h2>

        <div className="grid grid-cols-2 gap-2">
          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="px-3 py-2">
              <div className="flex justify-between items-center border-b border-slate-200 pb-1 mb-1">
                <span className="text-xs font-semibold text-slate-900 flex items-center gap-1">
                  <Wallet className="h-3 w-3" /> Billetera
                </span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  ${saldoEsperadoBilletera}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-600">
                <span>Inicial: ${config?.montoInicialEfectivo || 0}</span>
                <span>+ Ventas: ${resumen.generalEfectivo}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="px-3 py-2">
              <div className="flex justify-between items-center border-b border-slate-200 pb-1 mb-1">
                <span className="text-xs font-semibold text-slate-900 flex items-center gap-1">
                  <CreditCard className="h-3 w-3" /> Tarjeta Personal
                </span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  ${saldoEsperadoTarjeta}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-600">
                <span>Inicial: ${config?.montoInicialTarjeta || 0}</span>
                <span>+ Ventas: ${resumen.generalTrPersonal}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-xs font-bold flex items-center gap-1.5 text-slate-700 uppercase tracking-wider">
            <TrendingUp className="h-4 w-4 text-slate-600" /> Cierre Total
          </h2>
          <button
            type="button"
            onClick={() => setExpandidoGeneral(!expandidoGeneral)}
            className="text-[10px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-0.5"
          >
            {expandidoGeneral ? "Ocultar" : "Ver detalle"}
            <ChevronDown
              className={`h-3 w-3 transition-transform ${expandidoGeneral ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 items-start">
          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-slate-600 truncate">
                  Total
                </span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-slate-900 shrink-0">
                  ${resumen.generalTotal}
                </span>
              </div>
              {expandidoGeneral && (
                <div className="mt-1 pt-1 border-t border-slate-200">
                  <DesgloseCategorias
                    datos={resumen.generalPorCat}
                    colorClass="text-slate-900"
                    cats={
                      hideMio
                        ? CATEGORIAS.filter((c) => c !== "Mio")
                        : CATEGORIAS
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-slate-600 truncate">
                  Efectivo
                </span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-slate-900 shrink-0">
                  ${resumen.generalEfectivo}
                </span>
              </div>
              {expandidoGeneral && (
                <div className="mt-1 pt-1 border-t border-slate-200">
                  <DesgloseCategorias
                    datos={resumen.generalEfPorCat}
                    colorClass="text-slate-900"
                    cats={
                      hideMio
                        ? CATEGORIAS.filter((c) => c !== "Mio")
                        : CATEGORIAS
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[9px] md:text-xs font-semibold text-slate-600 truncate">
                    <span className="md:hidden">Transf.</span>
                    <span className="hidden md:inline">Transferencia</span>
                  </span>
                  <button
                    onClick={() => setVerCuentasGen(!verCuentasGen)}
                    className="text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    {verCuentasGen ? (
                      <EyeOff className="h-3 w-3" />
                    ) : (
                      <Eye className="h-3 w-3" />
                    )}
                  </button>
                </div>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-slate-900 shrink-0">
                  ${resumen.generalTransferencia}
                </span>
              </div>

              {verCuentasGen && (
                <div className="mt-1 pt-1 border-t border-slate-200 space-y-0.5">
                  <div className="flex justify-between items-baseline text-[10px] text-slate-600">
                    <span>Personal</span>
                    <span className="font-semibold tabular-nums">
                      ${resumen.generalTrPersonal}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline text-[10px] text-slate-600">
                    <span>Empresarial</span>
                    <span className="font-semibold tabular-nums">
                      ${resumen.generalTrEmpresarial}
                    </span>
                  </div>
                </div>
              )}

              {expandidoGeneral && (
                <div className="mt-1 pt-1 border-t border-slate-200">
                  <DesgloseCategorias
                    datos={resumen.generalTrPorCat}
                    colorClass="text-slate-900"
                    cats={
                      hideMio
                        ? CATEGORIAS.filter((c) => c !== "Mio")
                        : CATEGORIAS
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-xs font-bold flex items-center gap-1.5 text-emerald-700 uppercase tracking-wider">
            <Coffee className="h-4 w-4 text-emerald-600" /> Cierre Cafetería
          </h2>
          <button
            type="button"
            onClick={() => setExpandidoCafeteria(!expandidoCafeteria)}
            className="text-[10px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-0.5"
          >
            {expandidoCafeteria ? "Ocultar" : "Ver detalle"}
            <ChevronDown
              className={`h-3 w-3 transition-transform ${expandidoCafeteria ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 items-start">
          <Card className="bg-emerald-50 border-emerald-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-emerald-800/70 truncate">
                  Total
                </span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-emerald-900 shrink-0">
                  ${resumen.cafTotal}
                </span>
              </div>
              {expandidoCafeteria && (
                <div className="mt-1 pt-1 border-t border-emerald-200/50">
                  <DesgloseCategorias
                    datos={resumen.cafPorCat}
                    colorClass="text-emerald-900"
                    cats={CATS_CAFETERIA}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-emerald-50 border-emerald-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-emerald-800/70 truncate">
                  Efectivo
                </span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-emerald-900 shrink-0">
                  ${resumen.cafEfectivo}
                </span>
              </div>
              {expandidoCafeteria && (
                <div className="mt-1 pt-1 border-t border-emerald-200/50">
                  <DesgloseCategorias
                    datos={resumen.cafEfPorCat}
                    colorClass="text-emerald-900"
                    cats={CATS_CAFETERIA}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-emerald-50 border-emerald-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[9px] md:text-xs font-semibold text-emerald-800/70 truncate">
                    <span className="md:hidden">Transf.</span>
                    <span className="hidden md:inline">Transferencia</span>
                  </span>
                  <button
                    onClick={() => setVerCuentasCaf(!verCuentasCaf)}
                    className="text-emerald-700/50 hover:text-emerald-900 transition-colors"
                  >
                    {verCuentasCaf ? (
                      <EyeOff className="h-3 w-3" />
                    ) : (
                      <Eye className="h-3 w-3" />
                    )}
                  </button>
                </div>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-emerald-900 shrink-0">
                  ${resumen.cafTransferencia}
                </span>
              </div>

              {verCuentasCaf && (
                <div className="mt-1 pt-1 border-t border-emerald-200/50 space-y-0.5">
                  <div className="flex justify-between items-baseline text-[10px] text-emerald-800/80">
                    <span>Personal</span>
                    <span className="font-semibold tabular-nums">
                      ${resumen.cafTrPersonal}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline text-[10px] text-emerald-800/80">
                    <span>Empresarial</span>
                    <span className="font-semibold tabular-nums">
                      ${resumen.cafTrEmpresarial}
                    </span>
                  </div>
                </div>
              )}

              {expandidoCafeteria && (
                <div className="mt-1 pt-1 border-t border-emerald-200/50">
                  <DesgloseCategorias
                    datos={resumen.cafTrPorCat}
                    colorClass="text-emerald-900"
                    cats={CATS_CAFETERIA}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* AREA MIO: Solo se renderiza si hideMio es false */}
      {!hideMio && (
        <section>
          <h2 className="text-xs font-bold flex items-center gap-1.5 text-indigo-700 uppercase tracking-wider mb-1.5">
            <Store className="h-4 w-4 text-indigo-600" /> Mio
          </h2>

          <div className="grid grid-cols-3 gap-2 items-start">
            <Card className="bg-indigo-50 border-indigo-200">
              <CardContent className="px-2 py-1">
                <div className="flex justify-between items-center gap-1">
                  <span className="text-[9px] md:text-xs font-semibold text-indigo-900/70 truncate">
                    Total
                  </span>
                  <span className="text-[11px] md:text-sm font-bold tabular-nums text-indigo-900 shrink-0">
                    ${resumen.mioTotal}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-indigo-50 border-indigo-200">
              <CardContent className="px-2 py-1">
                <div className="flex justify-between items-center gap-1">
                  <span className="text-[9px] md:text-xs font-semibold text-indigo-900/70 truncate">
                    Efectivo
                  </span>
                  <span className="text-[11px] md:text-sm font-bold tabular-nums text-indigo-900 shrink-0">
                    ${resumen.mioEfectivo}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-indigo-50 border-indigo-200">
              <CardContent className="px-2 py-1">
                <div className="flex justify-between items-center gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-[9px] md:text-xs font-semibold text-indigo-900/70 truncate">
                      <span className="md:hidden">Transf.</span>
                      <span className="hidden md:inline">Transferencia</span>
                    </span>
                    <button
                      onClick={() => setVerCuentasMio(!verCuentasMio)}
                      className="text-indigo-700/50 hover:text-indigo-900 transition-colors"
                    >
                      {verCuentasMio ? (
                        <EyeOff className="h-3 w-3" />
                      ) : (
                        <Eye className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                  <span className="text-[11px] md:text-sm font-bold tabular-nums text-indigo-900 shrink-0">
                    ${resumen.mioTransferencia}
                  </span>
                </div>

                {verCuentasMio && (
                  <div className="mt-1 pt-1 border-t border-indigo-200/50 space-y-0.5">
                    <div className="flex justify-between items-baseline text-[10px] text-indigo-900/80">
                      <span>Personal</span>
                      <span className="font-semibold tabular-nums">
                        ${resumen.mioTrPersonal}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline text-[10px] text-indigo-900/80">
                      <span>Empresarial</span>
                      <span className="font-semibold tabular-nums">
                        ${resumen.mioTrEmpresarial}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-xs font-bold flex items-center gap-1.5 text-amber-700 uppercase tracking-wider mb-1.5">
          <Pizza className="h-4 w-4 text-amber-600" /> Pizzas
        </h2>

        <div className="grid grid-cols-3 gap-2 items-start">
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-amber-900/70 truncate">
                  Total
                </span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-amber-900 shrink-0">
                  ${resumen.pizTotal}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="px-2 py-1">
              <div className="flex justify-between items-center gap-1">
                <span className="text-[9px] md:text-xs font-semibold text-amber-900/70 truncate">
                  Efectivo
                </span>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-amber-900 shrink-0">
                  ${resumen.pizEfectivo}
                </span>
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
                  <button
                    onClick={() => setVerCuentasPiz(!verCuentasPiz)}
                    className="text-amber-700/50 hover:text-amber-900 transition-colors"
                  >
                    {verCuentasPiz ? (
                      <EyeOff className="h-3 w-3" />
                    ) : (
                      <Eye className="h-3 w-3" />
                    )}
                  </button>
                </div>
                <span className="text-[11px] md:text-sm font-bold tabular-nums text-amber-900 shrink-0">
                  ${resumen.pizTransferencia}
                </span>
              </div>

              {verCuentasPiz && (
                <div className="mt-1 pt-1 border-t border-amber-200/50 space-y-0.5">
                  <div className="flex justify-between items-baseline text-[10px] text-amber-900/80">
                    <span>Personal</span>
                    <span className="font-semibold tabular-nums">
                      ${resumen.pizTrPersonal}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline text-[10px] text-amber-900/80">
                    <span>Empresarial</span>
                    <span className="font-semibold tabular-nums">
                      ${resumen.pizTrEmpresarial}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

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
                <TableHead className="text-center font-bold">
                  Cant. I.
                </TableHead>
                <TableHead className="text-center font-bold">C. Ext.</TableHead>
                <TableHead className="text-center font-bold">
                  Cant. F.
                </TableHead>
                <TableHead className="text-center font-bold">
                  Cant. V.
                </TableHead>
                <TableHead className="text-center font-bold">Precio</TableHead>
                <TableHead className="text-right font-bold">Importe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(tablaAgrupada).map(([cat, grupo]) => {
                if (grupo.productos.length === 0) return null;

                return (
                  <Fragment key={cat}>
                    <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-muted-foreground/20">
                      <TableCell
                        colSpan={6}
                        className="text-left font-bold text-xs md:text-sm py-1.5 pl-2"
                      >
                        Total {cat}:
                      </TableCell>
                      <TableCell className="text-right font-bold text-xs md:text-sm py-1.5 pr-2">
                        ${grupo.totalImporte}
                      </TableCell>
                    </TableRow>

                    {grupo.productos.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium">
                          {t.nombre}
                        </TableCell>
                        <TableCell className="text-center">
                          {t.cantidad}
                        </TableCell>
                        <TableCell className="text-center">{t.cantidadExtra}</TableCell>
                        <TableCell
                          className={`text-center ${t.disponible === 0 ? "text-destructive" : "text-primary"}`}
                        >
                          {t.disponible}
                        </TableCell>
                        <TableCell className="text-center">
                          {t.vendido}
                        </TableCell>
                        <TableCell className="text-center">
                          {t.precio}
                        </TableCell>
                        <TableCell className="text-right">
                          ${t.importeTotal}
                        </TableCell>
                      </TableRow>
                    ))}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {/* ===================== ARQUEO DE BILLETES ===================== */}
      <ContadorBilletes saldoEsperado={saldoEsperadoBilletera} />
    </div>
  );
}

import { useState } from "react"
import { Calculator, RotateCcw } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const DENOMINACIONES_ARQUEO = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000] as const
type Billetes = Record<number, number>

export function ContadorBilletes({ saldoEsperado }: { saldoEsperado: number }) {
  const [billetes, setBilletes] = useState<Billetes>({})

  const totalContado = DENOMINACIONES_ARQUEO.reduce((acc, d) => acc + (billetes[d] || 0) * d, 0)
  const hayBilletes = totalContado > 0
  const diferencia = totalContado - saldoEsperado

  function manejarClickBillete(e: React.MouseEvent<HTMLDivElement>, denom: number) {
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const esIzquierda = clickX < rect.width / 2

    setBilletes(prev => {
      const actual = prev[denom] || 0
      const nueva = esIzquierda ? Math.max(0, actual - 1) : actual + 1
      if (nueva === actual) return prev
      return { ...prev, [denom]: nueva }
    })
  }

  function limpiar() {
    setBilletes({})
  }

  return (
    <Card>
      <CardHeader className="border-b pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex gap-2 items-center text-slate-700">
          <Calculator className="h-5 w-5" /> Arqueo de Caja (Billetes)
        </CardTitle>
        {hayBilletes && (
          <button
            onClick={limpiar}
            className="text-[10px] text-destructive font-semibold underline underline-offset-2 hover:text-destructive/80 transition-colors flex items-center gap-1"
          >
            <RotateCcw className="h-3 w-3" /> Limpiar
          </button>
        )}
      </CardHeader>
      <CardContent className="p-3">
        {/* Cuadrícula de billetes */}
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 mb-3">
          {DENOMINACIONES_ARQUEO.map(d => {
            const cant = billetes[d] || 0
            const activo = cant > 0
            return (
              <div
                key={d}
                onClick={(e) => manejarClickBillete(e, d)}
                className={`h-14 flex flex-col items-center justify-center rounded-lg select-none cursor-pointer active:scale-95 transition-all relative ${
                  activo
                    ? "border-2 border-emerald-600 bg-emerald-50"
                    : "border border-muted bg-background hover:bg-muted/30"
                }`}
              >
                <span className={`text-[10px] font-semibold leading-none ${activo ? "text-emerald-700" : "text-muted-foreground"}`}>
                  {d}
                </span>
                <span className={`text-lg font-black leading-none my-1 tabular-nums ${activo ? "text-emerald-700" : "text-muted-foreground/40"}`}>
                  {cant}
                </span>
                <span className={`text-[9px] leading-none font-medium tabular-nums ${activo ? "text-emerald-700/80" : "text-transparent"}`}>
                  ${cant * d}
                </span>
              </div>
            )
          })}
        </div>

        {/* Panel de totales */}
        <div className="bg-muted/30 rounded-lg p-3 border space-y-2">
          <div className="flex justify-between items-center border-b pb-2">
            <span className="text-sm font-semibold text-foreground">Total contado</span>
            <span className="text-xl font-black text-emerald-700 tabular-nums">${totalContado}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground">Esperado en billetera:</span>
            <span className="font-semibold text-slate-700 tabular-nums">${saldoEsperado}</span>
          </div>
          {hayBilletes && (
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">Diferencia:</span>
              <span className={`font-bold tabular-nums ${diferencia === 0 ? "text-green-600" : diferencia < 0 ? "text-destructive" : "text-amber-600"}`}>
                {diferencia === 0 ? "Cuadra exacto" : diferencia < 0 ? `Falta $${Math.abs(diferencia)}` : `Sobra $${diferencia}`}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
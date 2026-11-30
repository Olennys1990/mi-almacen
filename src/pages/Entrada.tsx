import { useEffect, useRef, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, RefreshCcw, Save, CheckCircle2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useEntradas, limpiarTurno, guardarEntradas } from "@/lib/hooks/useTurno";
import { importarTurno } from "@/lib/backup";
import { CATEGORIAS, type Categoria } from "@/lib/categorias";

interface FilaEditable {
  idLocal: string;
  dbId?: number;
  nombre: string;
  categoria: Categoria | "";
  precio: string;
  cantidad: string;
}

export default function EntradaPage() {
  const entradasDB = useEntradas();

  const [filas, setFilas] = useState<FilaEditable[]>([]);
  const [hayCambios, setHayCambios] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);

  const [resetAbierto, setResetAbierto] = useState(false);
  const [filaAEliminar, setFilaAEliminar] = useState<string | null>(null);

  const inicializado = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [ultimaFila, setUltimaFila] = useState<string | null>(null);

  useEffect(() => {
    if (entradasDB && !inicializado.current) {
      setFilas(
        entradasDB.map((e) => ({
          idLocal: crypto.randomUUID(),
          dbId: e.id,
          nombre: e.nombre,
          categoria: e.categoria ?? "",
          precio: String(e.precio),
          cantidad: String(e.cantidad),
        }))
      );
      inicializado.current = true;
    }
  }, [entradasDB]);

  useEffect(() => {
    if (ultimaFila && inputRefs.current[ultimaFila]) {
      inputRefs.current[ultimaFila]?.focus()
      setUltimaFila(null)
    }
  }, [ultimaFila, filas]);

  function agregarFila() {
    const nuevoId = crypto.randomUUID()
    setFilas((prev) => [...prev, {
      idLocal: nuevoId,
      dbId: undefined,
      nombre: "",
      categoria: "",
      precio: "",
      cantidad: ""
    }]);
    setUltimaFila(nuevoId)
    setHayCambios(true);
  }

  function actualizarFila(idLocal: string, campo: keyof FilaEditable, valor: string) {
    setFilas((prev) => prev.map((f) => (f.idLocal === idLocal ? { ...f, [campo]: valor } : f)));
    setHayCambios(true);
  }

  function borrarFila(idLocal: string) {
    setFilas((prev) => prev.filter((f) => f.idLocal !== idLocal));
    setHayCambios(true);
  }

  async function guardarTodo() {
    const filasValidas = filas.filter((f) => f.nombre.trim() !== "");

    if (filasValidas.length === 0) {
      alert("Debes añadir al menos un producto con nombre.");
      return;
    }

    setGuardando(true);

    await guardarEntradas(
      filasValidas.map((f) => ({
        ...(f.dbId ? { id: f.dbId } : {}),
        nombre: f.nombre.trim(),
        categoria: f.categoria,
        precio: f.precio.trim() === "" ? 0 : Number(f.precio),
        cantidad: f.cantidad.trim() === "" ? 0 : Number(f.cantidad),
      }))
    );

    setGuardando(false);
    setHayCambios(false);
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 2000);
  }

  function ejecutarReset() {
    limpiarTurno();
    setFilas([]);
    setResetAbierto(false);
    setHayCambios(false);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (confirm("¿Estás seguro? Esto reemplazará los datos actuales de la pizarra con los del archivo.")) {
      const exito = await importarTurno(file);
      if (exito) {
        alert("Turno restaurado correctamente.");
        window.location.reload();
      } else {
        alert("Error: El archivo no es válido o está dañado.");
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto pb-[calc(4rem+var(--safe-bottom))] md:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold">Entrada</h1></div>
        <div className="flex gap-2 justify-end">
          <input type="file" accept=".json" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 sm:mr-2" /> <span className="hidden sm:inline">Importar</span>
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setResetAbierto(true)}>
            <RefreshCcw className="h-4 w-4 mr-2" /> Iniciar turno
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-full min-w-[120px] font-bold">Producto</TableHead>
                <TableHead className="text-center font-bold w-[110px]">Cat.</TableHead>
                <TableHead className="text-center font-bold w-[70px]">Precio</TableHead>
                <TableHead className="text-center font-bold w-[60px]">Cant.</TableHead>
                <TableHead className="w-[44px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="p-8 text-center text-muted-foreground">
                    No hay productos. Usa la barra inferior para añadir el primero.
                  </TableCell>
                </TableRow>
              ) : (
                filas.map((fila) => (
                  <TableRow key={fila.idLocal} className="hover:bg-muted/10">
                    <TableCell className="p-1">
                      <Input
                        ref={(el) => { inputRefs.current[fila.idLocal] = el }}
                        value={fila.nombre}
                        onChange={(e) => actualizarFila(fila.idLocal, "nombre", e.target.value)}
                        placeholder="Ej: Café"
                        className="border-0 bg-transparent shadow-none focus-visible:ring-1 px-1 w-full text-sm"
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      <select
                        value={fila.categoria}
                        onChange={(e) => actualizarFila(fila.idLocal, "categoria", e.target.value)}
                        className="w-full h-8 text-xs px-0.5 text-center rounded border-0 bg-transparent focus-visible:ring-1 focus-visible:ring-ring outline-none cursor-pointer"
                      >
                        <option value="">—</option>
                        {CATEGORIAS.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        value={fila.precio}
                        onChange={(e) => actualizarFila(fila.idLocal, "precio", e.target.value)}
                        placeholder="0"
                        className="border-0 bg-transparent shadow-none focus-visible:ring-1 text-center px-1 w-full text-sm"
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        value={fila.cantidad}
                        onChange={(e) => actualizarFila(fila.idLocal, "cantidad", e.target.value)}
                        placeholder="0"
                        className="border-0 bg-transparent shadow-none focus-visible:ring-1 text-center px-1 w-full font-medium text-sm"
                      />
                    </TableCell>
                    <TableCell className="p-1 text-center">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => setFilaAEliminar(fila.idLocal)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex flex-row items-center gap-3 w-full">
        <Button variant="outline" onClick={agregarFila} className="flex-1 h-12 border-dashed border-2">
          <Plus className="h-5 w-5 mr-2" /> Añadir Fila
        </Button>
        <Button onClick={guardarTodo} disabled={guardando || !hayCambios} className={`flex-1 h-12 transition-all ${hayCambios ? "bg-primary hover:bg-primary/90" : "bg-muted text-muted-foreground"}`}>
          {guardadoExitoso ? (<><CheckCircle2 className="h-5 w-5 mr-2 text-green-500" /> Guardado</>) : hayCambios ? (<><Save className="h-5 w-5 mr-2" /> Guardar</>) : (<><Save className="h-5 w-5 mr-2 opacity-50" /> Guardar</>)}
        </Button>
      </div>

      <AlertDialog open={resetAbierto} onOpenChange={setResetAbierto}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Empezar un nuevo turno?</AlertDialogTitle>
            <AlertDialogDescription>Esto borrará TODA la entrada y TODAS las ventas actuales. Asegúrate de haber descargado el turno si deseas conservar los datos.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={ejecutarReset} className="bg-destructive text-white">Sí, borrar todo</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={filaAEliminar !== null} onOpenChange={() => setFilaAEliminar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Eliminar esta fila?</AlertDialogTitle></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (filaAEliminar) borrarFila(filaAEliminar); setFilaAEliminar(null); }} className="bg-destructive text-white">Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
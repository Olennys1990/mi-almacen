import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  RefreshCcw,
  Save,
  CheckCircle2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useEntradas,
  limpiarTurno,
  guardarEntradas,
} from "@/lib/hooks/useTurno";
import { importarTurno } from "@/lib/backup";

interface FilaEditable {
  idLocal: string;
  nombre: string;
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

  // Referencias
  const inicializado = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (entradasDB && !inicializado.current) {
      setFilas(
        entradasDB.map((e) => ({
          idLocal: crypto.randomUUID(),
          nombre: e.nombre,
          precio: String(e.precio),
          cantidad: String(e.cantidad),
        })),
      );
      inicializado.current = true;
    }
  }, [entradasDB]);

  function agregarFila() {
    setFilas((prev) => [
      ...prev,
      { idLocal: crypto.randomUUID(), nombre: "", precio: "", cantidad: "" },
    ]);
    setHayCambios(true);
  }

  function actualizarFila(
    idLocal: string,
    campo: keyof FilaEditable,
    valor: string,
  ) {
    setFilas((prev) =>
      prev.map((f) => (f.idLocal === idLocal ? { ...f, [campo]: valor } : f)),
    );
    setHayCambios(true);
  }

  function borrarFila(idLocal: string) {
    setFilas((prev) => prev.filter((f) => f.idLocal !== idLocal));
    setHayCambios(true);
  }

  async function guardarTodo() {
    const filasValidas = filas.filter(
      (f) => f.nombre.trim() !== "" && f.cantidad.trim() !== "",
    );

    if (filasValidas.length === 0) {
      alert("Debes añadir al menos un producto con nombre y cantidad.");
      return;
    }

    setGuardando(true);

    await guardarEntradas(
      filasValidas.map((f) => ({
        nombre: f.nombre.trim(),
        precio: Number(f.precio) || 0,
        cantidad: Number(f.cantidad) || 0,
      })),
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

    if (
      confirm(
        "¿Estás seguro? Esto reemplazará los datos actuales de la pizarra con los del archivo.",
      )
    ) {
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
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Entrada</h1>
        </div>

        <div className="flex gap-2 justify-end">
          {/* Botón de Importar (Oculto visualmente pero funcional) */}
          <input
            type="file"
            accept=".json"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4 sm:mr-2" />{" "}
            <span className="hidden sm:inline">Importar</span>
          </Button>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => setResetAbierto(true)}
          >
            <RefreshCcw className="h-4 w-4 mr-2" /> Iniciar turno
          </Button>
        </div>
      </div>

      {/* Tabla Editable */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="text-left p-3 font-medium">Producto</th>
                  <th className="text-left p-3 font-medium w-24">Precio</th>
                  <th className="text-left p-3 font-medium w-24">Cantidad</th>
                  <th className="w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="p-8 text-center text-muted-foreground"
                    >
                      No hay productos. Usa la barra inferior para añadir el
                      primero.
                    </td>
                  </tr>
                ) : (
                  filas.map((fila) => (
                    <tr key={fila.idLocal} className="hover:bg-muted/10">
                      <td className="p-2">
                        <Input
                          value={fila.nombre}
                          onChange={(e) =>
                            actualizarFila(
                              fila.idLocal,
                              "nombre",
                              e.target.value,
                            )
                          }
                          placeholder="Ej: Café"
                          className="border-0 bg-transparent shadow-none focus-visible:ring-1"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          value={fila.precio}
                          onChange={(e) =>
                            actualizarFila(
                              fila.idLocal,
                              "precio",
                              e.target.value,
                            )
                          }
                          placeholder="0"
                          className="border-0 bg-transparent shadow-none focus-visible:ring-1 text-right"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          value={fila.cantidad}
                          onChange={(e) =>
                            actualizarFila(
                              fila.idLocal,
                              "cantidad",
                              e.target.value,
                            )
                          }
                          placeholder="0"
                          className="border-0 bg-transparent shadow-none focus-visible:ring-1 text-right font-medium"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          onClick={() => setFilaAEliminar(fila.idLocal)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* BOTONES DE ACCIÓN */}
      <div className="flex flex-row items-center gap-3 w-full">
        <Button
          variant="outline"
          onClick={agregarFila}
          className="flex-1 h-12 border-dashed border-2"
        >
          <Plus className="h-5 w-5 mr-2" /> Añadir Fila
        </Button>

        <Button
          onClick={guardarTodo}
          disabled={guardando || !hayCambios}
          className={`flex-1 h-12 transition-all ${
            hayCambios
              ? "bg-primary hover:bg-primary/90"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {guardadoExitoso ? (
            <>
              <CheckCircle2 className="h-5 w-5 mr-2 text-green-500" /> Guardado
            </>
          ) : hayCambios ? (
            <>
              <Save className="h-5 w-5 mr-2" /> Guardar
            </>
          ) : (
            <>
              <Save className="h-5 w-5 mr-2 opacity-50" /> Guardar
            </>
          )}
        </Button>
      </div>

      {/* AlertDialog para Nuevo Turno */}
      <AlertDialog open={resetAbierto} onOpenChange={setResetAbierto}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Empezar un nuevo turno?</AlertDialogTitle>
            <AlertDialogDescription>
              Esto borrará TODA la entrada y TODAS las ventas actuales.
              Asegúrate de haber descargado el turno si deseas conservar los
              datos. La app quedará en blanco.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={ejecutarReset}
              className="bg-destructive text-white"
            >
              Sí, borrar todo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog para Eliminar Fila */}
      <AlertDialog
        open={filaAEliminar !== null}
        onOpenChange={() => setFilaAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta fila?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (filaAEliminar) borrarFila(filaAEliminar);
                setFilaAEliminar(null);
              }}
              className="bg-destructive text-white"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

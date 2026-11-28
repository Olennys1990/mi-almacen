import { db } from "@/lib/db"

export async function exportarTurno() {
  try {
    const entradas = await db.entradas.toArray()
    const ventas = await db.ventas.toArray()
    const venta_detalles = await db.venta_detalles.toArray()

    const backupData = {
      version: 8, // Nos sirve para saber de qué versión es el backup
      fecha: new Date().toISOString(),
      entradas,
      ventas,
      venta_detalles
    }

    const jsonString = JSON.stringify(backupData, null, 2)
    const blob = new Blob([jsonString], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    
    // Crear un enlace invisible para forzar la descarga
    const a = document.createElement("a")
    a.href = url
    // Nombre del archivo: turno_2026-11-28.json
    a.download = `turno_${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    return true
  } catch (error) {
    console.error("Error al exportar:", error)
    return false
  }
}

export async function importarTurno(file: File) {
  try {
    const text = await file.text()
    const data = JSON.parse(text)

    if (!data.entradas || !data.ventas || !data.venta_detalles) {
      throw new Error("El archivo no tiene el formato correcto.")
    }

    // Limpiamos y restauramos en una transacción segura
    await db.transaction("rw", db.entradas, db.ventas, db.venta_detalles, async () => {
      await db.entradas.clear()
      await db.ventas.clear()
      await db.venta_detalles.clear()

      if (data.entradas.length > 0) await db.entradas.bulkAdd(data.entradas)
      if (data.ventas.length > 0) await db.ventas.bulkAdd(data.ventas)
      if (data.venta_detalles.length > 0) await db.venta_detalles.bulkAdd(data.venta_detalles)
    })

    return true
  } catch (error) {
    console.error("Error al importar:", error)
    return false
  }
}
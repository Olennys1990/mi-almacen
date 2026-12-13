import { PrivacyProvider } from "@/lib/hooks/usePrivacy";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/layouts/AppLayout";

const Entrada = lazy(() => import("@/pages/Entrada"));
const Ventas = lazy(() => import("@/pages/Ventas"));
const Historial = lazy(() => import("@/pages/Historial"));
const Estado = lazy(() => import("@/pages/Estado"));

function CargandoPantalla() {
  return (
    <div className="flex items-center justify-center h-64">
      <p className="text-muted-foreground">Cargando...</p>
    </div>
  );
}

function App() {
  return (
    <PrivacyProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Suspense fallback={<CargandoPantalla />}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<Entrada />} />
              <Route path="ventas" element={<Ventas />} />
              <Route path="historial" element={<Historial />} />
              <Route path="estado" element={<Estado />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </PrivacyProvider>
  );
}

export default App;

import { NavLink, Outlet } from "react-router-dom"
import { ClipboardList, ShoppingCart, BarChart3, Receipt } from "lucide-react"
import { cn } from "@/lib/utils"

const navigation = [
  { name: "Entrada", to: "/", icon: ClipboardList },
  { name: "Vender", to: "/ventas", icon: ShoppingCart },
  { name: "Historial", to: "/historial", icon: Receipt },
  { name: "Estado", to: "/estado", icon: BarChart3 },
]

export default function AppLayout() {
  return (
    <div className="h-dvh bg-background flex flex-col md:block overflow-hidden">
      {/* Sidebar escritorio */}
      <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:w-64 border-r bg-card pt-(--safe-top) pb-(--safe-bottom) pl-(--safe-left) z-50">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold">Mis ventas</h2>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Contenido principal (Maneja su propio scroll) */}
      <main className="flex-1 md:pl-64 flex flex-col h-full overflow-hidden relative">
        <div className="flex-1 w-full overflow-y-auto">
          <Outlet />
        </div>
      </main>

      {/* Barra inferior móvil */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t bg-card pb-(--safe-bottom)">
        <div className="flex justify-around">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1 py-2 px-3 text-xs flex-1",
                  isActive ? "text-primary" : "text-muted-foreground"
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
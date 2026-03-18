import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  BarChart3,
  Wallet,
  ArrowUpFromLine,
  Users,
  FileText,
  Settings,
  LogOut,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Resumen", icon: BarChart3, href: "/dashboard", roles: ["gerente", "administracion", "solo_lectura"] },
  { label: "Ingresos", icon: Wallet, href: "/ingresos", roles: ["gerente", "administracion", "solo_lectura"] },
  { label: "Egresos", icon: ArrowUpFromLine, href: "/egresos", roles: ["gerente", "administracion", "solo_lectura"] },
  { label: "Usuarios", icon: Users, href: "/usuarios", roles: ["gerente"] },
  { label: "Reportes", icon: FileText, href: "/reportes", roles: ["gerente", "administracion", "solo_lectura"] },
  { label: "Mi Perfil", icon: Settings, href: "/perfil", roles: ["gerente", "administracion", "solo_lectura"] },
];

export function AppSidebar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex flex-col items-start">
          <svg viewBox="0 0 200 36" className="w-36 mb-1" aria-label="ONCONOR">
            <text x="0" y="28" fontFamily="Roboto, sans-serif" fontWeight="900" fontSize="30" fill="white" letterSpacing="3">
              ONCONOR
            </text>
          </svg>
          <span className="text-[11px] font-medium" style={{ color: "#16BFBB" }}>
            Contigo en la lucha
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.filter((item) => item.roles.includes(user.role)).map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={location === item.href}>
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="flex flex-col gap-2">
          <div className="text-xs text-sidebar-foreground/70">
            <p className="font-medium text-sidebar-foreground">{user.fullName}</p>
            <p className="text-[10px]">{user.role === "gerente" ? "Gerente" : user.role === "administracion" ? "Administración" : "Solo Lectura"}</p>
          </div>
          <button
            onClick={() => logout()}
            className="flex items-center gap-2 text-xs text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
            data-testid="button-logout"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar Sesión
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

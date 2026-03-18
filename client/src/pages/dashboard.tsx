import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Wallet, ArrowUpFromLine, TrendingUp, Users } from "lucide-react";
import type { Ingreso, Egreso } from "@shared/schema";

interface DashboardData {
  totalIngresos: number;
  totalEgresos: number;
  saldo: number;
  pacientesAtendidos: number;
  ingresosHoy: Ingreso[];
  egresosHoy: Egreso[];
}

function formatMoney(n: number) {
  return `S/. ${n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/dashboard");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Resumen del Día</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = [
    {
      label: "Ingresos Hoy",
      value: formatMoney(data?.totalIngresos || 0),
      icon: Wallet,
      color: "text-[#005F8E]",
      bgColor: "bg-[#005F8E]/10",
    },
    {
      label: "Egresos Hoy",
      value: formatMoney(data?.totalEgresos || 0),
      icon: ArrowUpFromLine,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
    },
    {
      label: "Saldo del Día",
      value: formatMoney(data?.saldo || 0),
      icon: TrendingUp,
      color: (data?.saldo || 0) >= 0 ? "text-emerald-600" : "text-destructive",
      bgColor: (data?.saldo || 0) >= 0 ? "bg-emerald-100 dark:bg-emerald-900/30" : "bg-destructive/10",
    },
    {
      label: "Pacientes Atendidos",
      value: String(data?.pacientesAtendidos || 0),
      icon: Users,
      color: "text-[#16BFBB]",
      bgColor: "bg-[#16BFBB]/10",
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold" data-testid="text-dashboard-title">Resumen del Día</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="border">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">{kpi.label}</p>
                  <p className={`text-lg font-bold tabular-nums mt-1 ${kpi.color}`} data-testid={`text-kpi-${kpi.label}`}>
                    {kpi.value}
                  </p>
                </div>
                <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Today's Ingresos */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Ingresos de Hoy</CardTitle>
        </CardHeader>
        <CardContent>
          {data?.ingresosHoy && data.ingresosHoy.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Paciente</TableHead>
                    <TableHead>DNI</TableHead>
                    <TableHead>Servicio</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.ingresosHoy.map((i) => (
                    <TableRow key={i.id}>
                      <TableCell className="font-medium">{i.apellidos}, {i.nombres}</TableCell>
                      <TableCell className="tabular-nums">{i.dni}</TableCell>
                      <TableCell>{i.servicio}</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{formatMoney(i.monto)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">No hay ingresos registrados hoy</p>
          )}
        </CardContent>
      </Card>

      {/* Today's Egresos */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Egresos de Hoy</CardTitle>
        </CardHeader>
        <CardContent>
          {data?.egresosHoy && data.egresosHoy.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Responsable</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.egresosHoy.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">{e.categoria}</TableCell>
                      <TableCell>{e.descripcion}</TableCell>
                      <TableCell>{e.responsable}</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{formatMoney(e.monto)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">No hay egresos registrados hoy</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2 } from "lucide-react";
import type { Ingreso, Egreso } from "@shared/schema";

function formatMoney(n: number) {
  return `S/. ${n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ReportesPage() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const enabled = !!(dateFrom && dateTo);

  const { data: ingresos = [], isLoading: loadingI } = useQuery<Ingreso[]>({
    queryKey: ["/api/ingresos", dateFrom, dateTo],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/ingresos?from=${dateFrom}&to=${dateTo}`);
      return res.json();
    },
    enabled,
  });

  const { data: egresos = [], isLoading: loadingE } = useQuery<Egreso[]>({
    queryKey: ["/api/egresos", dateFrom, dateTo],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/egresos?from=${dateFrom}&to=${dateTo}`);
      return res.json();
    },
    enabled,
  });

  const totalIngresos = ingresos.reduce((s, i) => s + i.monto, 0);
  const totalEgresos = egresos.reduce((s, e) => s + e.monto, 0);
  const saldo = totalIngresos - totalEgresos;
  const isLoading = loadingI || loadingE;

  function exportIngresosCSV() {
    const header = "Fecha,Servicio,Especialidad,Sub-Servicio,Nombres,Apellidos,DNI,Monto,Observaciones,Registrado Por\n";
    const rows = ingresos.map((i) =>
      `"${i.fecha}","${i.servicio}","${i.especialidad || ""}","${i.subServicio || ""}","${i.nombres}","${i.apellidos}","${i.dni}",${i.monto},"${i.observaciones}","${i.registradoPor}"`
    ).join("\n");
    downloadCSV(`ingresos_${dateFrom}_${dateTo}.csv`, header + rows);
  }

  function exportEgresosCSV() {
    const header = "Fecha,Categoría,Descripción,Monto,Responsable,Observaciones,Registrado Por\n";
    const rows = egresos.map((e) =>
      `"${e.fecha}","${e.categoria}","${e.descripcion}",${e.monto},"${e.responsable}","${e.observaciones}","${e.registradoPor}"`
    ).join("\n");
    downloadCSV(`egresos_${dateFrom}_${dateTo}.csv`, header + rows);
  }

  function exportCombinadoCSV() {
    const header = "Fecha,Tipo,Descripción,Monto,Detalles\n";
    const allItems = [
      ...ingresos.map((i) => ({
        fecha: i.fecha,
        tipo: "Ingreso",
        desc: `${i.apellidos}, ${i.nombres} - ${i.servicio}`,
        monto: i.monto,
        detalles: i.dni,
        createdAt: i.createdAt,
      })),
      ...egresos.map((e) => ({
        fecha: e.fecha,
        tipo: "Egreso",
        desc: `${e.categoria} - ${e.descripcion}`,
        monto: e.monto,
        detalles: e.responsable,
        createdAt: e.createdAt,
      })),
    ].sort((a, b) => a.fecha.localeCompare(b.fecha));

    const rows = allItems.map((item) =>
      `"${item.fecha}","${item.tipo}","${item.desc}",${item.monto},"${item.detalles}"`
    ).join("\n");
    downloadCSV(`combinado_${dateFrom}_${dateTo}.csv`, header + rows);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Reportes</h1>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Rango de Fechas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label>Desde</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-44" data-testid="input-report-from" />
            </div>
            <div className="space-y-1.5">
              <Label>Hasta</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-44" data-testid="input-report-to" />
            </div>
          </div>
        </CardContent>
      </Card>

      {enabled && (
        <>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="border">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground font-medium">Total Ingresos</p>
                    <p className="text-lg font-bold tabular-nums text-[#005F8E] mt-1" data-testid="text-report-ingresos">{formatMoney(totalIngresos)}</p>
                    <p className="text-[10px] text-muted-foreground">{ingresos.length} registros</p>
                  </CardContent>
                </Card>
                <Card className="border">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground font-medium">Total Egresos</p>
                    <p className="text-lg font-bold tabular-nums text-destructive mt-1" data-testid="text-report-egresos">{formatMoney(totalEgresos)}</p>
                    <p className="text-[10px] text-muted-foreground">{egresos.length} registros</p>
                  </CardContent>
                </Card>
                <Card className="border">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground font-medium">Saldo</p>
                    <p className={`text-lg font-bold tabular-nums mt-1 ${saldo >= 0 ? "text-emerald-600" : "text-destructive"}`} data-testid="text-report-saldo">{formatMoney(saldo)}</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Exportar Datos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="outline" onClick={exportIngresosCSV} disabled={ingresos.length === 0} data-testid="button-export-ingresos">
                      <Download className="mr-2 h-4 w-4" />
                      CSV Ingresos
                    </Button>
                    <Button variant="outline" onClick={exportEgresosCSV} disabled={egresos.length === 0} data-testid="button-export-egresos">
                      <Download className="mr-2 h-4 w-4" />
                      CSV Egresos
                    </Button>
                    <Button variant="outline" onClick={exportCombinadoCSV} disabled={ingresos.length === 0 && egresos.length === 0} data-testid="button-export-combinado">
                      <Download className="mr-2 h-4 w-4" />
                      CSV Combinado
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}

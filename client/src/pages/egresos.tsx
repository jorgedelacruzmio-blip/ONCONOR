import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import type { Egreso } from "@shared/schema";
import { CATEGORIAS_EGRESO } from "@shared/schema";

function formatMoney(n: number) {
  return `S/. ${n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getToday() {
  return new Date().toISOString().split("T")[0];
}

export default function EgresosPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isReadOnly = user?.role === "solo_lectura";

  const [showAll, setShowAll] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [editItem, setEditItem] = useState<Egreso | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  // Form state
  const [fecha, setFecha] = useState(getToday());
  const [categoria, setCategoria] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [monto, setMonto] = useState("");
  const [responsable, setResponsable] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const today = getToday();

  const queryParams = showAll
    ? dateFrom && dateTo ? `/api/egresos?from=${dateFrom}&to=${dateTo}` : "/api/egresos"
    : `/api/egresos?fecha=${today}`;

  const { data: egresos = [], isLoading } = useQuery<Egreso[]>({
    queryKey: [queryParams],
    queryFn: async () => {
      const res = await apiRequest("GET", queryParams);
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/egresos", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryParams] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Egreso registrado exitosamente" });
      resetForm();
    },
    onError: (err: any) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/egresos/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryParams] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Egreso actualizado" });
      setEditOpen(false);
    },
    onError: (err: any) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/egresos/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryParams] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Egreso eliminado" });
    },
    onError: (err: any) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  function resetForm() {
    setFecha(getToday());
    setCategoria("");
    setDescripcion("");
    setMonto("");
    setResponsable("");
    setObservaciones("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      fecha,
      categoria,
      descripcion,
      monto: parseFloat(monto),
      responsable,
      observaciones,
    });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Registro de Egresos</h1>

      {/* Registration Form */}
      {!isReadOnly && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Nuevo Egreso</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Fecha</Label>
                <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required data-testid="input-egreso-fecha" />
              </div>
              <div className="space-y-1.5">
                <Label>Categoría</Label>
                <Select value={categoria} onValueChange={setCategoria}>
                  <SelectTrigger data-testid="select-categoria">
                    <SelectValue placeholder="Seleccionar categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS_EGRESO.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Descripción</Label>
                <Input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required placeholder="Descripción del gasto" data-testid="input-egreso-descripcion" />
              </div>
              <div className="space-y-1.5">
                <Label>Monto (S/.)</Label>
                <Input type="number" step="0.01" min="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} required placeholder="0.00" data-testid="input-egreso-monto" />
              </div>
              <div className="space-y-1.5">
                <Label>Responsable</Label>
                <Input value={responsable} onChange={(e) => setResponsable(e.target.value)} required placeholder="Nombre del responsable" data-testid="input-egreso-responsable" />
              </div>
              <div className="space-y-1.5">
                <Label>Observaciones</Label>
                <Textarea value={observaciones} onChange={(e) => setObservaciones(e.target.value)} placeholder="Opcional" rows={1} data-testid="input-egreso-observaciones" />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={createMutation.isPending} className="w-full" data-testid="button-registrar-egreso">
                  {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Registrar Egreso
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Table with toggle */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm font-semibold">
              {showAll ? "Todos los Egresos" : "Egresos de Hoy"}
            </CardTitle>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Hoy</span>
                <Switch checked={showAll} onCheckedChange={(v) => { setShowAll(v); if (!v) { setDateFrom(""); setDateTo(""); } }} data-testid="switch-all-egresos" />
                <span className="text-xs text-muted-foreground">Todos</span>
              </div>
              {showAll && (
                <div className="flex items-center gap-2">
                  <Input type="date" className="h-8 text-xs w-36" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                  <span className="text-xs text-muted-foreground">a</span>
                  <Input type="date" className="h-8 text-xs w-36" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : egresos.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No hay registros</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Responsable</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead>Registrado por</TableHead>
                    {!isReadOnly && <TableHead className="w-20">Acciones</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {egresos.map((e) => (
                    <TableRow key={e.id} data-testid={`row-egreso-${e.id}`}>
                      <TableCell className="tabular-nums text-xs">{e.fecha}</TableCell>
                      <TableCell className="font-medium">{e.categoria}</TableCell>
                      <TableCell>{e.descripcion}</TableCell>
                      <TableCell>{e.responsable}</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{formatMoney(e.monto)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{e.registradoPor}</TableCell>
                      {!isReadOnly && (
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditItem({ ...e }); setEditOpen(true); }} data-testid={`button-edit-egreso-${e.id}`}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate(e.id)} data-testid={`button-delete-egreso-${e.id}`}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Egreso</DialogTitle>
          </DialogHeader>
          {editItem && (
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Fecha</Label>
                  <Input type="date" value={editItem.fecha} onChange={(e) => setEditItem({ ...editItem, fecha: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Categoría</Label>
                  <Select value={editItem.categoria} onValueChange={(v) => setEditItem({ ...editItem, categoria: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIAS_EGRESO.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Descripción</Label>
                <Input value={editItem.descripcion} onChange={(e) => setEditItem({ ...editItem, descripcion: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Monto (S/.)</Label>
                  <Input type="number" step="0.01" value={editItem.monto} onChange={(e) => setEditItem({ ...editItem, monto: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Responsable</Label>
                  <Input value={editItem.responsable} onChange={(e) => setEditItem({ ...editItem, responsable: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Observaciones</Label>
                <Textarea value={editItem.observaciones} onChange={(e) => setEditItem({ ...editItem, observaciones: e.target.value })} rows={2} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
            <Button onClick={() => {
              if (!editItem) return;
              updateMutation.mutate({
                id: editItem.id,
                data: {
                  fecha: editItem.fecha,
                  categoria: editItem.categoria,
                  descripcion: editItem.descripcion,
                  monto: editItem.monto,
                  responsable: editItem.responsable,
                  observaciones: editItem.observaciones,
                },
              });
            }} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
